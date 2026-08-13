import { prisma } from "@/lib/db";
import type { ActionType, AuditAction } from "@/lib/audit-store";
import type { UserRole } from "@/lib/auth-types";

export async function listAuditFromDb(): Promise<AuditAction[]> {
  const rows = await prisma.auditLog.findMany({
    orderBy: { date: "desc" },
    take: 500,
  });
  return rows.map((r) => ({
    id: `aud-${r.id}`,
    type: r.type as ActionType,
    date: r.date.toISOString(),
    userName: r.userName,
    userRole: r.userRole as UserRole,
    missionId: r.missionCode ?? undefined,
    detail: r.detail ?? undefined,
  }));
}

export async function createAuditInDb(input: {
  type: ActionType;
  userName: string;
  userRole: UserRole;
  missionId?: string;
  detail?: string;
  username?: string;
}): Promise<AuditAction> {
  let idUser: number | undefined;
  if (input.username) {
    const u = await prisma.utilisateur.findUnique({
      where: { username: input.username.toLowerCase().trim() },
    });
    idUser = u?.idUser;
  }
  const row = await prisma.auditLog.create({
    data: {
      type: input.type,
      userName: input.userName,
      userRole: input.userRole,
      missionCode: input.missionId,
      detail: input.detail,
      idUser: idUser ?? null,
    },
  });
  return {
    id: `aud-${row.id}`,
    type: row.type as ActionType,
    date: row.date.toISOString(),
    userName: row.userName,
    userRole: row.userRole as UserRole,
    missionId: row.missionCode ?? undefined,
    detail: row.detail ?? undefined,
  };
}
