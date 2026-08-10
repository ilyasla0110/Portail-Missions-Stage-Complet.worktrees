import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/server/session";
import {
  countUnreadNotifications,
  listNotificationsForUser,
  markNotificationsRead,
} from "@/lib/server/notifications";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  const [notifications, unread] = await Promise.all([
    listNotificationsForUser(session.username),
    countUnreadNotifications(session.username),
  ]);
  return NextResponse.json({ notifications, unread });
}

export async function PATCH(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as { ids?: number[] };
  await markNotificationsRead(session.username, body.ids);
  return NextResponse.json({ ok: true });
}
