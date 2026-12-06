import { NextRequest, NextResponse } from "next/server";
import { sessionFromBearer } from "@/lib/firebaseToken";
import { getInvitationDoc } from "@/lib/server/invitations";
import { invitationViewer } from "@/lib/server/invitationAccess";
import { downloadUrl, getRender } from "@/lib/server/videoRenders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "cache-control": "no-store" };

/** Готовый MP4: отдаёт временную ссылку (JSON `{ url }`), только владельцу. */
export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await sessionFromBearer(req.headers.get("authorization"));
  if (!session) return NextResponse.json({ error: "auth" }, { status: 401, headers });
  const { id } = await context.params;
  const render = await getRender(id).catch(() => null);
  const inv = render ? await getInvitationDoc(render.invitationId) : null;
  if (!render || !inv || (await invitationViewer(inv, session)).viewer !== "owner") return NextResponse.json({ error: "not found" }, { status: 404, headers });
  const url = await downloadUrl(render).catch(() => null);
  if (!url) return NextResponse.json({ error: "not ready" }, { status: 409, headers });
  return NextResponse.json({ url }, { headers });
}
