import { createHash } from "node:crypto";
import type { VideoProps } from "./props";

/** Меняйте при изменении сцен и оформления: старые готовые файлы перестанут считаться актуальными. */
export const VIDEO_RENDER_VERSION = "1";

function stable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== undefined).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, stable(v)]));
  }
  return value;
}

/** Ссылки Storage подписаны и меняются при каждой выдаче: в хэш идёт адрес без параметров запроса. */
const unsigned = (url: string) => url.split("?")[0];

/** sha256 от того, что попадает в ролик: те же данные дают тот же файл, повторный рендер не нужен. */
export function hashVideoProps(props: VideoProps): string {
  const body = { ...props, photos: props.photos.map(unsigned), music: props.music ? { ...props.music, url: unsigned(props.music.url) } : props.music, v: VIDEO_RENDER_VERSION };
  return createHash("sha256").update(JSON.stringify(stable(body))).digest("hex").slice(0, 32);
}
