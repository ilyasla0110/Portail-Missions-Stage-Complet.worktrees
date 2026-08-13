import type { MissionRow, StatutMission } from "./mock-data";

export const MISSIONS_UPDATED_EVENT = "missions-updated";
const MISSIONS_CACHE_TTL_MS = 90_000;
const MISSIONS_CACHE_STORAGE_KEY = "missions-cache-v1";

let missionsCache: MissionRow[] | null = null;
let missionsCacheAt = 0;
let missionsInFlight: Promise<MissionRow[]> | null = null;
let activeMissionsRequests = 0;
const loadingListeners = new Set<(loading: boolean) => void>();

function emitLoadingState() {
  const loading = activeMissionsRequests > 0;
  loadingListeners.forEach((listener) => listener(loading));
}

function startRequest() {
  activeMissionsRequests += 1;
  emitLoadingState();
}

function endRequest() {
  activeMissionsRequests = Math.max(0, activeMissionsRequests - 1);
  emitLoadingState();
}

function saveCacheSnapshot(data: MissionRow[]) {
  missionsCache = data;
  missionsCacheAt = Date.now();
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      MISSIONS_CACHE_STORAGE_KEY,
      JSON.stringify({ at: missionsCacheAt, data }),
    );
  } catch {
    // Storage quota / privacy mode: cache stays in-memory only.
  }
}

function loadCacheSnapshot() {
  if (missionsCache || typeof window === "undefined") return;
  try {
    const raw = window.sessionStorage.getItem(MISSIONS_CACHE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as { at?: number; data?: MissionRow[] };
    if (!Array.isArray(parsed.data) || typeof parsed.at !== "number") return;
    missionsCache = parsed.data;
    missionsCacheAt = parsed.at;
  } catch {
    // Ignore malformed cache payload and keep cold state.
  }
}

async function fetchAllMissionsFromApi(): Promise<MissionRow[]> {
  startRequest();
  try {
    const res = await fetch("/api/missions", { cache: "no-store" });
    if (!res.ok) return [];
    const data = (await res.json()) as { missions?: MissionRow[] };
    const missions = data.missions ?? [];
    saveCacheSnapshot(missions);
    return missions;
  } finally {
    endRequest();
  }
}

function getOrStartMissionsRequest(): Promise<MissionRow[]> {
  if (!missionsInFlight) {
    missionsInFlight = fetchAllMissionsFromApi().finally(() => {
      missionsInFlight = null;
    });
  }
  return missionsInFlight;
}

function notifyUpdate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(MISSIONS_UPDATED_EVENT));
  }
}

export function subscribeMissionsLoading(listener: (loading: boolean) => void) {
  loadingListeners.add(listener);
  listener(activeMissionsRequests > 0);
  return () => {
    loadingListeners.delete(listener);
  };
}

export function warmMissionsCache() {
  void getAllMissions({ backgroundRefresh: true });
}

export async function getAllMissions(options?: {
  forceRefresh?: boolean;
  backgroundRefresh?: boolean;
}): Promise<MissionRow[]> {
  loadCacheSnapshot();

  const now = Date.now();
  const cacheIsFresh =
    missionsCache !== null && now - missionsCacheAt <= MISSIONS_CACHE_TTL_MS;

  if (!options?.forceRefresh && cacheIsFresh && missionsCache) {
    return missionsCache;
  }

  if (!options?.forceRefresh && missionsCache) {
    if (options?.backgroundRefresh) {
      void getOrStartMissionsRequest();
      return missionsCache;
    }
  }

  return getOrStartMissionsRequest();
}

export function isCustomMission(m: MissionRow | string): boolean {
  if (typeof m === "string") return !m.startsWith("#MO-2023") && !m.startsWith("#MO-2024");
  return m.isCatalogue !== true;
}

export async function addMission(
  mission: MissionRow,
): Promise<
  { ok: true; mission: MissionRow } | { ok: false; error: string }
> {
  const res = await fetch("/api/missions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mission }),
  });
  const data = (await res.json()) as {
    mission?: MissionRow;
    error?: string;
  };
  if (!res.ok || !data.mission) {
    return { ok: false, error: data.error ?? "Échec de l'enregistrement." };
  }
  if (missionsCache) {
    saveCacheSnapshot([data.mission, ...missionsCache]);
  }
  notifyUpdate();
  return { ok: true, mission: data.mission };
}

export async function deleteMission(id: string): Promise<boolean> {
  const res = await fetch(`/api/missions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok) return false;
  if (missionsCache) {
    saveCacheSnapshot(missionsCache.filter((mission) => mission.id !== id));
  }
  notifyUpdate();
  return true;
}

export async function updateMissionStatus(
  id: string,
  statut: StatutMission,
  options?: { motifRefus?: string; validatedBy?: string },
): Promise<void> {
  const res = await fetch(`/api/missions/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      statut,
      motifRefus: options?.motifRefus,
    }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Échec de la mise à jour.");
  }
  if (missionsCache) {
    saveCacheSnapshot(
      missionsCache.map((mission) =>
        mission.id === id
          ? {
              ...mission,
              statut,
              motifRefus: options?.motifRefus ?? mission.motifRefus,
            }
          : mission,
      ),
    );
  }
  notifyUpdate();
}

/** Identifiant provisoire côté client — le serveur en génère un unique à l'enregistrement. */
export function generateMissionId(): string {
  const year = new Date().getFullYear();
  const num = `${Date.now().toString().slice(-5)}${Math.floor(Math.random() * 10)}`;
  return `#MO-${year}-${num}`;
}
