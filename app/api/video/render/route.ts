import { NextRequest, NextResponse } from "next/server";
import { sessionFromBearer } from "@/lib/firebaseToken";
import { getInvitationDoc } from "@/lib/server/invitations";
import { invitationViewer } from "@/lib/server/invitationAccess";
import { requestRender, renderView } from "@/lib/server/videoRenders";
import { fromInvitation } from "@/remotion/fromInvitation";
import { hashVideoProps } from "@/remotion/hash";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "cache-control": "no-store" };

/**
 * «Получить видео»: ставит рендер в очередь или возвращает существующий. Данные ролика собирает сервер
 * из приглашения; клиент присылает только id. Видео входит в оплаченный тариф: чистое (без «ДЕМО») собирается
 * только если приглашение оплачено, это решает сервер. Без оплаты рендер не ставится (402), превью — в плеере на сайте.
 */
export async function POST(req: NextRequest) {
  const session = await sessionFromBearer(req.headers.get("authorization"));
  if (!session) return NextResponse.json({ error: "auth" }, { status: 401, headers });
  const body = (await req.json().catch(() => null)) as { invitationId?: unknown } | null;
  const id = typeof body?.invitationId === "string" ? body.invitationId : "";
  const inv = id ? await getInvitationDoc(id) : null;
  // Чужие и несуществующие приглашения неотличимы: 404.
  if (!inv) return NextResponse.json({ error: "not found" }, { status: 404, headers });
  const { viewer, paid } = await invitationViewer(inv, session);
  if (viewer !== "owner") return NextResponse.json({ error: "not found" }, { status: 404, headers });
  if (!paid) return NextResponse.json({ error: "payment" }, { status: 402, headers });
  const props = fromInvitation(inv, { watermark: false, origin: process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin });
  try {
    const { render, reused } = await requestRender(inv.id, session.uid, props);
    return NextResponse.json({ render: renderView(render, hashVideoProps(props)), reused }, { status: reused ? 200 : 202, headers });
  } catch (error) {
    if (error instanceof Error && error.message === "render-limit") return NextResponse.json({ error: "limit" }, { status: 429, headers });
    console.error("[video] render request failed", id, error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers });
  }
}
