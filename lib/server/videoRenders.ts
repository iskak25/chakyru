import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb, getAdminStorageBucket } from "../firebaseAdmin";
import { hashVideoProps } from "../../remotion/hash";
import type { VideoProps } from "../../remotion/props";

/** Очередь рендера видео: коллекция `videoRenders`, обработчик — render-worker/worker.ts. */
export const RENDER_COLLECTION = "videoRenders";
export const RENDER_MAX_ATTEMPTS = 2;
/** Задача, не обновлявшаяся дольше этого срока, считается зависшей. */
export const RENDER_STALE_MS = 15 * 60_000;
/** Чистых (без «ДЕМО») сборок на приглашение: первая и 3 бесплатные пересборки после правок. */
export const RENDER_CLEAN_LIMIT = 4;

export const ACTIVE = ["queued", "rendering"] as const;
export type RenderStatus = (typeof ACTIVE)[number] | "done" | "failed";

export type VideoRender = {
  id: string;
  invitationId: string;
  ownerUid: string;
  hash: string;
  /** Без знака «ДЕМО». Решает только сервер (фаза 5): клиент передать это не может. */
  clean: boolean;
  status: RenderStatus;
  /** Снимок данных на момент запуска: правки сайта не меняют уже создаваемое видео. */
  props: VideoProps;
  progress: number;
  attempts: number;
  /** Путь файла в Storage: `videos/{invitationId}/{hash}.mp4`. */
  file?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
};

/** Сбойные сборки в лимит не входят. */
export const cleanLimitReached = (existing: Pick<VideoRender, "clean" | "status">[], limit = RENDER_CLEAN_LIMIT) =>
  existing.filter(render => render.clean && render.status !== "failed").length >= limit;
export const isActive = (render: Pick<VideoRender, "status">) => (ACTIVE as readonly string[]).includes(render.status);
export const renderFilePath = (invitationId: string, hash: string) => `videos/${invitationId}/${hash}.mp4`;

function col() {
  const db = getAdminDb();
  if (!db) throw new Error("firebase-admin-not-configured");
  return { db, renders: db.collection(RENDER_COLLECTION) };
}

const asRender = (id: string, data: Record<string, unknown> | undefined) => ({ ...(data ?? {}), id }) as VideoRender;

/**
 * Ставит рендер в очередь или возвращает уже существующий: одна активная задача на приглашение,
 * а при тех же данных — готовый файл. Всё внутри транзакции, чтобы двойной клик не плодил задачи.
 */
export async function requestRender(invitationId: string, ownerUid: string, props: VideoProps): Promise<{ render: VideoRender; reused: "active" | "done" | null }> {
  const { db, renders } = col();
  const hash = hashVideoProps(props);
  const now = new Date().toISOString();
  return db.runTransaction(async (tx) => {
    const existing = (await tx.get(renders.where("invitationId", "==", invitationId))).docs.map(doc => asRender(doc.id, doc.data()));
    const active = existing.find(isActive);
    if (active) return { render: active, reused: "active" as const };
    const done = existing.find(render => render.status === "done" && render.hash === hash && render.file);
    if (done) return { render: done, reused: "done" as const };
    if (!props.watermark && cleanLimitReached(existing)) throw new Error("render-limit");
    const ref = renders.doc();
    // Firestore не принимает `undefined` (пустое приветствие, конверт и т. п.): снимок без таких полей.
    const render: VideoRender = { id: ref.id, invitationId, ownerUid, hash, clean: !props.watermark, status: "queued", props: JSON.parse(JSON.stringify(props)) as VideoProps, progress: 0, attempts: 0, createdAt: now, updatedAt: now };
    const { id: _id, ...data } = render;
    tx.set(ref, data);
    return { render, reused: null };
  });
}

export async function getRender(id: string): Promise<VideoRender | null> {
  const snap = await col().renders.doc(id).get();
  return snap.exists ? asRender(snap.id, snap.data()) : null;
}

export async function latestRender(invitationId: string): Promise<VideoRender | null> {
  const all = (await col().renders.where("invitationId", "==", invitationId).get()).docs.map(doc => asRender(doc.id, doc.data()));
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
}

export type RenderView = { id: string; status: RenderStatus; progress: number; error?: string; stale: boolean; clean: boolean; ready: boolean };

/** Что видит сайт: без снимка данных и пути файла. `stale` — приглашение изменилось после этого рендера. */
export function renderView(render: VideoRender, currentHash: string): RenderView {
  return { id: render.id, status: render.status, progress: render.progress, error: render.error, stale: render.hash !== currentHash, clean: render.clean, ready: render.status === "done" && Boolean(render.file) };
}

/** Временная ссылка на скачивание готового файла (15 минут). */
export async function downloadUrl(render: VideoRender): Promise<string | null> {
  if (render.status !== "done" || !render.file) return null;
  const file = getAdminStorageBucket()?.file(render.file);
  if (!file) return null;
  const [url] = await file.getSignedUrl({ version: "v4", action: "read", expires: Date.now() + 15 * 60_000, responseDisposition: 'attachment; filename="toi-chakyru-invitation.mp4"' });
  return url;
}

// ——— Для обработчика ———

/** Берёт самую старую задачу из очереди и помечает её «rendering». */
export async function claimNext(): Promise<VideoRender | null> {
  const { db, renders } = col();
  const queued = (await renders.where("status", "==", "queued").get()).docs.sort((a, b) => String(a.data().createdAt).localeCompare(String(b.data().createdAt)));
  for (const candidate of queued) {
    const claimed = await db.runTransaction(async (tx) => {
      const snap = await tx.get(candidate.ref);
      if (!snap.exists || snap.data()?.status !== "queued") return null;
      const attempts = Number(snap.data()?.attempts ?? 0) + 1;
      tx.update(candidate.ref, { status: "rendering", attempts, progress: 0, error: null, updatedAt: new Date().toISOString() });
      return asRender(snap.id, { ...snap.data(), status: "rendering", attempts });
    });
    if (claimed) return claimed;
  }
  return null;
}

export async function updateRender(id: string, patch: Partial<Omit<VideoRender, "id">>) {
  // `undefined` в Firestore недопустим: так поле удаляется.
  const data = Object.fromEntries(Object.entries(patch).map(([key, value]) => [key, value === undefined ? FieldValue.delete() : value]));
  await col().renders.doc(id).update({ ...data, updatedAt: new Date().toISOString() });
}

/** Возвращает в очередь зависшие задачи или помечает их ошибкой, если попытки закончились. */
export async function recoverStale(now = Date.now()): Promise<number> {
  const { renders } = col();
  const stale = (await renders.where("status", "==", "rendering").get()).docs.filter(doc => now - Date.parse(String(doc.data().updatedAt)) > RENDER_STALE_MS);
  for (const doc of stale) {
    const attempts = Number(doc.data().attempts ?? 0);
    await doc.ref.update(attempts < RENDER_MAX_ATTEMPTS
      ? { status: "queued", updatedAt: new Date(now).toISOString() }
      : { status: "failed", error: "timeout", updatedAt: new Date(now).toISOString() });
  }
  return stale.length;
}
