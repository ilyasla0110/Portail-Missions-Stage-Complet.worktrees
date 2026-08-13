/** Helpers de validation métier / dates (format ISO yyyy-mm-dd). */

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, day] = value.split("-").map(Number);
  const d = new Date(y, m - 1, day);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === y &&
    d.getMonth() + 1 === m &&
    d.getDate() === day
  );
}

export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Date strictement avant aujourd'hui (le jour J est autorisé). */
export function isPastDate(iso: string): boolean {
  if (!isValidIsoDate(iso)) return false;
  return iso < todayIso();
}

/** Fin doit être >= début (même jour autorisé). */
export function isDateRangeValid(start: string, end: string): boolean {
  if (!start || !end) return false;
  if (!isValidIsoDate(start) || !isValidIsoDate(end)) return false;
  return end >= start;
}

/**
 * Validation pour création de mission :
 * - dates renseignées et valides
 * - début ≤ fin
 * - aucune date dans le passé
 */
export function dateRangeError(start: string, end: string): string | null {
  if (!start && !end) return "Veuillez renseigner les dates de début et de fin.";
  if (!start) return "Veuillez renseigner la date de début.";
  if (!end) return "Veuillez renseigner la date de fin.";
  if (!isValidIsoDate(start)) return "La date de début est invalide.";
  if (!isValidIsoDate(end)) return "La date de fin est invalide.";
  if (isPastDate(start)) {
    return "La date de début ne peut pas être dans le passé.";
  }
  if (isPastDate(end)) {
    return "La date de fin ne peut pas être dans le passé.";
  }
  if (end < start) {
    return "La date de début ne peut pas être après la date de fin.";
  }
  return null;
}

/** Filtre Du/Au — le passé est autorisé pour l'historique. */
export function filterDateRangeError(
  from: string,
  to: string,
): string | null {
  if (!from && !to) return null;
  if (from && !isValidIsoDate(from)) return "La date « Du » est invalide.";
  if (to && !isValidIsoDate(to)) return "La date « Au » est invalide.";
  if (from && to && to < from) {
    return "La date « Du » ne peut pas être après la date « Au ».";
  }
  return null;
}

/** Affichage FR avec année : 05/10/2023 - 08/10/2023 */
export function formatPeriodeFr(debutIso: string, finIso: string): string {
  const fmt = (iso: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
    const [y, m, day] = iso.split("-");
    return `${day}/${m}/${y}`;
  };
  return `${fmt(debutIso)} - ${fmt(finIso)}`;
}

export function objetMissionError(objet: string): string | null {
  const t = objet.trim().replace(/\s+/g, " ");
  if (!t) return "Veuillez saisir l'objet de la mission.";
  if (t.length < 10) {
    return "L'objet doit contenir au moins 10 caractères.";
  }
  if (!/[a-zA-ZÀ-ÿ]/.test(t)) {
    return "L'objet doit contenir du texte.";
  }
  if (!t.includes(" ")) {
    return "Décrivez l'objet en une phrase (au moins 2 mots).";
  }
  const words = t.split(" ").filter((w) => w.length >= 2);
  if (words.length < 2) {
    return "Décrivez l'objet en une phrase claire (au moins 2 mots).";
  }
  return null;
}

export function isMissionDateLogical(m: {
  dateDepart?: string;
  dateRetour?: string;
  periode?: string;
}): boolean {
  if (m.dateDepart && m.dateRetour) {
    return isDateRangeValid(m.dateDepart, m.dateRetour);
  }
  if (m.periode) {
    const withYear = m.periode.match(
      /^(\d{2})\/(\d{2})\/(\d{4})\s*-\s*(\d{2})\/(\d{2})\/(\d{4})$/,
    );
    if (withYear) {
      const [, d1, m1, y1, d2, m2, y2] = withYear;
      return isDateRangeValid(`${y1}-${m1}-${d1}`, `${y2}-${m2}-${d2}`);
    }
    const match = m.periode.match(
      /^(\d{2})\/(\d{2})\s*-\s*(\d{2})\/(\d{2})$/,
    );
    if (match) {
      const [, d1, m1, d2, m2] = match;
      if (Number(m2) < Number(m1)) return true;
      const start = Number(m1) * 100 + Number(d1);
      const end = Number(m2) * 100 + Number(d2);
      return end >= start;
    }
  }
  if (m.dateDepart || m.dateRetour) return false;
  return true;
}
