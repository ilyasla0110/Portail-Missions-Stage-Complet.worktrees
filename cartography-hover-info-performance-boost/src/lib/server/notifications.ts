import { prisma } from "@/lib/db";

export type AppNotification = {
  id: number;
  message: string;
  lu: boolean;
  date: string;
  href: string;
  missionCode?: string;
};

function formatRelative(date: Date): string {
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "À l'instant";
  if (mins < 60) return `Il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Hier";
  if (days < 7) return `Il y a ${days} j`;
  return date.toLocaleDateString("fr-FR");
}

export async function listNotificationsForUser(
  username: string,
): Promise<(AppNotification & { dateLabel: string })[]> {
  const u = await prisma.utilisateur.findUnique({
    where: { username: username.toLowerCase() },
  });
  if (!u) return [];

  const rows = await prisma.notification.findMany({
    where: { idUser: u.idUser },
    include: { mission: { select: { codePublic: true } } },
    orderBy: { dateEnvoi: "desc" },
    take: 40,
  });

  return rows.map((r) => {
    const code = r.mission?.codePublic;
    let href = "/dashboard";
    if (code) href = `/dashboard/missions?q=${encodeURIComponent(code)}`;
    return {
      id: r.id,
      message: r.message,
      lu: r.lu,
      date: r.dateEnvoi.toISOString(),
      dateLabel: formatRelative(r.dateEnvoi),
      href,
      missionCode: code ?? undefined,
    };
  });
}

export async function countUnreadNotifications(
  username: string,
): Promise<number> {
  const u = await prisma.utilisateur.findUnique({
    where: { username: username.toLowerCase() },
  });
  if (!u) return 0;
  return prisma.notification.count({
    where: { idUser: u.idUser, lu: false },
  });
}

export async function markNotificationsRead(
  username: string,
  ids?: number[],
): Promise<void> {
  const u = await prisma.utilisateur.findUnique({
    where: { username: username.toLowerCase() },
  });
  if (!u) return;
  await prisma.notification.updateMany({
    where: {
      idUser: u.idUser,
      lu: false,
      ...(ids?.length ? { id: { in: ids } } : {}),
    },
    data: { lu: true },
  });
}

export async function notifyUser(input: {
  idUser: number;
  message: string;
  idMission?: number;
}): Promise<void> {
  await prisma.notification.create({
    data: {
      idUser: input.idUser,
      message: input.message.slice(0, 500),
      idMission: input.idMission ?? null,
    },
  });
}

/** Notifie le compte lié au bénéficiaire de la mission. */
export async function notifyMissionBeneficiary(
  codePublic: string,
  message: string,
): Promise<void> {
  const mission = await prisma.mission.findUnique({
    where: { codePublic },
    include: { beneficiaire: { include: { utilisateur: true } } },
  });
  const userId = mission?.beneficiaire.utilisateur?.idUser;
  if (!mission || !userId) return;
  await notifyUser({
    idUser: userId,
    message,
    idMission: mission.idMission,
  });
}

/** Notifie tous les chefs actifs (nouvelle demande en attente). */
export async function notifyChefs(
  message: string,
  idMission?: number,
): Promise<void> {
  const chefs = await prisma.utilisateur.findMany({
    where: {
      active: true,
      profil: { libelleProfil: "CHEF" },
    },
    select: { idUser: true },
  });
  await Promise.all(
    chefs.map((c) =>
      notifyUser({ idUser: c.idUser, message, idMission }),
    ),
  );
}
