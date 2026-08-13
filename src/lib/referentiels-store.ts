import { type AgentFonc, formatAgentLabel } from "./mock-data";

export const REFERENTIELS_UPDATED_EVENT = "referentiels-updated";

function notify() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(REFERENTIELS_UPDATED_EVENT));
  }
}

export async function getVilles(): Promise<string[]> {
  const res = await fetch("/api/villes", { cache: "no-store" });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    villes?: { libelle: string; isSeed: boolean }[];
  };
  return (data.villes ?? []).map((v) => v.libelle);
}

export async function addVille(ville: string): Promise<boolean> {
  const res = await fetch("/api/villes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ libelle: ville }),
  });
  if (!res.ok) return false;
  notify();
  return true;
}

export async function getCustomVilles(): Promise<string[]> {
  const res = await fetch("/api/villes", { cache: "no-store" });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    villes?: { libelle: string; isSeed: boolean }[];
  };
  return (data.villes ?? []).filter((v) => !v.isSeed).map((v) => v.libelle);
}

export async function removeVille(ville: string): Promise<boolean> {
  const res = await fetch(
    `/api/villes?libelle=${encodeURIComponent(ville)}`,
    { method: "DELETE" },
  );
  if (!res.ok) return false;
  notify();
  return true;
}

export async function isCustomVille(ville: string): Promise<boolean> {
  const custom = await getCustomVilles();
  return custom.includes(ville);
}

export type GradeOption = { id: number; libelle: string; prix: string };

export async function getGrades(): Promise<GradeOption[]> {
  const res = await fetch("/api/grades", { cache: "no-store" });
  if (!res.ok) return [];
  const data = (await res.json()) as { grades?: GradeOption[] };
  return data.grades ?? [];
}

/** @deprecated Utiliser getGrades() — conservé pour compatibilité temporaire. */
export const gradesMock: GradeOption[] = [];

type AgentRow = AgentFonc & { isSeed?: boolean };

export async function getAgents(): Promise<AgentFonc[]> {
  const res = await fetch("/api/agents", { cache: "no-store" });
  if (!res.ok) return [];
  const data = (await res.json()) as { agents?: AgentRow[] };
  return data.agents ?? [];
}

export async function getAgentLabels(): Promise<string[]> {
  const agents = await getAgents();
  return agents.map(formatAgentLabel);
}

export async function isCustomAgent(id: string): Promise<boolean> {
  const agents = (await getAgents()) as AgentRow[];
  const a = agents.find((x) => x.id === id);
  return !!a && a.isSeed !== true;
}

export type AddAgentResult =
  | { ok: true; agent: AgentFonc; loginHint?: string }
  | { ok: false; error: string };

export async function addAgent(input: {
  nom: string;
  ppr: string;
  grade: string;
  photoUrl?: string;
}): Promise<AddAgentResult> {
  const res = await fetch("/api/agents", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as {
    agent?: AgentFonc;
    error?: string;
    loginHint?: string;
  };
  if (!res.ok || !data.agent) {
    return { ok: false, error: data.error ?? "Échec de l'ajout." };
  }
  notify();
  return { ok: true, agent: data.agent, loginHint: data.loginHint };
}

export async function findAgentByName(
  nom: string,
): Promise<AgentFonc | undefined> {
  const n = nom.trim().toLowerCase();
  const agents = await getAgents();
  return agents.find(
    (a) =>
      a.nom.toLowerCase() === n ||
      a.nom.toLowerCase().includes(n) ||
      n.includes(a.nom.toLowerCase()),
  );
}

export async function updateGrade(
  id: number,
  prix: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await fetch("/api/grades", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, prix }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    return { ok: false, error: data.error ?? "Échec de la mise à jour." };
  }
  return { ok: true };
}

export async function removeAgent(id: string): Promise<boolean> {
  const res = await fetch(`/api/agents?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok) return false;
  notify();
  return true;
}
