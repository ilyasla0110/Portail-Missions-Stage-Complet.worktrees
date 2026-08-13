"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Plus, Calendar, Banknote, ClipboardCheck, TrendingUp } from "lucide-react";
import { MissionsTable } from "@/components/missions/MissionsTable";
import {
  getAllMissions,
  MISSIONS_UPDATED_EVENT,
} from "@/lib/missions-store";
import { filterMissionsForUser, hasPermission } from "@/lib/auth";
import { useAuth } from "@/contexts/AuthContext";
import type { MissionRow } from "@/lib/mock-data";

/** Compute total mission days from a list of missions. */
function totalDays(missions: MissionRow[]): number {
  return missions.reduce((sum, m) => {
    if (!m.dateDepart) return sum;
    const start = new Date(m.dateDepart);
    const end = m.dateRetour ? new Date(m.dateRetour) : start;
    const diff = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1);
    return sum + diff;
  }, 0);
}

/** Estimate indemnity amount (flat 350 DH/day as placeholder rate). */
function estimateMontant(missions: MissionRow[]): string {
  const days = totalDays(missions);
  return (days * 350).toLocaleString("fr-MA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function DashboardContent() {
  const { user } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("q") ?? "";
  const [missions, setMissions] = useState<MissionRow[]>([]);

  const refresh = useCallback(() => {
    if (!user) return;
    void (async () => {
      const all = await getAllMissions();
      setMissions(filterMissionsForUser(all, user));
    })();
  }, [user]);

  useEffect(() => {
    refresh();
  }, [pathname, refresh]);

  useEffect(() => {
    const handler = () => refresh();
    window.addEventListener(MISSIONS_UPDATED_EVENT, handler);
    return () => window.removeEventListener(MISSIONS_UPDATED_EVENT, handler);
  }, [refresh]);

  // Next upcoming approved mission
  const nextMission = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return missions
      .filter((m) => m.dateDepart && m.dateDepart >= today && m.statut === "Approuvé")
      .sort((a, b) => (a.dateDepart ?? "").localeCompare(b.dateDepart ?? ""))[0] ?? null;
  }, [missions]);

  if (!user) return null;

  const isChef = user.role === "CHEF";
  const isFonc = user.role === "FONCTIONNAIRE";
  const pendingCount = missions.filter((m) => m.statut === "En attente").length;
  const approvedMissions = missions.filter((m) => m.statut === "Approuvé");

  // Computed real stats
  const joursMissions = totalDays(missions);
  const montantEstime = estimateMontant(approvedMissions);

  const titles: Record<string, { h1: string; sub: string }> = {
    FONCTIONNAIRE: {
      h1: "Tableau de bord des missions",
      sub: "Suivi de vos demandes et ordres de mission",
    },
    SECRETAIRE: {
      h1: "Tableau de bord — Vue globale",
      sub: "Statistiques et suivi de toutes les missions",
    },
    CHEF: {
      h1: "Tableau de bord — Chef de service",
      sub: "File de validation et statistiques",
    },
  };
  const t = titles[user.role];

  return (
    <div className="page-wrap">
      <div className="page-hero mb-6 flex items-start justify-between">
        <div>
          <h1 className="section-title">{t.h1}</h1>
          <p className="section-subtitle">{t.sub}</p>
        </div>
        {hasPermission(user.role, "mission.create.self") ||
        hasPermission(user.role, "mission.create.any") ? (
          <Link
            href="/dashboard/nouvelle-demande"
            className="flex items-center gap-2 rounded-lg bg-ms-blue px-5 py-2.5 text-sm font-semibold text-white hover:bg-ms-blue-dark"
          >
            <Plus className="h-4 w-4" />
            Nouvelle demande
          </Link>
        ) : isChef ? (
          <Link
            href="/dashboard/validations"
            className="flex items-center gap-2 rounded-lg bg-ms-blue px-5 py-2.5 text-sm font-semibold text-white hover:bg-ms-blue-dark"
          >
            <ClipboardCheck className="h-4 w-4" />
            {pendingCount} en attente
          </Link>
        ) : null}
      </div>

      <div className="mb-8 grid grid-cols-1 gap-5 md:grid-cols-3">
        {/* Card 1 — Days */}
        <div className="rounded-xl bg-[#1e3a6e] p-6 shadow-sm">
          <div className="mb-4 flex items-start justify-between">
            <div className="rounded-lg bg-white/15 p-2.5">
              <Calendar className="h-5 w-5 text-white" />
            </div>
            <span className="flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-xs font-medium text-white">
              <TrendingUp className="h-3 w-3" />
              {missions.length} mission{missions.length !== 1 ? "s" : ""}
            </span>
          </div>
          <p className="text-sm text-blue-200">
            {isFonc ? "Mes jours de mission" : "Total jours (global)"}
          </p>
          <p className="mt-1 text-3xl font-bold text-white">
            {joursMissions}
          </p>
        </div>

        {/* Card 2 — Budget */}
        <div className="rounded-xl bg-[#0b5c4e] p-6 shadow-sm">
          <div className="mb-4 flex items-start justify-between">
            <div className="rounded-lg bg-white/15 p-2.5">
              <Banknote className="h-5 w-5 text-white" />
            </div>
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs font-medium text-white">
              {approvedMissions.length} approuvée{approvedMissions.length !== 1 ? "s" : ""}
            </span>
          </div>
          <p className="text-sm text-green-200">
            {hasPermission(user.role, "stats.global")
              ? "Montant estimé (global)"
              : "Montant estimé"}
          </p>
          <p className="mt-1 text-3xl font-bold text-white">
            {montantEstime}{" "}
            <span className="text-lg font-semibold">DH</span>
          </p>
        </div>

        {/* Card 3 — Chef: pending | Others: next mission */}
        {isChef ? (
          <Link
            href="/dashboard/validations"
            className="rounded-xl bg-[#1a6b43] p-6 text-white shadow-sm hover:bg-[#1a7a4e] transition"
          >
            <p className="text-sm font-medium text-green-200">À valider</p>
            <p className="mt-2 text-4xl font-bold">{pendingCount}</p>
            <p className="mt-1 text-sm text-green-200">
              demande{pendingCount !== 1 ? "s" : ""} en attente
            </p>
          </Link>
        ) : (
          <div className="rounded-xl bg-[#1a3a72] p-6 text-white shadow-sm">
            <p className="mb-3 text-sm font-medium text-blue-200">
              Prochaine mission approuvée
            </p>
            {nextMission ? (
              <>
                <p className="text-sm font-semibold leading-snug">
                  {nextMission.objet}
                </p>
                <p className="mt-1 text-xs text-blue-300">
                  {nextMission.ville ?? nextMission.destination ?? "—"}
                </p>
                <p className="mt-2 text-xs text-blue-300">
                  {nextMission.dateDepart
                    ? new Date(nextMission.dateDepart).toLocaleDateString("fr-FR", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                      })
                    : "—"}
                </p>
              </>
            ) : (
              <p className="text-sm text-blue-300 italic">Aucune mission planifiée</p>
            )}
          </div>
        )}
      </div>

      <MissionsTable
        missions={missions}
        searchQuery={searchQuery}
        canPrint={hasPermission(user.role, "mission.print")}
      />

      <footer className="mt-10 pb-4 text-center text-xs text-ms-muted">
        © {new Date().getFullYear()} Ministère de la Santé et de la Protection Sociale — Profil :{" "}
        {user.roleLabel}
      </footer>
    </div>
  );
}
