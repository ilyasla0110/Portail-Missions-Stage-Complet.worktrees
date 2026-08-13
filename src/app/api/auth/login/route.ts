import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  verifyPassword,
  hashPassword,
  needsPasswordRehash,
  userToAuthUser,
  setSessionCookie,
} from "@/lib/server/session";
import { consumeRateLimit } from "@/lib/server/rate-limit";

export async function POST(req: Request) {
  let body: { username?: string; password?: string };
  try {
    body = (await req.json()) as { username?: string; password?: string };
  } catch {
    return NextResponse.json(
      { error: "Requête invalide." },
      { status: 400 },
    );
  }

  const username = (body.username ?? "").toLowerCase().trim();
  const password = body.password ?? "";

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const rate = consumeRateLimit(`login:${ip}:${username || "anon"}`, 10, 60_000);
  if (!rate.ok) {
    return NextResponse.json(
      {
        error: `Trop de tentatives. Réessayez dans ${rate.retryAfterSec} s.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      },
    );
  }

  if (!username) {
    return NextResponse.json(
      { error: "Veuillez saisir votre nom d'utilisateur." },
      { status: 400 },
    );
  }
  if (!password) {
    return NextResponse.json(
      { error: "Veuillez saisir votre mot de passe." },
      { status: 400 },
    );
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: "Le mot de passe est trop court." },
      { status: 400 },
    );
  }

  let u;
  try {
    u = await prisma.utilisateur.findUnique({
      where: { username },
      include: { profil: true, fonctionnaire: { include: { grade: true } } },
    });
  } catch (err) {
    console.error("[login] Prisma:", err);
    return NextResponse.json(
      {
        error:
          "Erreur base de données. Appliquez les migrations (npm run db:migrate) puis le seed.",
      },
      { status: 503 },
    );
  }

  const ok = !!u && u.active && verifyPassword(password, u.pswHash);

  if (!ok || !u) {
    return NextResponse.json(
      {
        error:
          "Identifiants incorrects. Vérifiez l'e-mail et le mot de passe.",
      },
      { status: 401 },
    );
  }

  const data: { lastConnexion: Date; pswHash?: string } = {
    lastConnexion: new Date(),
  };
  if (needsPasswordRehash(u.pswHash)) {
    data.pswHash = hashPassword(password);
  }

  await prisma.utilisateur.update({
    where: { idUser: u.idUser },
    data,
  });

  const user = await userToAuthUser(u);
  await setSessionCookie(user.username, user.role);

  return NextResponse.json({ user });
}
