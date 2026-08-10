import type { MissionRow, StatutMission, TypeMission } from "@/lib/mock-data";

export const STATUT_UI_TO_DB: Record<StatutMission, string> = {
  "En attente": "EN_ATTENTE",
  Approuvé: "APPROUVEE",
  Refusé: "REFUSEE",
};

export const STATUT_DB_TO_UI: Record<string, StatutMission> = {
  EN_ATTENTE: "En attente",
  APPROUVEE: "Approuvé",
  REFUSEE: "Refusé",
  BROUILLON: "En attente",
  ANNULEE: "Refusé",
};

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** Affiche toujours l'année pour éviter les ambiguïtés. */
export function formatPeriodeFromDates(depart: Date, retour: Date): string {
  const a = `${pad(depart.getUTCDate())}/${pad(depart.getUTCMonth() + 1)}/${depart.getUTCFullYear()}`;
  const b = `${pad(retour.getUTCDate())}/${pad(retour.getUTCMonth() + 1)}/${retour.getUTCFullYear()}`;
  return `${a} - ${b}`;
}

export function toIsoDate(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function displayAgentName(f: {
  prenom: string;
  nom: string;
}): string {
  if (!f.prenom || f.prenom === "-") return f.nom;
  return `${f.prenom} ${f.nom}`.trim();
}

type MissionWithRelations = {
  codePublic: string;
  objet: string;
  site: string | null;
  service: string | null;
  motifRefus: string | null;
  dateDepart: Date;
  dateRetour: Date;
  typeMission: string;
  pays: string | null;
  isCatalogue: boolean;
  statut: { libelleStatut: string };
  ville: { libelle: string };
  beneficiaire: { idFonc: number; prenom: string; nom: string };
};

export function missionToRow(
  m: MissionWithRelations,
): MissionRow & { isCatalogue?: boolean } {
  const statut =
    STATUT_DB_TO_UI[m.statut.libelleStatut] ?? ("En attente" as StatutMission);
  const agent = displayAgentName(m.beneficiaire);
  const service = m.service ?? m.site ?? m.ville.libelle;
  return {
    id: m.codePublic,
    objet: m.objet,
    destination: service,
    periode: formatPeriodeFromDates(m.dateDepart, m.dateRetour),
    ville: m.ville.libelle,
    statut,
    typeMission: (m.typeMission as TypeMission) || "NATIONALE",
    pays: m.pays ?? undefined,
    site: m.site ?? undefined,
    agent,
    idFonc: m.beneficiaire.idFonc,
    service,
    motifRefus: m.motifRefus ?? undefined,
    dateDepart: toIsoDate(m.dateDepart),
    dateRetour: toIsoDate(m.dateRetour),
    isCatalogue: m.isCatalogue,
  };
}
