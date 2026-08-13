import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/server/session";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ connected: false });
  const dbUser = await prisma.utilisateur.findUnique({ where: { username: session.username.toLowerCase() } });
  if (!dbUser) return NextResponse.json({ connected: false });
  const row = await prisma.googleCalendarToken.findUnique({ where: { idUser: dbUser.idUser } });
  return NextResponse.json({ connected: !!row });
}
