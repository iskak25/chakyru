/**
 * Обработчик очереди видео. Берёт задачи из Firestore (`videoRenders`), рендерит композицию Remotion
 * в MP4 и кладёт файл в Storage (`videos/{invitationId}/{hash}.mp4`).
 *
 * Запуск: npm run video:worker            (постоянно)
 *         npm run video:worker -- --once  (одна задача и выход)
 * Нужны: переменные FIREBASE_SERVICE_ACCOUNT и NEXT_PUBLIC_FIREBASE_* (как у сайта). Необязательные:
 * VIDEO_CONCURRENCY (потоков на рендер, по умолчанию 2), CHROME_PATH (свой Chrome/Chromium).
 */
import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getAdminStorageBucket } from "../lib/firebaseAdmin";
import { RENDER_MAX_ATTEMPTS, claimNext, recoverStale, renderFilePath, updateRender, type VideoRender } from "../lib/server/videoRenders";
import { getBundle, renderVideo } from "./render";

const POLL_MS = 5_000;
const PROGRESS_MS = 2_000;
const MAX_BYTES = 25 * 1024 * 1024;
const concurrency = Number(process.env.VIDEO_CONCURRENCY) > 0 ? Number(process.env.VIDEO_CONCURRENCY) : 2;
const browserExecutable = process.env.CHROME_PATH || null;

const log = (id: string, message: string) => console.log(`[video ${new Date().toISOString()}] ${id} ${message}`);
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function renderOne(render: VideoRender) {
  const dir = await mkdtemp(join(tmpdir(), "toi-video-"));
  const output = join(dir, "out.mp4");
  try {
    let last = 0;
    const { seconds } = await renderVideo({
      props: render.props, outputLocation: output, concurrency, browserExecutable,
      onProgress: progress => {
        const now = Date.now();
        if (now - last < PROGRESS_MS) return;
        last = now;
        void updateRender(render.id, { progress: Math.round(progress * 100) / 100 }).catch(() => null);
      },
    });
    const size = (await stat(output)).size;
    if (size > MAX_BYTES) throw new Error(`file too large: ${size}`);
    const bucket = getAdminStorageBucket();
    if (!bucket) throw new Error("storage not configured");
    const destination = renderFilePath(render.invitationId, render.hash);
    await bucket.upload(output, { destination, metadata: { contentType: "video/mp4", cacheControl: "private, max-age=3600" } });
    await updateRender(render.id, { status: "done", progress: 1, file: destination, error: undefined });
    log(render.id, `done ${seconds.toFixed(1)}s ${(size / 1048576).toFixed(1)}MB`);
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => null);
  }
}

async function handle(render: VideoRender) {
  log(render.id, `start attempt ${render.attempts}`);
  try {
    await renderOne(render);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    log(render.id, `failed: ${detail}`);
    // Первая неудача — повтор, вторая — окончательная ошибка (в документ идёт только код, подробности в журнале).
    await updateRender(render.id, render.attempts < RENDER_MAX_ATTEMPTS ? { status: "queued", progress: 0 } : { status: "failed", error: "render" }).catch(() => null);
  }
}

async function main() {
  const once = process.argv.includes("--once");
  await getBundle();
  console.log(`[video] bundle ready, concurrency ${concurrency}`);
  for (;;) {
    await recoverStale().catch(error => console.error("[video] recover", error));
    const render = await claimNext().catch(error => { console.error("[video] claim", error); return null; });
    if (render) await handle(render);
    else if (once) return;
    else await sleep(POLL_MS);
    if (once && render) return;
  }
}

main().then(() => process.exit(0), error => { console.error(error); process.exit(1); });
