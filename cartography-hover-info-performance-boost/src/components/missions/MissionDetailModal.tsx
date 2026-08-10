"use client";

import { useEffect, useState } from "react";
import type { MissionRow } from "@/lib/mock-data";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { printOrdreMission } from "@/lib/print-mission";
import { useToast } from "@/contexts/ToastContext";
import { useAuth } from "@/contexts/AuthContext";
import {
  getActionsForMission,
  getLastPrint,
  formatAuditDate,
  getActionLabel,
  AUDIT_UPDATED_EVENT,
  type AuditAction,
} from "@/lib/audit-store";
import { Printer } from "lucide-react";
import { PersonAvatar } from "@/components/ui/PersonAvatar";
import { getAgents } from "@/lib/referentiels-store";
import type { AgentFonc } from "@/lib/mock-data";

interface MissionDetailModalProps {
  mission: MissionRow | null;
  onClose: () => void;
  canPrint?: boolean;
}

export function MissionDetailModal({
  mission,
  onClose,
  canPrint = true,
}: MissionDetailModalProps) {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [actions, setActions] = useState<AuditAction[]>([]);
  const [lastPrint, setLastPrint] = useState<AuditAction | null>(null);
  const [agentPhoto, setAgentPhoto] = useState<string | undefined>();

  const canSeeTrace =
    user?.role === "SECRETAIRE" || user?.role === "CHEF";

  useEffect(() => {
    if (!mission?.agent) {
      setAgentPhoto(undefined);
      return;
    }
    void (async () => {
      const agents = await getAgents();
      const n = mission.agent!.toLowerCase();
      const found = agents.find(
        (a: AgentFonc) =>
          a.nom.toLowerCase() === n ||
          a.nom.toLowerCase().includes(n) ||
          n.includes(a.nom.toLowerCase()),
      );
      setAgentPhoto(found?.photoUrl);
    })();
  }, [mission]);

  useEffect(() => {
    if (!mission) return;
    const refresh = () => {
      void (async () => {
        setActions(await getActionsForMission(mission.id));
        setLastPrint(await getLastPrint(mission.id));
      })();
    };
    refresh();
    window.addEventListener(AUDIT_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(AUDIT_UPDATED_EVENT, refresh);
  }, [mission]);

  if (!mission) return null;

  const isRefused = mission.statut === "Refusé";
  const isApproved = mission.statut === "Approuvé";

  return (
    <Modal
      open={!!mission}
      onClose={onClose}
      title={isRefused ? "Motif du refus" : "Détail de la mission"}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-ms-border px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Fermer
          </button>
          {isApproved && canPrint && user && (
            <button
              type="button"
              onClick={() => {
                printOrdreMission(mission, showToast, {
                  name: user.name,
                  role: user.role,
                });
              }}
              className="flex cursor-pointer items-center gap-2 rounded-lg bg-ms-blue-dark px-4 py-2 text-sm font-semibold text-white hover:bg-ms-blue-darker"
            >
              <Printer className="h-4 w-4" />
              Imprimer l&apos;ordre
            </button>
          )}
        </>
      }
    >
      <div className="space-y-4 text-sm">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-ms-blue-dark">{mission.id}</span>
          <StatusBadge statut={mission.statut} />
        </div>
        <dl className="space-y-2">
          <Row label="Objet" value={mission.objet} />
          <Row
            label="Type de mission"
            value={
              mission.typeMission === "ETRANGERE"
                ? `Étranger${mission.pays ? ` — ${mission.pays}` : ""}`
                : "Maroc"
            }
          />
          {mission.typeMission === "ETRANGERE" && mission.pays && (
            <Row label="Pays de destination" value={mission.pays} />
          )}
          <Row label="Destination" value={mission.destination} />
          <Row label="Ville" value={mission.ville} />
          <Row label="Site" value={mission.site ?? "—"} />
          <Row label="Période" value={mission.periode} />
          {mission.agent && (
            <div className="flex items-center gap-3">
              <PersonAvatar
                name={mission.agent}
                photoUrl={agentPhoto}
                size={40}
              />
              <Row label="Agent" value={mission.agent} />
            </div>
          )}
        </dl>

        {canSeeTrace && (
          <div className="rounded-lg border border-ms-border bg-gray-50 p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ms-muted">
              Impression
            </p>
            {lastPrint ? (
              <dl className="space-y-1">
                <Row
                  label="Date d'impression"
                  value={formatAuditDate(lastPrint.date)}
                />
                <Row
                  label="Imprimé par"
                  value={`${lastPrint.userName} (${roleFr(lastPrint.userRole)})`}
                />
              </dl>
            ) : (
              <p className="text-ms-muted">Aucune impression enregistrée.</p>
            )}
          </div>
        )}

        {canSeeTrace && actions.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ms-muted">
              Historique des actions
            </p>
            <ul className="max-h-40 space-y-2 overflow-y-auto">
              {actions.map((a) => (
                <li
                  key={a.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-ms-border bg-white px-3 py-2"
                >
                  <div>
                    <p className="font-medium text-gray-900">
                      {getActionLabel(a.type)}
                    </p>
                    <p className="text-xs text-ms-muted">
                      {a.userName} · {roleFr(a.userRole)}
                    </p>
                  </div>
                  <time className="shrink-0 text-xs text-ms-muted">
                    {formatAuditDate(a.date)}
                  </time>
                </li>
              ))}
            </ul>
          </div>
        )}

        {isRefused && mission.motifRefus && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
            <p className="mb-1 text-xs font-semibold uppercase">Motif</p>
            <p>{mission.motifRefus}</p>
          </div>
        )}
      </div>
    </Modal>
  );
}

function roleFr(role: string): string {
  if (role === "CHEF") return "Chef";
  if (role === "SECRETAIRE") return "Secrétaire";
  return "Fonctionnaire";
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-ms-muted">{label}</dt>
      <dd className="text-gray-900">{value}</dd>
    </div>
  );
}
