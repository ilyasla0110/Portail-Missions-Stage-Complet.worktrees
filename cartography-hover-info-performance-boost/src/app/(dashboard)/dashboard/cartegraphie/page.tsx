"use client";

import { useEffect, useMemo, useState } from "react";
import { getAllMissions } from "@/lib/missions-store";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useLocale } from "@/contexts/LocaleContext";
import LoadingIndicator from "@/components/ui/LoadingIndicator";
import type { MissionRow } from "@/lib/mock-data";

const GoogleMap = dynamic(() => import("@/components/ui/GoogleMap"), { ssr: false });

type MissionWithCoords = MissionRow & { lat?: number; lng?: number };
type HistoryPoint = {
  id: string;
  objet: string;
  destination: string;
  ville: string;
  daysSpent: number;
  missionsCount: number;
  missionDates: string[];
  lat: number;
  lng: number;
};

type CityMissionDetail = {
  id: string;
  objet: string;
  dateLabel: string;
};

type CitySummary = {
  ville: string;
  missionsCount: number;
  daysSpent: number;
  missionDates: string[];
  missions: CityMissionDetail[];
};

const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  Casablanca: { lat: 33.589886, lng: -7.603869 },
  Rabat: { lat: 34.020882, lng: -6.841650 },
  Marrakech: { lat: 31.629472, lng: -7.981084 },
  Fès: { lat: 34.018124, lng: -5.007845 },
  Tanger: { lat: 35.759465, lng: -5.833954 },
  Ifrane: { lat: 33.531800, lng: -5.109000 },
  Agadir: { lat: 30.427755, lng: -9.598107 },
  Genève: { lat: 46.204391, lng: 6.143158 },
};

function formatDateLabel(date?: string) {
  if (!date) return "Dates inconnues";
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatShortDateLabel(date?: string) {
  if (!date) return "Date inconnue";
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
}

function missionDays(mission: MissionRow): number {
  if (!mission.dateDepart) return 1;
  const start = new Date(mission.dateDepart);
  const end = mission.dateRetour ? new Date(mission.dateRetour) : start;
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  return Math.max(1, days);
}

function missionDateLabel(mission: MissionRow): string {
  return formatShortDateLabel(mission.dateDepart);
}

function missionDateRangeLabel(mission: MissionRow): string {
  const start = formatShortDateLabel(mission.dateDepart);
  if (!mission.dateRetour) return start;
  const end = formatShortDateLabel(mission.dateRetour);
  return start === end ? start : `${start} - ${end}`;
}

export default function CartographiePage() {
  const [missions, setMissions] = useState<MissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedCities, setExpandedCities] = useState<Record<string, boolean>>({});
  const { t } = useLocale();

  useEffect(() => {
    setLoading(true);
    void getAllMissions({ backgroundRefresh: true })
      .then((m) => setMissions(m))
      .finally(() => setLoading(false));
  }, []);

  const mappedMissions = useMemo(
    () =>
      missions.map((m) => {
        const location = m.ville ?? m.destination ?? "";
        const coords = CITY_COORDINATES[m.ville] ?? CITY_COORDINATES[location];
        return {
          ...m,
          lat: coords?.lat,
          lng: coords?.lng,
        };
      }),
    [missions],
  );

  const visitedCities = useMemo<CitySummary[]>(() => {
    const ordered = [...mappedMissions].sort((a, b) => {
      const left = a.dateDepart ? new Date(a.dateDepart).getTime() : Number.MAX_SAFE_INTEGER;
      const right = b.dateDepart ? new Date(b.dateDepart).getTime() : Number.MAX_SAFE_INTEGER;
      return left - right;
    });
    const totals = new Map<
      string,
      {
        missionsCount: number;
        daysSpent: number;
        missionDates: string[];
        missions: CityMissionDetail[];
      }
    >();
    ordered.forEach((m) => {
      const city = m.ville ?? m.destination ?? "Inconnue";
      const current = totals.get(city) ?? {
        missionsCount: 0,
        daysSpent: 0,
        missionDates: [],
        missions: [],
      };
      current.missionsCount += 1;
      current.daysSpent += missionDays(m);
      current.missionDates.push(missionDateLabel(m));
      current.missions.push({
        id: m.id,
        objet: m.objet ?? "Mission",
        dateLabel: missionDateRangeLabel(m),
      });
      totals.set(city, current);
    });
    return Array.from(totals.entries()).map(([ville, values]) => ({
      ville,
      missionsCount: values.missionsCount,
      daysSpent: values.daysSpent,
      missionDates: values.missionDates,
      missions: values.missions,
    }));
  }, [mappedMissions]);

  const historyPoints = useMemo(
    () =>
      visitedCities
        .map((city) => {
          const coords =
            CITY_COORDINATES[city.ville] ??
            CITY_COORDINATES[missions.find((m) => m.ville === city.ville)?.destination ?? ""];
          if (!coords) return null;
          return {
            id: `used-${city.ville}`,
            objet: `${city.ville} (${city.missionsCount})`,
            destination: "Location already in use",
            ville: city.ville,
            daysSpent: city.daysSpent,
            missionsCount: city.missionsCount,
            missionDates: city.missionDates,
            lat: coords.lat,
            lng: coords.lng,
          };
        })
        .filter((point): point is HistoryPoint => point !== null),
    [visitedCities, missions],
  );

  const nextMission = useMemo(() => {
    const upcoming = (mappedMissions.filter((m) => Boolean(m.dateDepart)) as Array<
      MissionWithCoords & { dateDepart: string }
    >).sort(
      (a, b) => new Date(a.dateDepart).getTime() - new Date(b.dateDepart).getTime(),
    );
    return upcoming.find((m) => new Date(m.dateDepart) >= new Date()) ?? upcoming[0];
  }, [mappedMissions]);

  const center = useMemo(() => {
    const first = mappedMissions.find((m) => typeof m.lat === "number" && typeof m.lng === "number");
    return first
      ? { lat: first.lat, lng: first.lng }
      : { lat: 31.7917, lng: -7.0926 };
  }, [mappedMissions]);

  function googleDirectionsTo(m?: MissionWithCoords | null) {
    if (!m) return "https://www.google.com/maps";
    const dest = encodeURIComponent(`${m.destination ?? ""} ${m.ville ?? ""}`);
    return `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
  }

  function toggleCityDetails(city: string) {
    setExpandedCities((current) => ({
      ...current,
      [city]: !current[city],
    }));
  }

  return (
    <div className="px-8 py-6">
      <div className="mb-6 rounded-[32px] border border-ms-border bg-white p-6 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-ms-blue-dark">Carte</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">
              {t("mapTitle", "Vue cartographique")}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Les lieux déjà utilisés sont indiqués en points rouges. Survolez un point pour voir le total des jours passés dans la ville.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-3xl border border-ms-border bg-slate-50 p-4 text-center">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Villes visitées</p>
              <p className="mt-3 text-2xl font-semibold text-slate-950">{visitedCities.length}</p>
            </div>
            <div className="rounded-3xl border border-ms-border bg-slate-50 p-4 text-center">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Missions totales</p>
              <p className="mt-3 text-2xl font-semibold text-slate-950">{mappedMissions.length}</p>
            </div>
            <div className="rounded-3xl border border-ms-border bg-slate-50 p-4 text-center">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Dernier point utilisé</p>
              <p className="mt-3 text-2xl font-semibold text-slate-950">
                {historyPoints[0]?.ville ?? "Aucun"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <section className="rounded-[32px] border border-ms-border bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center justify-between px-4 py-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Carte</h2>
              <p className="mt-1 text-sm text-slate-500">Historique des emplacements déjà utilisés (points rouges).</p>
            </div>
            <span className="rounded-full bg-ms-accent-soft px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-ms-sidebar">
              {historyPoints.length} lieux
            </span>
          </div>
          <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-slate-100 p-2">
            {loading ? (
              <div className="flex min-h-[384px] items-center justify-center">
                <LoadingIndicator size={72} />
              </div>
            ) : (
              <GoogleMap missions={historyPoints} center={center} zoom={6} />
            )}
          </div>
        </section>

        <aside className="space-y-6">
          <section className="rounded-[32px] border border-ms-border bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">Lieux visités</p>
                <p className="mt-1 text-xl font-semibold text-slate-950">Points en rouge</p>
              </div>
            </div>
            <div className="space-y-3">
              {loading ? (
                <div className="flex min-h-[220px] items-center justify-center rounded-3xl border border-slate-200 bg-slate-50">
                  <LoadingIndicator size={60} />
                </div>
              ) : visitedCities.length === 0 ? (
                <p className="text-sm text-slate-500">{t("noData", "Aucun lieu n'a encore été enregistré.")}</p>
              ) : (
                visitedCities.map((city) => (
                  <div key={city.ville} className="rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-base font-semibold text-slate-950">{city.ville}</p>
                        <p className="text-sm text-slate-500">
                          {city.missionsCount} mission(s) • {city.daysSpent} jour(s)
                        </p>
                      </div>
                      <span className="rounded-full bg-[#ffe9e7] px-3 py-1 text-sm font-semibold text-[#b53a30]">
                        Visité
                      </span>
                    </div>
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => toggleCityDetails(city.ville)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                      >
                        {expandedCities[city.ville] ? "Voir moins" : "Voir plus"}
                      </button>
                    </div>
                    {expandedCities[city.ville] ? (
                      <div className="mt-3 space-y-2 rounded-2xl border border-slate-200 bg-white p-3">
                        {city.missions.map((mission, index) => (
                          <div key={`${city.ville}-${mission.id}-${index}`} className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                            <p className="text-sm font-semibold text-slate-900">
                              Mission {index + 1}: {mission.objet}
                            </p>
                            <p className="text-xs text-slate-600">Date: {mission.dateLabel}</p>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="rounded-[32px] border border-ms-border bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-950">Prochaine destination</h2>
            {nextMission ? (
              <div className="mt-4 space-y-4 rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <div>
                  <p className="text-sm text-slate-500">Objet</p>
                  <p className="mt-2 text-base font-semibold text-slate-950">{nextMission.objet}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Lieu</p>
                  <p className="mt-2 text-base font-medium text-slate-900">{nextMission.destination} • {nextMission.ville}</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <p className="text-sm text-slate-500">Départ</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">{formatDateLabel(nextMission.dateDepart)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Retour</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">{formatDateLabel(nextMission.dateRetour)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <a
                    href={googleDirectionsTo(nextMission)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded-3xl bg-ms-blue-dark px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#0a3766]"
                  >
                    Itinéraire
                  </a>
                  <Link
                    href="/dashboard/missions"
                    className="inline-flex items-center justify-center rounded-3xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                  >
                    Voir la mission
                  </Link>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">Aucune mission programmée pour l&apos;instant.</p>
            )}
          </section>
        </aside>
      </div>

      <Link href="/dashboard" className="mt-6 inline-flex items-center text-sm font-semibold text-ms-blue-dark hover:text-ms-blue">
        ← {t("returnDashboard", "Retour au tableau de bord")}
      </Link>
    </div>
  );
}
