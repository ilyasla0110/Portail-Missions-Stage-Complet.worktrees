export type UserRole = "FONCTIONNAIRE" | "SECRETAIRE" | "CHEF";

export interface AuthUser {
  username: string;
  role: UserRole;
  name: string;
  roleLabel: string;
  agentName: string;
  /** Identifiant fonctionnaire lié (filtre serveur, pas le nom) */
  idFonc?: number;
  photoUrl?: string;
  ppr?: string;
  prenom?: string;
  nom?: string;
  tel?: string;
  mail?: string;
  grade?: string;
  dateNaiss?: string;
  adresse?: string;
}

export type Permission =
  | "mission.create.self"
  | "mission.create.any"
  | "mission.view.own"
  | "mission.view.all"
  | "mission.print"
  | "mission.approve"
  | "mission.delete"
  | "referentiels.manage"
  | "stats.global"
  | "stats.own";

export const ROLE_ROUTES: Record<UserRole, string[]> = {
  FONCTIONNAIRE: [
    "/dashboard",
    "/dashboard/missions",
    "/dashboard/nouvelle-demande",
    "/dashboard/cartegraphie",
    "/dashboard/calendrier",
    "/dashboard/notifications",
    "/dashboard/aide",
    "/dashboard/parametres",
  ],
  SECRETAIRE: [
    "/dashboard",
    "/dashboard/missions",
    "/dashboard/nouvelle-demande",
    "/dashboard/gestion",
    "/dashboard/journal",
    "/dashboard/cartegraphie",
    "/dashboard/calendrier",
    "/dashboard/notifications",
    "/dashboard/aide",
    "/dashboard/parametres",
  ],
  CHEF: [
    "/dashboard",
    "/dashboard/missions",
    "/dashboard/validations",
    "/dashboard/journal",
    "/dashboard/cartegraphie",
    "/dashboard/calendrier",
    "/dashboard/notifications",
    "/dashboard/aide",
    "/dashboard/parametres",
  ],
};

export function canAccessRoute(role: UserRole, path: string): boolean {
  const normalized = path.split("?")[0].replace(/\/$/, "") || "/";
  const allowed = ROLE_ROUTES[role];
  return allowed.some((r) => {
    if (normalized === r) return true;
    // "/dashboard" doit matcher uniquement la racine, pas tout le sous-arbre
    // (sinon /dashboard/journal serait d'office autorisé à tous les rôles).
    if (r === "/dashboard") return false;
    return normalized.startsWith(`${r}/`);
  });
}

const PERMISSIONS: Record<UserRole, Permission[]> = {
  FONCTIONNAIRE: [
    "mission.create.self",
    "mission.view.own",
    "mission.print",
    "stats.own",
  ],
  SECRETAIRE: [
    "mission.create.any",
    "mission.view.all",
    "mission.print",
    "mission.delete",
    "referentiels.manage",
    "stats.global",
  ],
  CHEF: [
    "mission.view.all",
    "mission.approve",
    "mission.print",
    "mission.delete",
    "stats.global",
  ],
};

export function hasPermission(
  role: UserRole,
  permission: Permission,
): boolean {
  return PERMISSIONS[role].includes(permission);
}

export function filterMissionsForUser<
  T extends { agent?: string; idFonc?: number; statut: string },
>(missions: T[], user: AuthUser): T[] {
  if (user.role === "FONCTIONNAIRE") {
    if (user.idFonc == null) return [];
    return missions.filter((m) => m.idFonc === user.idFonc);
  }
  return missions;
}
