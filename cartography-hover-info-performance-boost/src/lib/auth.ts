import type { AuthUser, UserRole } from "./auth-types";
export type { AuthUser, UserRole, Permission } from "./auth-types";
export {
  ROLE_ROUTES,
  canAccessRoute,
  hasPermission,
  filterMissionsForUser,
} from "./auth-types";

/** Comptes demo (affichage / docs uniquement — authentification = API Postgres) */
export const DEMO_USERS = {
  "fonctionnaire@sante.gov.ma": {
    username: "fonctionnaire@sante.gov.ma",
    password: "demo2024",
    role: "FONCTIONNAIRE" as const,
    name: "Dr. Ahmed Alaoui",
    roleLabel: "Médecin Spécialiste",
    agentName: "Dr. Ahmed Alaoui",
  },
  "secretaire@sante.gov.ma": {
    username: "secretaire@sante.gov.ma",
    password: "demo2024",
    role: "SECRETAIRE" as const,
    name: "Mme. Zahra Benali",
    roleLabel: "Secrétaire administrative",
    agentName: "",
  },
  "chef@sante.gov.ma": {
    username: "chef@sante.gov.ma",
    password: "demo2024",
    role: "CHEF" as const,
    name: "M. Hassan Berrada",
    roleLabel: "Chef de service",
    agentName: "",
  },
};

export async function login(
  username: string,
  password: string,
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const text = await res.text();
    let data: { user?: AuthUser; error?: string } = {};
    if (text) {
      try {
        data = JSON.parse(text) as { user?: AuthUser; error?: string };
      } catch {
        return {
          ok: false,
          error: "Réponse serveur invalide. Réessayez.",
        };
      }
    }
    if (!res.ok || !data.user) {
      return {
        ok: false,
        error: data.error ?? "Identifiants incorrects.",
      };
    }
    return { ok: true, user: data.user };
  } catch {
    return {
      ok: false,
      error: "Impossible de joindre le serveur. Vérifiez la connexion.",
    };
  }
}

export async function logout(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST" });
}

export async function getSession(): Promise<AuthUser | null> {
  try {
    const res = await fetch("/api/auth/me", { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { user?: AuthUser };
    return data.user ?? null;
  } catch {
    return null;
  }
}

export async function updateProfilePhoto(
  photoUrl: string,
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  const res = await fetch("/api/auth/photo", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ photoUrl }),
  });
  const data = (await res.json()) as { user?: AuthUser; error?: string };
  if (!res.ok || !data.user) {
    return { ok: false, error: data.error ?? "Échec du chargement." };
  }
  return { ok: true, user: data.user };
}
