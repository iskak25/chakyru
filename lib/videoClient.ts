import { authHeaders } from "./accessClient";

export type RenderStatus = "queued" | "rendering" | "done" | "failed";
export type RenderView = { id: string; status: RenderStatus; progress: number; error?: string; stale: boolean; clean: boolean; ready: boolean };
export type VideoError = "auth" | "payment" | "limit" | "failed" | "unavailable";

export class VideoRequestError extends Error {
  constructor(readonly code: VideoError) { super(code); }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { ...(await authHeaders()), ...init?.headers }, cache: "no-store" }).catch(() => null);
  if (!res) throw new VideoRequestError("unavailable");
  if (res.status === 401) throw new VideoRequestError("auth");
  if (res.status === 402) throw new VideoRequestError("payment");
  if (res.status === 429) throw new VideoRequestError("limit");
  if (!res.ok) throw new VideoRequestError("unavailable");
  return (await res.json()) as T;
}

/** Ставит рендер в очередь (или возвращает существующий). Данные ролика собирает сервер. */
export const requestVideoRender = (invitationId: string) =>
  call<{ render: RenderView }>("/api/video/render", { method: "POST", body: JSON.stringify({ invitationId }) }).then(r => r.render);

export const videoRenderStatus = (id: string) => call<{ render: RenderView }>(`/api/video/render/${id}`).then(r => r.render);

/** Временная ссылка на готовый MP4. */
export const videoDownloadUrl = (id: string) => call<{ url: string }>(`/api/video/render/${id}/file`).then(r => r.url);
