"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Filter,
  Printer,
  Eye,
  Info,
  ChevronLeft,
  ChevronRight,
  Search,
  FileSpreadsheet,
  Trash2,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { MissionDetailModal } from "@/components/missions/MissionDetailModal";
import { printOrdreMission } from "@/lib/print-mission";
import { exportToExcel, stampFileName } from "@/lib/export-excel";
import { useToast } from "@/contexts/ToastContext";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";
import { PersonAvatar } from "@/components/ui/PersonAvatar";
import { getAgents } from "@/lib/referentiels-store";
import {
  deleteMission,
  isCustomMission,
  MISSIONS_UPDATED_EVENT,
} from "@/lib/missions-store";
import { hasPermission } from "@/lib/auth";
import { logAction } from "@/lib/audit-store";
import {
  PAGE_SIZE,
  TOTAL_MISSIONS,
  typeMissionLabel,
  type MissionRow,
  type StatutMission,
  type TypeMission,
  type AgentFonc,
} from "@/lib/mock-data";
import { filterDateRangeError } from "@/lib/validation";

const ALL = "Tous les statuts";
const ALL_TYPES = "Tous les types";

function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function parseAdvancedQuery(query: string): {
  rawTerms: string[];
  fields: Record<string, string[]>;
} {
  const parts = query.split(/\s+/).filter(Boolean);
  const fields: Record<string, string[]> = {};
  const rawTerms: string[] = [];
  parts.forEach((part) => {
    const idx = part.indexOf(":");
    if (idx > 0) {
      const key = part.slice(0, idx).toLowerCase();
      const value = part.slice(idx + 1).trim();
      if (value) {
        fields[key] = [...(fields[key] ?? []), normalizeSearch(value)];
      }
    } else {
      rawTerms.push(normalizeSearch(part));
    }
  });
  return { rawTerms, fields };
}

/** Vérifie si la période de mission chevauche [from, to] (ISO yyyy-mm-dd). */
function missionInPeriod(
  m: MissionRow,
  from: string,
  to: string,
): boolean {
  const start = m.dateDepart ?? "";
  const end = m.dateRetour ?? m.dateDepart ?? "";
  if (!start && !end) return false;
  const s = start || end;
  const e = end || start;
  if (from && e < from) return false;
  if (to && s > to) return false;
  return true;
}

interface MissionsTableProps {
  missions: MissionRow[];
  searchQuery?: string;
  canPrint?: boolean;
}

export function MissionsTable({
  missions,
  searchQuery = "",
  canPrint = true,
}: MissionsTableProps) {
  const { showToast, showError } = useToast();
  const { user } = useAuth();
  const { t } = useLocale();
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [statutFilter, setStatutFilter] = useState(ALL);
  const [typeFilter, setTypeFilter] = useState(ALL_TYPES);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [appliedFilter, setAppliedFilter] = useState(ALL);
  const [appliedType, setAppliedType] = useState(ALL_TYPES);
  const [appliedSearch, setAppliedSearch] = useState(searchQuery);
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<MissionRow | null>(null);
  const [agents, setAgents] = useState<AgentFonc[]>([]);

  useEffect(() => {
    void getAgents().then(setAgents);
  }, []);

  useEffect(() => {
    setLocalSearch(searchQuery);
    setAppliedSearch(searchQuery);
    setPage(1);
  }, [searchQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedSearch(localSearch);
      setAppliedFilter(statutFilter);
      setAppliedType(typeFilter);
      setAppliedFrom(dateFrom);
      setAppliedTo(dateTo);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [localSearch, statutFilter, typeFilter, dateFrom, dateTo]);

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

  const filtered = useMemo(() => {
    let list = [...missions];
    const q = normalizeSearch(appliedSearch);
    if (q) {
      const parsed = parseAdvancedQuery(q);
      list = list.filter((m) => {
        const index = normalizeSearch(
          `${m.id} ${m.objet} ${m.ville} ${m.destination} ${m.agent ?? ""} ${m.pays ?? ""} ${m.periode} ${m.statut} ${m.typeMission ?? ""}`,
        );
        const basicMatch = parsed.rawTerms.every((term) => index.includes(term));
        if (!basicMatch) return false;
        const fieldChecks: Array<[string, string]> = [
          ["id", normalizeSearch(m.id)],
          ["agent", normalizeSearch(m.agent ?? "")],
          ["ville", normalizeSearch(m.ville)],
          ["destination", normalizeSearch(m.destination)],
          ["objet", normalizeSearch(m.objet)],
          ["statut", normalizeSearch(m.statut)],
          ["type", normalizeSearch(m.typeMission ?? "NATIONALE")],
          ["pays", normalizeSearch(m.pays ?? "")],
          ["date", normalizeSearch(m.dateDepart ?? "")],
        ];
        return fieldChecks.every(([key, value]) => {
          const needs = parsed.fields[key];
          if (!needs?.length) return true;
          return needs.every((needle) => value.includes(needle));
        });
      });
    }
    if (appliedFilter !== ALL) {
      list = list.filter((m) => m.statut === appliedFilter);
    }
    if (appliedType !== ALL_TYPES) {
      list = list.filter(
        (m) => (m.typeMission ?? "NATIONALE") === appliedType,
      );
    }
    if (appliedFrom || appliedTo) {
      list = list.filter((m) =>
        missionInPeriod(m, appliedFrom, appliedTo),
      );
    }
    return list;
  }, [
    missions,
    appliedSearch,
    appliedFilter,
    appliedType,
    appliedFrom,
    appliedTo,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const start = filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const end = Math.min(currentPage * PAGE_SIZE, filtered.length);

  function handleAction(m: MissionRow) {
    if (m.statut === "Approuvé") {
      if (canPrint && user) {
        printOrdreMission(m, showToast, {
          name: user.name,
          role: user.role,
        });
      } else {
        setSelected(m);
        showToast("Mission approuvée — détail affiché.");
      }
      return;
    }
    setSelected(m);
    if (m.statut === "En attente") {
      showToast(`Ouverture du détail : ${m.id}`);
    } else if (m.statut === "Refusé") {
      showToast(`Motif de refus : ${m.id}`);
    }
  }

  function applyFilter() {
    if (dateFrom || dateTo) {
      const err = filterDateRangeError(dateFrom, dateTo);
      if (err) {
        showError(err);
        return;
      }
    }
    setAppliedFilter(statutFilter);
    setAppliedType(typeFilter);
    setAppliedSearch(localSearch);
    setAppliedFrom(dateFrom);
    setAppliedTo(dateTo);
    setPage(1);
    const parts: string[] = [];
    if (localSearch.trim()) parts.push(`recherche « ${localSearch.trim()} »`);
    if (statutFilter !== ALL) parts.push(`statut ${statutFilter}`);
    if (typeFilter !== ALL_TYPES) {
      parts.push(`type ${typeMissionLabel(typeFilter as TypeMission)}`);
    }
    if (dateFrom || dateTo) {
      parts.push(`période ${dateFrom || "…"} → ${dateTo || "…"}`);
    }
    showToast(
      parts.length
        ? `Filtre appliqué : ${parts.join(", ")}`
        : "Filtre réinitialisé.",
    );
  }

  function handleExportExcel() {
    if (filtered.length === 0) {
      showToast("Aucune mission à exporter.", "error");
      return;
    }
    const rows = filtered.map((m) => ({
      "ID Mission": m.id,
      Type: typeMissionLabel(m.typeMission),
      Pays: m.pays ?? (m.typeMission === "ETRANGERE" ? "" : "Maroc"),
      Objet: m.objet,
      Destination: m.destination,
      Ville: m.ville,
      Site: m.site ?? "",
      Période: m.periode,
      Agent: m.agent ?? "",
      Service: m.service ?? "",
      Statut: m.statut,
      "Date départ": m.dateDepart ?? "",
      "Date retour": m.dateRetour ?? "",
      "Motif refus": m.motifRefus ?? "",
    }));
    exportToExcel(rows, {
      sheetName: "Missions",
      fileName: stampFileName("missions"),
    });
    showToast(`${filtered.length} mission(s) exportée(s) en Excel.`);
  }

  const canExport =
    user?.role === "SECRETAIRE" || user?.role === "CHEF";
  const canDelete =
    !!user && hasPermission(user.role, "mission.delete");

  async function handleDelete(m: MissionRow) {
    if (!canDelete || !user) return;
    if (!isCustomMission(m)) {
      showError(
        "Les missions du catalogue de démonstration ne peuvent pas être supprimées.",
      );
      return;
    }
    if (
      !window.confirm(
        `Supprimer définitivement la mission ${m.id} ?\n« ${m.objet} »`,
      )
    ) {
      return;
    }
    const ok = await deleteMission(m.id);
    if (!ok) {
      showError("Impossible de supprimer cette mission.");
      return;
    }
    await logAction({
      type: "SUPPRESSION",
      userName: user.name,
      userRole: user.role,
      missionId: m.id,
      detail: m.objet,
    });
    showToast(`Mission ${m.id} supprimée.`);
    window.dispatchEvent(new Event(MISSIONS_UPDATED_EVENT));
    if (selected?.id === m.id) setSelected(null);
  }

  return (
    <>
      <div className="surface-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ms-border px-6 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              Suivi des demandes
            </h2>
            {canExport && (
              <button
                type="button"
                onClick={handleExportExcel}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 sm:self-start"
                title="Exporter en Excel (.xlsx)"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Excel
              </button>
            )}
          </div>
          <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-end">
            <div className="min-w-[200px] flex-1 lg:max-w-xs">
              <label className="mb-1 block text-xs font-medium text-ms-muted">
                {t("search", "Recherche")}
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ms-muted" />
                <input
                  type="search"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      applyFilter();
                    }
                  }}
                  placeholder="id:#MO-2025 agent:ahmed ville:rabat"
                  className="w-full rounded-lg border border-ms-border bg-white py-2 pl-9 pr-3 text-sm text-gray-700 outline-none focus:border-ms-blue-dark"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ms-muted">
                {t("from", "Du")}
              </label>
              <input
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(e) => {
                  const v = e.target.value;
                  setDateFrom(v);
                  if (v && dateTo && dateTo < v) {
                    setDateTo("");
                    showError(
                      "La date « Au » a été réinitialisée : elle doit être ≥ à « Du ».",
                    );
                  }
                }}
                className="rounded-lg border border-ms-border bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-ms-blue-dark"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ms-muted">
                {t("to", "Au")}
              </label>
              <input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v && dateFrom && v < dateFrom) {
                    showError(
                      "La date « Au » doit être postérieure ou égale à « Du ».",
                    );
                    return;
                  }
                  setDateTo(v);
                }}
                className="rounded-lg border border-ms-border bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-ms-blue-dark"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ms-muted">
                {t("type", "Type")}
              </label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="cursor-pointer rounded-lg border border-ms-border bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-ms-blue-dark"
              >
                <option value={ALL_TYPES}>{t("allTypes", ALL_TYPES)}</option>
                <option value="NATIONALE">Maroc</option>
                <option value="ETRANGERE">Étranger</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ms-muted">
                {t("status", "Statut")}
              </label>
              <select
                value={statutFilter}
                onChange={(e) => setStatutFilter(e.target.value)}
                className="cursor-pointer rounded-lg border border-ms-border bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-ms-blue-dark"
              >
                <option value={ALL}>{t("allStatuses", ALL)}</option>
                <option value="Approuvé">Approuvé</option>
                <option value="En attente">En attente</option>
                <option value="Refusé">Refusé</option>
              </select>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                applyFilter();
              }}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-ms-border px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 active:bg-gray-100"
            >
              <Filter className="h-4 w-4" />
              {t("filter", "Filtrer")}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ms-border bg-gray-50 text-xs font-semibold uppercase tracking-wide text-ms-muted">
                <th className="px-6 py-3">ID Mission</th>
                <th className="px-6 py-3">Agent</th>
                <th className="px-6 py-3">Objet / Destination</th>
                <th className="px-6 py-3">Période</th>
                <th className="px-6 py-3">Ville</th>
                <th className="px-6 py-3">Statut</th>
                <th className="px-6 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-12 text-center text-ms-muted"
                  >
                    Aucune mission trouvée.
                  </td>
                </tr>
              ) : (
                paginated.map((m) => {
                  return (
                  <tr
                    key={m.id}
                    className="border-b border-ms-border last:border-0 hover:bg-gray-50/50"
                  >
                    <td className="px-6 py-4 font-medium text-ms-blue-dark">
                      {m.id}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <PersonAvatar
                          name={m.agent ?? "—"}
                          photoUrl={photoFor(m.agent)}
                          size={32}
                        />
                        <span className="text-gray-700">
                          {m.agent ?? "—"}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{m.objet}</p>
                      <p className="text-xs text-ms-muted">{m.destination}</p>
                      <p className="mt-1 text-xs">
                        <span
                          className={`rounded-full px-2 py-0.5 font-medium ${
                            m.typeMission === "ETRANGERE"
                              ? "bg-amber-50 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {typeMissionLabel(m.typeMission)}
                          {m.typeMission === "ETRANGERE" && m.pays
                            ? ` · ${m.pays}`
                            : ""}
                        </span>
                      </p>
                    </td>
                    <td className="px-6 py-4 text-gray-600">{m.periode}</td>
                    <td className="px-6 py-4 text-gray-600">{m.ville}</td>
                    <td className="px-6 py-4">
                      <StatusBadge statut={m.statut} />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1">
                        <ActionButton
                          mission={m}
                          canPrint={canPrint}
                          onAction={handleAction}
                        />
                        {canDelete && isCustomMission(m) && (
                          <button
                            type="button"
                            title="Supprimer"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              void handleDelete(m);
                            }}
                            className="cursor-pointer rounded-lg border border-transparent p-2.5 text-ms-muted transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 active:scale-95"
                          >
                            <Trash2 className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-ms-border px-6 py-4">
          <p className="text-sm text-ms-muted">
            {filtered.length > 0
              ? `Affichage de ${start}-${end} sur ${filtered.length} mission${filtered.length > 1 ? "s" : ""} (${TOTAL_MISSIONS} au total)`
              : "Aucun résultat"}
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                showToast(`Page ${Math.max(1, currentPage - 1)}`);
              }}
              className="cursor-pointer rounded p-1.5 text-ms-muted hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPage(n)}
                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded text-sm font-medium ${
                  n === currentPage
                    ? "bg-ms-blue-dark text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => {
                setPage((p) => Math.min(totalPages, p + 1));
                showToast(`Page ${Math.min(totalPages, currentPage + 1)}`);
              }}
              className="cursor-pointer rounded p-1.5 text-ms-muted hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <MissionDetailModal
        mission={selected}
        onClose={() => setSelected(null)}
        canPrint={canPrint}
      />
    </>
  );
}

function ActionButton({
  mission,
  canPrint,
  onAction,
}: {
  mission: MissionRow;
  canPrint: boolean;
  onAction: (m: MissionRow) => void;
}) {
  const labels: Record<StatutMission, string> = {
    Approuvé: canPrint ? "Imprimer" : "Voir détail",
    "En attente": "Voir le détail",
    Refusé: "Voir le motif",
  };

  const icons: Record<StatutMission, React.ReactNode> = {
    Approuvé: canPrint ? (
      <Printer className="h-5 w-5" />
    ) : (
      <Eye className="h-5 w-5" />
    ),
    "En attente": <Eye className="h-5 w-5" />,
    Refusé: <Info className="h-5 w-5" />,
  };

  return (
    <button
      type="button"
      title={labels[mission.statut]}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onAction(mission);
      }}
      className="cursor-pointer rounded-lg border border-transparent p-2.5 text-ms-muted transition hover:border-ms-border hover:bg-gray-100 hover:text-ms-blue-dark active:scale-95"
    >
      {icons[mission.statut]}
    </button>
  );
}
