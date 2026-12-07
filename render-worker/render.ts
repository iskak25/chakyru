import { join } from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import type { VideoProps } from "../remotion/props";
import { webpackOverride } from "../remotion/webpack";

const ROOT = process.cwd();
const COMPOSITION = "InvitationVideo";

let bundled: Promise<string> | null = null;

/** Сборка композиции делается один раз за запуск воркера, а не на каждый заказ. */
export function getBundle(): Promise<string> {
  bundled ??= bundle({ entryPoint: join(ROOT, "remotion/index.ts"), publicDir: join(ROOT, "public"), webpackOverride });
  return bundled;
}

export type RenderOptions = {
  props: VideoProps;
  outputLocation: string;
  /** Доля готовности 0..1, вызывается часто; троттлинг записи — на вызывающем. */
  onProgress?: (progress: number) => void;
  concurrency?: number;
  /** Свой Chromium/Chrome (`CHROME_PATH`), если скачанный Remotion не запускается. */
  browserExecutable?: string | null;
};

export async function renderVideo({ props, outputLocation, onProgress, concurrency, browserExecutable }: RenderOptions) {
  const serveUrl = await getBundle();
  const composition = await selectComposition({ serveUrl, id: COMPOSITION, inputProps: props, browserExecutable });
  await renderMedia({
    composition, serveUrl, inputProps: props, outputLocation, browserExecutable, concurrency,
    codec: "h264", crf: 19, pixelFormat: "yuv420p", imageFormat: "png", audioCodec: "aac",
    onProgress: ({ progress }) => onProgress?.(progress),
  });
  return { frames: composition.durationInFrames, seconds: composition.durationInFrames / composition.fps };
}
