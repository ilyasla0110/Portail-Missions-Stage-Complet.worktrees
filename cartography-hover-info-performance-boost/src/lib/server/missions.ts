import { prisma } from "@/lib/db";
import { missionToRow, STATUT_UI_TO_DB } from "@/lib/mission-mapper";
import { dateRangeError, objetMissionError } from "@/lib/validation";
import { isVilleHorsMaroc, villeMarocError } from "@/lib/geo";
import type { MissionRow, StatutMission } from "@/lib/mock-data";
import type { AuthUser } from "@/lib/auth-types";
import { filterMissionsForUser, hasPermission } from "@/lib/auth-types";
import { displayAgentName } from "@/lib/mission-mapper";
import {
  notifyChefs,
  notifyMissionBeneficiary,
} from "@/lib/server/notifications";

const missionInclude = {
  statut: true,
  ville: true,
  beneficiaire: true,
} as const;

export async function listMissionsFromDb(
  user?: AuthUser,
): Promise<(MissionRow & { isCatalogue?: boolean })[]> {
  const rows = await prisma.mission.findMany({
    include: missionInclude,
    orderBy: { dateCreation: "desc" },
  });
  const mapped = rows.map(missionToRow);
  if (!user) return mapped;
  return filterMissionsForUser(mapped, user);
}

async function findOrCreateVille(
  libelle: string,
  pays: string,
): Promise<number> {
  const paysNorm =
    pays.trim().toLowerCase() === "maroc" ? "Maroc" : pays.trim() || "Étranger";

  const existing = await prisma.ville.findFirst({
    where: {
      libelle: { equals: libelle, mode: "insensitive" },
      pays: { equals: paysNorm, mode: "insensitive" },
    },
  });
  if (existing) return existing.idVille;

  const isMaroc = paysNorm === "Maroc";
  let region = await prisma.region.findFirst({
    where: {
      libelle: {
        equals: isMaroc ? "National" : "Étranger",
        mode: "insensitive",
      },
    },
  });
  if (!region) {
    region = await prisma.region.create({
      data: { libelle: isMaroc ? "National" : "Étranger" },
    });
  }
  const created = await prisma.ville.create({
    data: {
      libelle,
      idRegion: region.idRegion,
      isSeed: false,
      pays: paysNorm,
    },
  });
  return created.idVille;
}

/** Correspondance exacte uniquement — aucun fallback seed. */
async function findFonctionnaireByAgentName(agent?: string) {
  if (!agent?.trim()) return null;
  const raw = (
    agent.includes(" — ") ? agent.split(" — ")[0].trim() : agent.trim()
  );
  const name = raw.toLowerCase();
  const parts = raw.split(/\s+/).filter(Boolean);

  const candidates = await prisma.fonctionnaire.findMany({
    where:
      parts.length >= 2
        ? {
            OR: [
              { nom: { equals: raw, mode: "insensitive" } },
              {
                AND: [
                  { prenom: { equals: parts[0], mode: "insensitive" } },
                  {
                    nom: {
                      equals: parts.slice(1).join(" "),
                      mode: "insensitive",
                    },
                  },
                ],
              },
            ],
          }
        : { nom: { equals: raw, mode: "insensitive" } },
    take: 20,
  });

  return (
    candidates.find((f) => displayAgentName(f).toLowerCase() === name) ?? null
  );
}

function datesOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date,
): boolean {
  return aStart.getTime() <= bEnd.getTime() && bStart.getTime() <= aEnd.getTime();
}

async function generateUniqueMissionCode(): Promise<string> {
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 80; attempt++) {
    const num = 1000 + Math.floor(Math.random() * 9000);
    const code = `#MO-${year}-${num}`;
    const exists = await prisma.mission.findUnique({
      where: { codePublic: code },
      select: { idMission: true },
    });
    if (!exists) return code;
  }
  return `#MO-${year}-${Date.now().toString().slice(-8)}`;
}

export async function createMissionInDb(
  mission: MissionRow,
  session: AuthUser,
): Promise<{ ok: true; mission: MissionRow } | { ok: false; error: string }> {
  if (
    !hasPermission(session.role, "mission.create.self") &&
    !hasPermission(session.role, "mission.create.any")
  ) {
    return { ok: false, error: "Accès refusé." };
  }

  const dateErr = dateRangeError(
    mission.dateDepart ?? "",
    mission.dateRetour ?? "",
  );
  if (dateErr) return { ok: false, error: dateErr };
  const objetErr = objetMissionError(mission.objet ?? "");
  if (objetErr) return { ok: false, error: objetErr };

  const site = (mission.site ?? mission.ville ?? "").trim();
  if (site.length < 3) {
    return {
      ok: false,
      error: "Veuillez saisir un lieu / site précis (min. 3 caractères).",
    };
  }

  const creator = await prisma.utilisateur.findUnique({
    where: { username: session.username },
    include: { fonctionnaire: true },
  });
  if (!creator) return { ok: false, error: "Utilisateur créateur introuvable." };

  // Anti-doublon (double-clic Soumettre) — même contenu créé < 30 s
  const recent = await prisma.mission.findFirst({
    where: {
      isCatalogue: false,
      createdBy: creator.idUser,
      objet: mission.objet.trim(),
      dateDepart: new Date(`${mission.dateDepart}T00:00:00.000Z`),
      dateRetour: new Date(`${mission.dateRetour}T00:00:00.000Z`),
      dateCreation: { gte: new Date(Date.now() - 30_000) },
      ville: {
        libelle: { equals: mission.ville.trim(), mode: "insensitive" },
      },
    },
  });
  if (recent) {
    return {
      ok: false,
      error:
        "Cette demande vient d'être enregistrée. Évitez de cliquer deux fois sur Soumettre.",
    };
  }

  const statut = await prisma.statutMission.findUnique({
    where: { libelleStatut: "EN_ATTENTE" },
  });
  if (!statut) return { ok: false, error: "Statut EN_ATTENTE manquant en base." };

  let ben =
    mission.idFonc != null
      ? await prisma.fonctionnaire.findUnique({ where: { idFonc: mission.idFonc } })
      : await findFonctionnaireByAgentName(mission.agent);

  // Fonctionnaire : toujours soi-même
  if (session.role === "FONCTIONNAIRE") {
    if (!creator.fonctionnaire) {
      return {
        ok: false,
        error: "Aucun profil fonctionnaire lié à ce compte.",
      };
    }
    ben = creator.fonctionnaire;
  }

  if (!ben) {
    return {
      ok: false,
      error:
        "Fonctionnaire bénéficiaire introuvable. Sélectionnez un agent valide.",
    };
  }

  // Secrétaire : crée pour autrui uniquement si permission create.any
  if (
    session.role !== "FONCTIONNAIRE" &&
    !hasPermission(session.role, "mission.create.any")
  ) {
    return { ok: false, error: "Accès refusé." };
  }

  const type = mission.typeMission ?? "NATIONALE";
  const pays =
    type === "ETRANGERE" ? (mission.pays ?? "").trim() : "Maroc";

  if (type === "ETRANGERE" && !pays) {
    return { ok: false, error: "Veuillez sélectionner le pays de destination." };
  }
  if (type === "ETRANGERE" && pays.toLowerCase() === "maroc") {
    return {
      ok: false,
      error: "Pour une mission au Maroc, choisissez le type « Maroc ».",
    };
  }
  if (type === "NATIONALE") {
    const vErr = villeMarocError(mission.ville);
    if (vErr) return { ok: false, error: vErr };
    const existingVille = await prisma.ville.findFirst({
      where: { libelle: { equals: mission.ville.trim(), mode: "insensitive" } },
    });
    if (existingVille && existingVille.pays.toLowerCase() !== "maroc") {
      return {
        ok: false,
        error: `« ${mission.ville} » n'est pas une ville du Maroc.`,
      };
    }
  } else if (!mission.ville?.trim()) {
    return {
      ok: false,
      error: "Veuillez indiquer la ville de destination à l'étranger.",
    };
  } else if (!isVilleHorsMaroc(mission.ville) && pays) {
    // Ville libre à l'étranger : OK
  }

  const depart = new Date(`${mission.dateDepart}T00:00:00.000Z`);
  const retour = new Date(`${mission.dateRetour}T00:00:00.000Z`);

  const existingForAgent = await prisma.mission.findMany({
    where: {
      idFonc: ben.idFonc,
      isCatalogue: false,
      statut: { libelleStatut: { not: "REFUSEE" } },
    },
    include: { statut: true },
  });
  const overlap = existingForAgent.find((m) =>
    datesOverlap(depart, retour, m.dateDepart, m.dateRetour),
  );
  if (overlap) {
    return {
      ok: false,
      error: `Chevauchement détecté avec la mission ${overlap.codePublic} pour cet agent.`,
    };
  }

  const idVille = await findOrCreateVille(mission.ville, pays);
  const code = await generateUniqueMissionCode();

  try {
    const created = await prisma.mission.create({
      data: {
        codePublic: code,
        idStatut: statut.idStatut,
        createdBy: creator.idUser,
        idFonc: ben.idFonc,
        dateDepart: depart,
        dateRetour: retour,
        site,
        objet: mission.objet.trim(),
        idVille,
        typeMission: type,
        pays,
        service: mission.service ?? mission.destination,
        isCatalogue: false,
      },
      include: missionInclude,
    });
    await notifyChefs(
      `Nouvelle demande ${code} en attente de validation (${displayAgentName(ben)}).`,
      created.idMission,
    );
    return { ok: true, mission: missionToRow(created) };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "";
    if (msg.includes("Unique constraint") || msg.includes("codePublic")) {
      return {
        ok: false,
        error: "Collision d'identifiant mission. Réessayez.",
      };
    }
    throw e;
  }
}

const ALLOWED_STATUS_TRANSITIONS: Record<string, StatutMission[]> = {
  EN_ATTENTE: ["Approuvé", "Refusé"],
  BROUILLON: ["Approuvé", "Refusé"],
};

export async function updateMissionStatusInDb(
  codePublic: string,
  statutUi: StatutMission,
  options?: { motifRefus?: string; validatedByUsername?: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const mission = await prisma.mission.findUnique({
    where: { codePublic },
    include: { statut: true },
  });
  if (!mission) return { ok: false, error: "Mission introuvable." };

  const currentDb = mission.statut.libelleStatut;
  const allowed = ALLOWED_STATUS_TRANSITIONS[currentDb] ?? [];
  if (!allowed.includes(statutUi)) {
    return {
      ok: false,
      error:
        "Transition de statut non autorisée. Seules les missions en attente peuvent être approuvées ou refusées.",
    };
  }

  if (statutUi === "Refusé") {
    const motif = (options?.motifRefus ?? "").trim();
    if (motif.length < 5) {
      return {
        ok: false,
        error: "Le motif de refus doit contenir au moins 5 caractères.",
      };
    }
  }

  const statut = await prisma.statutMission.findUnique({
    where: { libelleStatut: STATUT_UI_TO_DB[statutUi] },
  });
  if (!statut) return { ok: false, error: "Statut introuvable." };

  let validatedBy: number | undefined;
  if (options?.validatedByUsername) {
    const u = await prisma.utilisateur.findUnique({
      where: { username: options.validatedByUsername },
    });
    validatedBy = u?.idUser;
  }

  await prisma.mission.update({
    where: { codePublic },
    data: {
      idStatut: statut.idStatut,
      motifRefus: options?.motifRefus,
      validatedBy: validatedBy ?? null,
      dateValidation: new Date(),
      dateReponse: new Date(),
    },
  });

  if (validatedBy) {
    await prisma.historiqueStatut.create({
      data: {
        idMission: mission.idMission,
        idStatut: statut.idStatut,
        idUser: validatedBy,
        commentaire: options?.motifRefus,
      },
    });
  }

  if (statutUi === "Approuvé") {
    await notifyMissionBeneficiary(
      codePublic,
      `Mission ${codePublic} approuvée — ordre prêt à imprimer.`,
    );
  } else if (statutUi === "Refusé") {
    const motif = (options?.motifRefus ?? "").trim();
    await notifyMissionBeneficiary(
      codePublic,
      motif
        ? `Mission ${codePublic} refusée : ${motif}`
        : `Mission ${codePublic} refusée.`,
    );
  }

  return { ok: true };
}

export async function deleteMissionInDb(
  codePublic: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const mission = await prisma.mission.findUnique({ where: { codePublic } });
  if (!mission) return { ok: false, error: "Mission introuvable." };
  if (mission.isCatalogue) {
    return {
      ok: false,
      error:
        "Les missions du catalogue de démonstration ne peuvent pas être supprimées.",
    };
  }
  await prisma.mission.delete({ where: { codePublic } });
  return { ok: true };
}

export async function isCatalogueMission(codePublic: string): Promise<boolean> {
  const m = await prisma.mission.findUnique({
    where: { codePublic },
    select: { isCatalogue: true },
  });
  return m?.isCatalogue ?? true;
}
