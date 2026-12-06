import { NextRequest, NextResponse } from "next/server";
import { sessionFromBearer } from "@/lib/firebaseToken";
import { getInvitationDoc } from "@/lib/server/invitations";
import { invitationViewer } from "@/lib/server/invitationAccess";
import { getRender, renderView } from "@/lib/server/videoRenders";
import { fromInvitation } from "@/remotion/fromInvitation";
import { hashVideoProps } from "@/remotion/hash";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "cache-control": "no-store" };

/** Состояние рендера для опроса с сайта («Собираем видео… 47 %»). Только владелец. */
export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await sessionFromBearer(req.headers.get("authorization"));
  if (!session) return NextResponse.json({ error: "auth" }, { status: 401, headers });
  const { id } = await context.params;
  const render = await getRender(id).catch(() => null);
  const inv = render ? await getInvitationDoc(render.invitationId) : null;
  if (!render || !inv || (await invitationViewer(inv, session)).viewer !== "owner") return NextResponse.json({ error: "not found" }, { status: 404, headers });
  const current = hashVideoProps(fromInvitation(inv, { watermark: !render.clean, origin: process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin }));
  return NextResponse.json({ render: renderView(render, current) }, { headers });
}
