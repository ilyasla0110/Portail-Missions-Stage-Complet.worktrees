/** Villes / localités hors Maroc — jamais dans le référentiel national. */
export const VILLES_HORS_MAROC = [
  "genève",
  "geneve",
  "paris",
  "lyon",
  "marseille",
  "bruxelles",
  "madrid",
  "barcelone",
  "lisbonne",
  "london",
  "londres",
  "berlin",
  "rome",
  "milan",
  "tunis",
  "alger",
  "caire",
  "le caire",
  "new york",
  "montréal",
  "montreal",
  "toronto",
  "dubai",
  "abou dabi",
  "doha",
  "istanbul",
] as const;

export function isVilleHorsMaroc(libelle: string): boolean {
  const n = libelle.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  return VILLES_HORS_MAROC.some((v) => {
    const vv = v.normalize("NFD").replace(/\p{M}/gu, "");
    return n === vv || n.includes(vv);
  });
}

export function villeMarocError(libelle: string): string | null {
  const t = libelle.trim();
  if (!t) return "Veuillez saisir le nom de la ville.";
  if (t.length < 2) return "Le nom de ville est trop court.";
  if (isVilleHorsMaroc(t)) {
    return `« ${t} » n'est pas une ville du Maroc. Pour l'étranger, choisissez le type « Étranger ».`;
  }
  return null;
}
