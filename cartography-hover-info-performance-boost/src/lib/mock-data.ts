export type StatutMission = "Approuvé" | "En attente" | "Refusé";

export type TypeMission = "NATIONALE" | "ETRANGERE";

export function typeMissionLabel(t?: TypeMission): string {
  if (t === "ETRANGERE") return "Étranger";
  return "Maroc";
}

export interface MissionRow {
  id: string;
  objet: string;
  destination: string;
  periode: string;
  ville: string;
  statut: StatutMission;
  /** Nationale (Maroc) ou Étrangère */
  typeMission?: TypeMission;
  /** Pays de destination (obligatoire si étrangère) */
  pays?: string;
  site?: string;
  agent?: string;
  /** ID fonctionnaire bénéficiaire (filtrage serveur) */
  idFonc?: number;
  service?: string;
  motifRefus?: string;
  dateDepart?: string;
  dateRetour?: string;
  /** Mission de démonstration seedée (non supprimable) */
  isCatalogue?: boolean;
}

export const missionsMock: MissionRow[] = [
  {
    id: "#MO-2023-452",
    objet: "Campagne de vaccination mobile",
    destination: "Direction Provinciale Santé",
    periode: "05/10/2023 - 08/10/2023",
    ville: "Ifrane",
    statut: "Approuvé",
    typeMission: "NATIONALE",
    pays: "Maroc",
    site: "Direction Provinciale Santé",
    agent: "Dr. Ahmed Alaoui",
    service: "Direction Provinciale Santé",
    dateDepart: "2023-10-05",
    dateRetour: "2023-10-08",
  },
  {
    id: "#MO-2023-458",
    objet: "Séminaire Epidémiologie",
    destination: "Institut National d'Hygiène",
    periode: "15/10/2023 - 16/10/2023",
    ville: "Rabat",
    statut: "En attente",
    typeMission: "NATIONALE",
    pays: "Maroc",
    site: "Institut National d'Hygiène",
    agent: "Dr. Ahmed Alaoui",
    service: "Institut National d'Hygiène",
    dateDepart: "2023-10-15",
    dateRetour: "2023-10-16",
  },
  {
    id: "#MO-2023-441",
    objet: "Contrôle sanitaire frontalier",
    destination: "Port Tanger Med",
    periode: "28/09/2023 - 30/09/2023",
    ville: "Tanger",
    statut: "Refusé",
    typeMission: "NATIONALE",
    pays: "Maroc",
    site: "Port Tanger Med",
    agent: "Dr. Ahmed Alaoui",
    service: "Direction des Affaires Maritimes",
    motifRefus:
      "Budget formation épuisé pour le trimestre. Veuillez soumettre une nouvelle demande au T1 2024.",
    dateDepart: "2023-09-28",
    dateRetour: "2023-09-30",
  },
  {
    id: "#MO-2023-435",
    objet: "Formation Bloc Opératoire",
    destination: "Centre Hospitalier Ibn Sina",
    periode: "20/09/2023 - 25/09/2023",
    ville: "Marrakech",
    statut: "Approuvé",
    typeMission: "NATIONALE",
    pays: "Maroc",
    site: "CHU Ibn Sina, Bloc B",
    agent: "Dr. Ahmed Alaoui",
    service: "Centre Hospitalier Ibn Sina",
    dateDepart: "2023-09-20",
    dateRetour: "2023-09-25",
  },
  {
    id: "#MO-2024-102",
    objet: "Conférence OMS — santé publique",
    destination: "Siège OMS",
    periode: "12/03/2024 - 15/03/2024",
    ville: "Genève",
    statut: "En attente",
    typeMission: "ETRANGERE",
    pays: "Suisse",
    site: "Siège OMS, avenue Appia",
    agent: "Dr. Ahmed Alaoui",
    service: "Direction des Ressources Humaines",
    dateDepart: "2024-03-12",
    dateRetour: "2024-03-15",
  },
];

export const paysEtrangerMock = [
  "France",
  "Belgique",
  "Espagne",
  "Allemagne",
  "Suisse",
  "Tunisie",
  "Algérie",
  "Sénégal",
  "Égypte",
  "Émirats arabes unis",
  "Canada",
  "États-Unis",
  "Royaume-Uni",
  "Italie",
  "Turquie",
];

export const villesMock = [
  "Casablanca",
  "Rabat",
  "Marrakech",
  "Fès",
  "Tanger",
  "Ifrane",
  "Agadir",
];

export const agentsMock = [
  "Dr. Ahmed Alaoui — Médecin Spécialiste",
  "Mme. Zahra Benali — Secrétaire",
  "M. Karim Idrissi — Infirmier",
];

export interface AgentFonc {
  id: string;
  nom: string;
  ppr: string;
  grade: string;
  photoUrl?: string;
}

/** Agents de démonstration (avec PPR) */
export const agentsFoncMock: AgentFonc[] = [
  {
    id: "a1",
    nom: "Dr. Ahmed Alaoui",
    ppr: "123456",
    grade: "Médecin Spécialiste",
    photoUrl:
      "https://api.dicebear.com/9.x/notionists/svg?seed=AhmedAlaoui&backgroundColor=b6e3f4",
  },
  {
    id: "a2",
    nom: "Mme. Zahra Benali",
    ppr: "234567",
    grade: "Secrétaire",
    photoUrl:
      "https://api.dicebear.com/9.x/notionists/svg?seed=ZahraBenali&backgroundColor=c0aede",
  },
  {
    id: "a3",
    nom: "M. Karim Idrissi",
    ppr: "345678",
    grade: "Infirmier",
    photoUrl:
      "https://api.dicebear.com/9.x/notionists/svg?seed=KarimIdrissi&backgroundColor=ffd5dc",
  },
];

export function formatAgentLabel(a: AgentFonc): string {
  return `${a.nom} — ${a.grade} (PPR ${a.ppr})`;
}

export const PAGE_SIZE = 4;
export const TOTAL_MISSIONS = 12;
