import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import type { AuthUser, UserRole } from "@/lib/auth-types";
import { displayAgentName } from "@/lib/mission-mapper";
import {
  SESSION_COOKIE,
  createSessionToken,
  parseSessionToken,
} from "@/lib/session-token";
import {
  hashPassword,
  verifyPassword,
  needsPasswordRehash,
} from "@/lib/password";

export { SESSION_COOKIE, hashPassword, verifyPassword, needsPasswordRehash };
export const SESSION_MAX_AGE = 60 * 60 * 24;

export async function userToAuthUser(u: {
  username: string;
  displayName: string | null;
  roleLabel: string | null;
  photoUrl: string | null;
  profil: { libelleProfil: string };
  fonctionnaire:
    | {
        idFonc: number;
        prenom: string;
        nom: string;
        ppr: string | null;
        tel: string | null;
        mail: string | null;
        dateNaiss: Date | null;
        adresse: string | null;
        grade: { libelleGrade: string };
      }
    | null;
}): Promise<AuthUser> {
  const role = u.profil.libelleProfil as UserRole;
  return {
    username: u.username,
    role,
    name: u.displayName ?? u.username,
    roleLabel: u.roleLabel ?? role,
    agentName:
      role === "FONCTIONNAIRE" && u.fonctionnaire
        ? displayAgentName(u.fonctionnaire)
        : "",
    idFonc:
      role === "FONCTIONNAIRE" && u.fonctionnaire
        ? u.fonctionnaire.idFonc
        : undefined,
    photoUrl: u.photoUrl ?? undefined,
    ppr: u.fonctionnaire?.ppr ?? undefined,
    prenom: u.fonctionnaire?.prenom ?? undefined,
    nom: u.fonctionnaire?.nom ?? undefined,
    tel: u.fonctionnaire?.tel ?? undefined,
    mail: u.fonctionnaire?.mail ?? undefined,
    grade: u.fonctionnaire?.grade.libelleGrade ?? undefined,
    dateNaiss: u.fonctionnaire?.dateNaiss?.toISOString().slice(0, 10),
    adresse: u.fonctionnaire?.adresse ?? undefined,
  };
}

export async function setSessionCookie(
  username: string,
  role: UserRole,
): Promise<void> {
  const token = await createSessionToken(username, role, SESSION_MAX_AGE);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const jar = await cookies();
  const parsed = await parseSessionToken(jar.get(SESSION_COOKIE)?.value);
  if (!parsed) return null;

  const u = await prisma.utilisateur.findUnique({
    where: { username: parsed.username.toLowerCase() },
    include: { profil: true, fonctionnaire: { include: { grade: true } } },
  });
  if (!u || !u.active) return null;
  return userToAuthUser(u);
}

export async function requireSession(): Promise<AuthUser> {
  const user = await getSessionUser();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}
