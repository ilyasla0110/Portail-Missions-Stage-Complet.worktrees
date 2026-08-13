"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { exportToExcel, stampFileName } from "@/lib/export-excel";
import {
  getAuditLog,
  getActionLabel,
  formatAuditDate,
  AUDIT_UPDATED_EVENT,
  type AuditAction,
  type ActionType,
} from "@/lib/audit-store";

const TYPE_FILTERS: { value: ActionType | "ALL"; label: string }[] = [
  { value: "ALL", label: "Tous les types" },
  { value: "CREATION", label: "Création" },
  { value: "APPROBATION", label: "Approbation" },
  { value: "REFUS", label: "Refus" },
  { value: "IMPRESSION", label: "Impression" },
  { value: "SUPPRESSION", label: "Suppression" },
];

function roleFr(role: string): string {
  if (role === "CHEF") return "Chef";
  if (role === "SECRETAIRE") return "Secrétaire";
  return "Fonctionnaire";
}

export default function JournalPage() {
  const { user } = useAuth();
  const { showToast, showError } = useToast();
  const [actions, setActions] = useState<AuditAction[]>([]);
  const [typeFilter, setTypeFilter] = useState<ActionType | "ALL">("ALL");

  const refresh = useCallback(() => {
    void (async () => {
      setActions(await getAuditLog());
    })();
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener(AUDIT_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(AUDIT_UPDATED_EVENT, refresh);
  }, [refresh]);

  const filtered = useMemo(() => {
    if (typeFilter === "ALL") return actions;
    return actions.filter((a) => a.type === typeFilter);
  }, [actions, typeFilter]);

  function handleExportExcel() {
    if (filtered.length === 0) {
      showError("Aucune action à exporter.");
      return;
    }
    const rows = filtered.map((a) => ({
      Date: formatAuditDate(a.date),
      "Type d'action": getActionLabel(a.type),
      Utilisateur: a.userName,
      Profil: roleFr(a.userRole),
      Mission: a.missionId ?? "",
      Détail: a.detail ?? "",
    }));
    exportToExcel(rows, {
      sheetName: "Journal",
      fileName: stampFileName("journal_actions"),
    });
    showToast(`${filtered.length} action(s) exportée(s) en Excel.`);
  }

  if (user?.role !== "SECRETAIRE" && user?.role !== "CHEF") {
    return (
      <div className="px-8 py-6 text-sm text-ms-muted">
        Accès réservé à la secrétaire et au chef de service.
      </div>
    );
  }

  return (
    <div className="page-wrap">
      <div className="page-hero flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="section-title">Journal des actions</h1>
          <p className="section-subtitle">
            Traçabilité : type d&apos;action, auteur et date (création,
            validation, impression…)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as ActionType | "ALL")
            }
            className="rounded-lg border border-ms-border bg-white px-3 py-2 text-sm outline-none focus:border-ms-blue-dark"
          >
            {TYPE_FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleExportExcel}
            className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Exporter Excel
          </button>
        </div>
      </div>

      <div className="surface-card mt-8 overflow-hidden">
        {filtered.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-ms-muted">
            Aucune action enregistrée pour le moment.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ms-border bg-gray-50 text-xs font-semibold uppercase tracking-wide text-ms-muted">
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Type d&apos;action</th>
                <th className="px-6 py-3">Utilisateur</th>
                <th className="px-6 py-3">Mission</th>
                <th className="px-6 py-3">Détail</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr
                  key={a.id}
                  className="border-b border-ms-border last:border-0 hover:bg-gray-50/50"
                >
                  <td className="whitespace-nowrap px-6 py-3 text-gray-700">
                    {formatAuditDate(a.date)}
                  </td>
                  <td className="px-6 py-3">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-ms-blue-dark">
                      {getActionLabel(a.type)}
                    </span>
                  </td>
                  <td className="px-6 py-3">
                    <p className="font-medium text-gray-900">{a.userName}</p>
                    <p className="text-xs text-ms-muted">
                      {roleFr(a.userRole)}
                    </p>
                  </td>
                  <td className="px-6 py-3 font-medium text-ms-blue-dark">
                    {a.missionId ?? "—"}
                  </td>
                  <td className="px-6 py-3 text-ms-muted">
                    {a.detail ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
