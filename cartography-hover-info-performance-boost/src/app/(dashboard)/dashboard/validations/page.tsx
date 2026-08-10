"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PersonAvatar } from "@/components/ui/PersonAvatar";
import { useToast } from "@/contexts/ToastContext";
import {
  getAllMissions,
  updateMissionStatus,
  MISSIONS_UPDATED_EVENT,
} from "@/lib/missions-store";
import { logAction } from "@/lib/audit-store";
import { getAgents } from "@/lib/referentiels-store";
import type { MissionRow } from "@/lib/mock-data";
import type { AgentFonc } from "@/lib/mock-data";

export default function ValidationsPage() {
  const { user } = useAuth();
  const [missions, setMissions] = useState<MissionRow[]>([]);
  const [agents, setAgents] = useState<AgentFonc[]>([]);
  const [motif, setMotif] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** Affiche la zone motif seulement après clic sur Refuser */
  const [refuseOpenId, setRefuseOpenId] = useState<string | null>(null);
  const { showToast, showError } = useToast();

  useEffect(() => {
    void getAgents().then(setAgents);
  }, []);

  function photoFor(agent?: string) {
    if (!agent) return undefined;
    const n = agent.toLowerCase();
    return agents.find(
      (a) =>
        a.nom.toLowerCase() === n ||
        a.nom.toLowerCase().includes(n) ||
        n.includes(a.nom.toLowerCase()),
    )?.photoUrl;
  }

  const refresh = useCallback(() => {
    void (async () => {
      const all = await getAllMissions();
      setMissions(all.filter((m) => m.statut === "En attente"));
    })();
  }, []);

  useEffect(() => {
    refresh();
    const h = () => refresh();
    window.addEventListener(MISSIONS_UPDATED_EVENT, h);
    return () => window.removeEventListener(MISSIONS_UPDATED_EVENT, h);
  }, [refresh]);

  async function handleApprove(id: string) {
    try {
      await updateMissionStatus(id, "Approuvé", {
        validatedBy: user?.name,
      });
    } catch {
      showError("Échec de l'approbation. Réessayez.");
      return;
    }
    if (user) {
      await logAction({
        type: "APPROBATION",
        userName: user.name,
        userRole: user.role,
        missionId: id,
      });
    }
    showToast(`Mission ${id} approuvée. Le fonctionnaire a été notifié.`);
    setSelectedId(null);
    setRefuseOpenId(null);
    setMotif("");
    refresh();
  }

  async function handleReject(id: string) {
    if (refuseOpenId !== id) {
      setRefuseOpenId(id);
      setMotif("");
      return;
    }
    if (!motif.trim()) {
      showError("Veuillez saisir un motif de refus.");
      return;
    }
    if (motif.trim().length < 5) {
      showError("Le motif de refus doit contenir au moins 5 caractères.");
      return;
    }
    try {
      await updateMissionStatus(id, "Refusé", {
        motifRefus: motif.trim(),
        validatedBy: user?.name,
      });
    } catch (e) {
      showError(e instanceof Error ? e.message : "Échec du refus.");
      return;
    }
    if (user) {
      await logAction({
        type: "REFUS",
        userName: user.name,
        userRole: user.role,
        missionId: id,
        detail: motif.trim(),
      });
    }
    showToast(`Mission ${id} refusée. Le fonctionnaire a été notifié.`);
    setSelectedId(null);
    setRefuseOpenId(null);
    setMotif("");
    refresh();
  }

  function resetTreatment() {
    setSelectedId(null);
    setRefuseOpenId(null);
    setMotif("");
  }

  return (
    <div className="page-wrap">
      <div className="page-hero">
        <h1 className="section-title">Validations — Chef de service</h1>
        <p className="section-subtitle">
          Approuver ou refuser les demandes en attente (accès réservé au profil
          Chef)
        </p>
      </div>

      {missions.length === 0 ? (
        <div className="surface-card mt-8 border-dashed p-12 text-center text-ms-muted">
          Aucune demande en attente de validation.
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {missions.map((m) => (
            <div
              key={m.id}
              className="surface-card p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex gap-3">
                  <PersonAvatar
                    name={m.agent ?? "Agent"}
                    photoUrl={photoFor(m.agent)}
                    size={44}
                  />
                  <div>
                    <p className="font-semibold text-ms-blue-dark">{m.id}</p>
                    <p className="mt-1 text-lg font-medium text-gray-900">
                      {m.objet}
                    </p>
                    <p className="text-sm text-ms-muted">
                      {m.agent} ·{" "}
                      {m.typeMission === "ETRANGERE"
                        ? `${m.pays ?? "Étranger"} / ${m.ville}`
                        : m.ville}{" "}
                      · {m.periode}
                    </p>
                  </div>
                </div>
                <StatusBadge statut={m.statut} />
              </div>

              {selectedId === m.id ? (
                <div className="mt-4 border-t border-ms-border pt-4">
                  {refuseOpenId === m.id ? (
                    <>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Motif de refus (obligatoire)
                      </label>
                      <textarea
                        value={motif}
                        onChange={(e) => setMotif(e.target.value)}
                        rows={3}
                        className="w-full rounded-lg border border-ms-border px-3 py-2 text-sm"
                        placeholder="Indiquez la raison du refus…"
                        autoFocus
                      />
                      <div className="mt-3 flex gap-3">
                        <button
                          type="button"
                          onClick={() => void handleReject(m.id)}
                          className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                        >
                          <X className="h-4 w-4" />
                          Confirmer le refus
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRefuseOpenId(null);
                            setMotif("");
                          }}
                          className="rounded-lg border border-ms-border px-4 py-2 text-sm text-gray-600"
                        >
                          Retour
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => void handleApprove(m.id)}
                        className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
                      >
                        <Check className="h-4 w-4" />
                        Approuver
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleReject(m.id)}
                        className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                      >
                        <X className="h-4 w-4" />
                        Refuser
                      </button>
                      <button
                        type="button"
                        onClick={resetTreatment}
                        className="rounded-lg border border-ms-border px-4 py-2 text-sm text-gray-600"
                      >
                        Annuler
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(m.id);
                    setRefuseOpenId(null);
                    setMotif("");
                  }}
                  className="mt-4 rounded-lg bg-ms-blue-dark px-4 py-2 text-sm font-semibold text-white hover:bg-ms-blue-darker"
                >
                  Traiter cette demande
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
