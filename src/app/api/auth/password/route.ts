import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, hashPassword } from "@/lib/server/session";
import { verifyPassword } from "@/lib/password";

export async function PUT(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  let body: { current?: string; password?: string };
  try {
    body = (await req.json()) as { current?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
  const current = body.current ?? "";
  const password = body.password ?? "";
  if (!current || !password) {
    return NextResponse.json({ error: "Champs manquants." }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "Le mot de passe est trop court." }, { status: 400 });
  }

  const u = await prisma.utilisateur.findUnique({ where: { username: session.username.toLowerCase() } });
  if (!u) return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });

  const ok = verifyPassword(current, u.pswHash);
  if (!ok) return NextResponse.json({ error: "Mot de passe courant incorrect." }, { status: 401 });

  const newHash = hashPassword(password);
  await prisma.utilisateur.update({ where: { idUser: u.idUser }, data: { pswHash: newHash } });

  return NextResponse.json({ ok: true });
}
