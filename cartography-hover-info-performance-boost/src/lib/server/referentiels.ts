import { prisma } from "@/lib/db";
import type { AgentFonc } from "@/lib/mock-data";
import { displayAgentName } from "@/lib/mission-mapper";
import { villeMarocError } from "@/lib/geo";
import { hashPassword } from "@/lib/password";
import { validatePhotoUrl } from "@/lib/photo-url";

/** Liste du référentiel : villes du Maroc uniquement. */
export async function listVillesFromDb(): Promise<
  { libelle: string; isSeed: boolean; pays: string }[]
> {
  const rows = await prisma.ville.findMany({
    where: { pays: { equals: "Maroc", mode: "insensitive" } },
    orderBy: { libelle: "asc" },
  });
  return rows.map((v) => ({
    libelle: v.libelle,
    isSeed: v.isSeed,
    pays: v.pays,
  }));
}

export async function addVilleInDb(
  libelle: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const err = villeMarocError(libelle);
  if (err) return { ok: false, error: err };
  const v = libelle.trim();

  const existing = await prisma.ville.findFirst({
    where: { libelle: { equals: v, mode: "insensitive" } },
  });
  if (existing) {
    if (existing.pays.toLowerCase() !== "maroc") {
      return {
        ok: false,
        error: `« ${v} » est référencée hors Maroc et ne peut pas être ajoutée ici.`,
      };
    }
    return { ok: false, error: "Ville invalide ou déjà existante." };
  }

  let region = await prisma.region.findFirst({
    where: { libelle: { equals: "National", mode: "insensitive" } },
  });
  if (!region) {
    region = await prisma.region.create({ data: { libelle: "National" } });
  }

  await prisma.ville.create({
    data: {
      libelle: v,
      idRegion: region.idRegion,
      isSeed: false,
      pays: "Maroc",
    },
  });
  return { ok: true };
}

export async function removeVilleInDb(
  libelle: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const ville = await prisma.ville.findFirst({
    where: { libelle: { equals: libelle, mode: "insensitive" } },
  });
  if (!ville) return { ok: false, error: "Ville introuvable." };
  if (ville.isSeed) {
    return {
      ok: false,
      error: "Les villes de démonstration ne peuvent pas être retirées.",
    };
  }
  const used = await prisma.mission.count({ where: { idVille: ville.idVille } });
  if (used > 0) {
    return {
      ok: false,
      error: "Impossible de retirer une ville utilisée par des missions.",
    };
  }
  await prisma.ville.delete({ where: { idVille: ville.idVille } });
  return { ok: true };
}

function toAgent(f: {
  idFonc: number;
  nom: string;
  prenom: string;
  ppr: string | null;
  photoUrl: string | null;
  isSeed: boolean;
  grade: { libelleGrade: string };
}): AgentFonc & { isSeed?: boolean } {
  return {
    id: f.isSeed ? `a${f.idFonc}` : `custom-${f.idFonc}`,
    nom: displayAgentName(f),
    ppr: f.ppr ?? "",
    grade: f.grade.libelleGrade,
    photoUrl: f.photoUrl ?? undefined,
    isSeed: f.isSeed,
  };
}

export async function listAgentsFromDb(): Promise<
  (AgentFonc & { isSeed?: boolean })[]
> {
  const rows = await prisma.fonctionnaire.findMany({
    include: { grade: true },
    orderBy: { idFonc: "asc" },
  });
  return rows.filter((f) => f.ppr).map(toAgent);
}

export async function addAgentInDb(input: {
  nom: string;
  ppr: string;
  grade: string;
  photoUrl?: string;
}): Promise<
  | { ok: true; agent: AgentFonc & { isSeed?: boolean }; loginHint?: string }
  | { ok: false; error: string }
> {
  const nom = input.nom.trim();
  const ppr = input.ppr.trim().replace(/\s/g, "");
  const gradeLabel = input.grade.trim();

  if (!nom) return { ok: false, error: "Le nom du fonctionnaire est obligatoire." };
  if (!ppr) return { ok: false, error: "Le PPR est obligatoire." };
  if (!/^\d{5,8}$/.test(ppr)) {
    return {
      ok: false,
      error: "Le PPR doit contenir entre 5 et 8 chiffres.",
    };
  }
  if (!gradeLabel) return { ok: false, error: "Le grade est obligatoire." };

  const existing = await prisma.fonctionnaire.findUnique({ where: { ppr } });
  if (existing) {
    return {
      ok: false,
      error: `Un fonctionnaire avec le PPR ${ppr} existe déjà.`,
    };
  }

  const grade = await prisma.grade.findFirst({
    where: { libelleGrade: { equals: gradeLabel, mode: "insensitive" } },
  });
  if (!grade) {
    return {
      ok: false,
      error: "Grade introuvable. Choisissez un grade du référentiel.",
    };
  }

  let photoUrl =
    input.photoUrl ||
    `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(nom + ppr)}&backgroundColor=b6e3f4`;
  if (input.photoUrl) {
    const checked = validatePhotoUrl(input.photoUrl);
    if (!checked.ok) return { ok: false, error: checked.error };
    photoUrl = checked.value;
  }

  const created = await prisma.fonctionnaire.create({
    data: {
      nom,
      prenom: "-",
      ppr,
      idGrade: grade.idGrade,
      photoUrl,
      isSeed: false,
    },
    include: { grade: true },
  });

  // Compte de connexion lié (fonctionnaire) pour pouvoir se connecter
  const username = `ppr${ppr}@sante.gov.ma`;
  const existingUser = await prisma.utilisateur.findUnique({
    where: { username },
  });
  let loginHint: string | undefined;
  if (!existingUser) {
    const profil = await prisma.profil.findUnique({
      where: { libelleProfil: "FONCTIONNAIRE" },
    });
    if (profil) {
      const tempPass = `Ms${ppr.slice(-4)}!`;
      await prisma.utilisateur.create({
        data: {
          username,
          pswHash: hashPassword(tempPass),
          idProfil: profil.idProfil,
          idFonc: created.idFonc,
          displayName: nom,
          roleLabel: grade.libelleGrade,
          photoUrl,
          active: true,
        },
      });
      loginHint = `Compte créé : ${username} / ${tempPass}`;
    }
  }

  return { ok: true, agent: toAgent(created), loginHint };
}

export async function removeAgentInDb(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const idFonc = Number(id.replace(/^a/, "").replace(/^custom-/, ""));
  if (!Number.isFinite(idFonc)) {
    return { ok: false, error: "Identifiant invalide." };
  }
  const f = await prisma.fonctionnaire.findUnique({ where: { idFonc } });
  if (!f) return { ok: false, error: "Fonctionnaire introuvable." };
  if (f.isSeed) {
    return {
      ok: false,
      error: "Les fonctionnaires de démonstration ne peuvent pas être retirés.",
    };
  }
  const used = await prisma.mission.count({ where: { idFonc } });
  if (used > 0) {
    return {
      ok: false,
      error: "Impossible de retirer un agent lié à des missions.",
    };
  }
  await prisma.utilisateur.deleteMany({ where: { idFonc } });
  await prisma.fonctionnaire.delete({ where: { idFonc } });
  return { ok: true };
}

export type GradeRow = {
  id: number;
  libelle: string;
  prix: string;
};

export async function listGradesFromDb(): Promise<GradeRow[]> {
  const rows = await prisma.grade.findMany({ orderBy: { idGrade: "asc" } });
  return rows.map((g) => ({
    id: g.idGrade,
    libelle: g.libelleGrade,
    prix: `${Number(g.prix).toLocaleString("fr-MA", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} DH/j`,
  }));
}

export async function updateGradeInDb(
  id: number,
  prix: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const raw = prix.replace(/[^\d.,]/g, "").replace(",", ".");
  const num = parseFloat(raw);
  if (!Number.isFinite(num) || num < 0) {
    return { ok: false, error: "Montant invalide." };
  }
  const grade = await prisma.grade.findUnique({ where: { idGrade: id } });
  if (!grade) return { ok: false, error: "Grade introuvable." };
  await prisma.grade.update({
    where: { idGrade: id },
    data: { prix: num },
  });
  return { ok: true };
}
