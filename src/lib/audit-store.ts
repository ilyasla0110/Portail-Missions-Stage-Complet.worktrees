import type { UserRole } from "./auth-types";

export type ActionType =
  | "CREATION"
  | "APPROBATION"
  | "REFUS"
  | "IMPRESSION"
  | "SUPPRESSION";

export interface AuditAction {
  id: string;
  type: ActionType;
  date: string;
  userName: string;
  userRole: UserRole;
  missionId?: string;
  detail?: string;
}

export const AUDIT_UPDATED_EVENT = "audit-updated";

const ACTION_LABELS: Record<ActionType, string> = {
  CREATION: "Création de demande",
  APPROBATION: "Approbation",
  REFUS: "Refus",
  IMPRESSION: "Impression ordre de mission",
  SUPPRESSION: "Suppression de mission",
};

export function getActionLabel(type: ActionType): string {
  return ACTION_LABELS[type];
}

function notify() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUDIT_UPDATED_EVENT));
  }
}

export async function getAuditLog(): Promise<AuditAction[]> {
  const res = await fetch("/api/audit", { cache: "no-store" });
  if (!res.ok) return [];
  const data = (await res.json()) as { actions?: AuditAction[] };
  return data.actions ?? [];
}

export async function getActionsForMission(
  missionId: string,
): Promise<AuditAction[]> {
  const all = await getAuditLog();
  return all.filter((a) => a.missionId === missionId);
}

export async function getLastPrint(
  missionId: string,
): Promise<AuditAction | null> {
  const actions = await getActionsForMission(missionId);
  return actions.find((a) => a.type === "IMPRESSION") ?? null;
}

export async function logAction(input: {
  type: ActionType;
  userName: string;
  userRole: UserRole;
  missionId?: string;
  detail?: string;
}): Promise<AuditAction> {
  const res = await fetch("/api/audit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as { action?: AuditAction };
  notify();
  return (
    data.action ?? {
      id: `aud-${Date.now()}`,
      type: input.type,
      date: new Date().toISOString(),
      userName: input.userName,
      userRole: input.userRole,
      missionId: input.missionId,
      detail: input.detail,
    }
  );
}

export function formatAuditDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
