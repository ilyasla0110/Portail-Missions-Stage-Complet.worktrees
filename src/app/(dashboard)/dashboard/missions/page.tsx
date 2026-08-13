"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MissionsTable } from "@/components/missions/MissionsTable";
import {
  getAllMissions,
  MISSIONS_UPDATED_EVENT,
} from "@/lib/missions-store";
import { filterMissionsForUser, hasPermission } from "@/lib/auth";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";
import type { MissionRow } from "@/lib/mock-data";

function MissionsPageInner() {
  const { user } = useAuth();
  const { t } = useLocale();
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("q") ?? "";
  const [missions, setMissions] = useState<MissionRow[]>([]);
  const canPrint = user ? hasPermission(user.role, "mission.print") : false;

  const refresh = useCallback(() => {
    if (!user) return;
    void (async () => {
      setMissions(filterMissionsForUser(await getAllMissions(), user));
    })();
  }, [user]);

  useEffect(() => {
    refresh();
    const h = () => refresh();
    window.addEventListener(MISSIONS_UPDATED_EVENT, h);
    return () => window.removeEventListener(MISSIONS_UPDATED_EVENT, h);
  }, [refresh]);

  const title =
    user?.role === "FONCTIONNAIRE"
      ? t("navMyMissions", "Mes missions")
      : t("navAllMissions", "Toutes les missions");

  return (
    <div className="page-wrap">
      <div className="page-hero">
      <h1 className="section-title">{title}</h1>
      <p className="section-subtitle">
        {user?.role === "CHEF"
          ? "Consultation et impression — les validations se font dans l’onglet Validations"
          : user?.role === "SECRETAIRE"
            ? "Vue globale — création, suivi et impression des ordres approuvés"
            : "Vos ordres de mission — impression si approuvé"}
      </p>
      </div>
      <div className="mt-8">
        <MissionsTable
          missions={missions}
          searchQuery={searchQuery}
          canPrint={canPrint}
        />
      </div>
    </div>
  );
}

export default function MissionsPage() {
  return (
    <Suspense
      fallback={
        <div className="px-8 py-6 text-sm text-ms-muted">Chargement…</div>
      }
    >
      <MissionsPageInner />
    </Suspense>
  );
}
