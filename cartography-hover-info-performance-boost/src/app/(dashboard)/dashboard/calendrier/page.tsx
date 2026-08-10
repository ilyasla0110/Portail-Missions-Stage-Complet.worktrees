"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getAllMissions } from "@/lib/missions-store";
import { useToast } from "@/contexts/ToastContext";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useLocale } from "@/contexts/LocaleContext";
import Link from "next/link";
import LoadingIndicator from "@/components/ui/LoadingIndicator";
import type { MissionRow } from "@/lib/mock-data";

const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const MONTHS = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];

function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatMonthLabel(date: Date) {
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

function getMonthDays(date: Date) {
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
  const days = [] as Array<Date | null>;
  const offset = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
  for (let i = 0; i < offset; i += 1) {
    days.push(null);
  }
  const totalDays = new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0,
  ).getDate();
  for (let day = 1; day <= totalDays; day += 1) {
    days.push(new Date(date.getFullYear(), date.getMonth(), day));
  }
  return days;
}

export default function CalendrierPage() {
  return (
    <Suspense
      fallback={<div className="px-8 py-6 text-sm text-ms-muted">Chargement…</div>}
    >
      <CalendrierInner />
    </Suspense>
  );
}

function CalendrierInner() {
  const [missions, setMissions] = useState<MissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [googleConnected, setGoogleConnected] = useState<boolean | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(new Date());
  const searchParams = useSearchParams();
  const { showToast, showError } = useToast();
  const { t } = useLocale();

  useEffect(() => {
    setLoading(true);
    void getAllMissions({ backgroundRefresh: true })
      .then((m) => setMissions(m))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const connected = searchParams.get("google_connected");
    const error = searchParams.get("google_error");
    if (connected === "1") {
      showToast("Google Agenda connecté avec succès.");
      setGoogleConnected(true);
    } else if (error === "1") {
      showError("Échec de la connexion Google Agenda. Réessayez.");
    }
  }, [searchParams, showToast, showError]);

  useEffect(() => {
    void (async () => {
      try {
        const response = await fetch("/api/integrations/google/status");
        const data = (await response.json()) as { connected?: boolean };
        setGoogleConnected(Boolean(data.connected));
      } catch {
        setGoogleConnected(false);
      }
    })();
  }, []);

  const today = useMemo(() => new Date(), []);
  const days = useMemo(() => getMonthDays(selectedMonth), [selectedMonth]);
  const years = useMemo(() => {
    const y = new Date().getFullYear();
    return Array.from({ length: 11 }, (_, i) => y - 5 + i);
  }, []);

  const missionByDate = useMemo(() => {
    const map = new Map<string, MissionRow[]>();
    missions.forEach((m) => {
      if (!m.dateDepart) return;
      const list = map.get(m.dateDepart) ?? [];
      list.push(m);
      map.set(m.dateDepart, list);
    });
    return map;
  }, [missions]);

  const selectedEvents = useMemo(() => {
    const dateKey = toLocalIsoDate(selectedDay);
    return (missionByDate.get(dateKey) ?? []).slice(0, 8);
  }, [missionByDate, selectedDay]);

  const upcomingTasks = useMemo(
    () =>
      missions
        .filter((mission): mission is MissionRow & { dateDepart: string } => Boolean(mission.dateDepart))
        .sort(
          (a, b) =>
            new Date(a.dateDepart).getTime() - new Date(b.dateDepart).getTime(),
        )
        .slice(0, 8),
    [missions],
  );

  function downloadICS() {
    const cal = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Ministère de la Santé//Portail Missions//FR",
    ];
    missions.forEach((m, index) => {
      cal.push("BEGIN:VEVENT");
      cal.push(`UID:mission-${index}@sante.gov.ma`);
      if (m.dateDepart)
        cal.push(`DTSTART;VALUE=DATE:${m.dateDepart.replace(/-/g, "")}`);
      if (m.dateRetour)
        cal.push(`DTEND;VALUE=DATE:${m.dateRetour.replace(/-/g, "")}`);
      cal.push(`SUMMARY:${m.objet}`);
      cal.push(`DESCRIPTION:Statut: ${m.statut}`);
      if (m.ville) cal.push(`LOCATION:${m.ville}`);
      cal.push("END:VEVENT");
    });
    cal.push("END:VCALENDAR");
    const blob = new Blob([cal.join("\r\n")], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "missions.ics";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="page-wrap">
      <div className="page-hero mb-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-ms-blue-dark">
              Calendrier
            </p>
            <h1 className="mt-3 text-3xl font-semibold text-slate-950">
              {t("calendarTitle", "Agenda des missions")}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
              Tâches clairement marquées par statut, avec une vue calendrier
              élargie pour une meilleure lecture.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={downloadICS}
              className="rounded-2xl bg-ms-blue-dark px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0a3a6a]"
            >
              Exporter ICS
            </button>
            {googleConnected ? (
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await fetch("/api/integrations/google/sync", {
                      method: "POST",
                    });
                    const data = (await res.json()) as { error?: string };
                    if (!res.ok) throw new Error(data.error || "Erreur");
                    showToast("Synchronisation Google terminée.");
                  } catch (error) {
                    showError(
                      error instanceof Error
                        ? error.message
                        : "Erreur de synchronisation.",
                    );
                  }
                }}
                className="rounded-2xl bg-ms-green px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2f7a4b]"
              >
                Synchroniser Google
              </button>
            ) : (
              <a
                href="/api/integrations/google/auth"
                className="rounded-2xl bg-ms-blue-dark px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0a3a6a]"
              >
                Connecter Google Agenda
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.68fr_0.32fr]">
        <section className="rounded-[24px] border border-ms-border bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4 pb-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                Vue
              </p>
              <h2 className="mt-1 text-xl font-semibold text-slate-950">
                Calendrier mensuel
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedMonth.getMonth()}
                onChange={(e) =>
                  setSelectedMonth(
                    (current) =>
                      new Date(
                        current.getFullYear(),
                        Number(e.target.value),
                        1,
                      ),
                  )
                }
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm"
              >
                {MONTHS.map((m, idx) => (
                  <option key={m} value={idx}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={selectedMonth.getFullYear()}
                onChange={(e) =>
                  setSelectedMonth(
                    (current) =>
                      new Date(
                        Number(e.target.value),
                        current.getMonth(),
                        1,
                      ),
                  )
                }
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={toLocalIsoDate(selectedDay)}
                onChange={(e) => {
                  const value = e.target.value;
                  if (!value) return;
                  const d = new Date(`${value}T00:00:00`);
                  setSelectedDay(d);
                  setSelectedMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setSelectedDay(now);
                  setSelectedMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold"
              >
                {t("today", "Aujourd'hui")}
              </button>
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
              <button
                type="button"
                onClick={() =>
                  setSelectedMonth(
                    (current) =>
                      new Date(current.getFullYear(), current.getMonth() - 1, 1),
                  )
                }
                className="rounded-full p-1 hover:bg-slate-100"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span>{formatMonthLabel(selectedMonth)}</span>
              <button
                type="button"
                onClick={() =>
                  setSelectedMonth(
                    (current) =>
                      new Date(current.getFullYear(), current.getMonth() + 1, 1),
                  )
                }
                className="rounded-full p-1 hover:bg-slate-100"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
            {WEEKDAYS.map((day) => (
              <div key={day}>{day}</div>
            ))}
          </div>

          {loading ? (
            <div className="mt-4 flex min-h-[260px] items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50">
              <LoadingIndicator size={64} />
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-7 gap-2 text-sm text-slate-700">
              {days.map((day, index) => {
                const key = day ? toLocalIsoDate(day) : "";
                const dayMissions = day ? missionByDate.get(key) ?? [] : [];
                const hasEvent = dayMissions.length > 0;
                const isToday = day ? day.toDateString() === today.toDateString() : false;
                const isSelected = day ? day.toDateString() === selectedDay.toDateString() : false;
                return (
                  <div
                    key={`${index}-${key || "empty"}`}
                    className={`min-h-[110px] rounded-2xl border p-2 ${
                      day
                        ? isSelected
                          ? "border-ms-blue-dark bg-blue-100"
                          : isToday
                          ? "border-ms-blue-dark bg-blue-50"
                          : "border-slate-200 bg-white"
                        : "border-transparent"
                    }`}
                    onClick={() => {
                      if (day) setSelectedDay(day);
                    }}
                  >
                    <div
                      className={`text-sm font-semibold ${
                        day ? "text-slate-900" : "text-transparent"
                      }`}
                    >
                      {day ? day.getDate() : ""}
                    </div>
                    {hasEvent ? (
                      <div className="mt-2 space-y-1">
                        {dayMissions.slice(0, 3).map((mission) => (
                          <div
                            key={mission.id}
                            className="truncate rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-800"
                            title={mission.objet}
                          >
                            {mission.objet}
                          </div>
                        ))}
                        {dayMissions.length > 3 ? (
                          <div className="text-[11px] font-semibold text-ms-blue-dark">
                            +{dayMissions.length - 3} autres
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-[24px] border border-ms-border bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4 pb-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                Tâches du jour
              </p>
              <h2 className="mt-1 text-xl font-semibold text-slate-950">
                Missions
              </h2>
            </div>
            <span className="rounded-full bg-[#eef6ff] px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-ms-blue-dark">
            {selectedEvents.length} tâches
            </span>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
              Chargement du calendrier…
            </div>
          ) : selectedEvents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
              Aucune mission enregistrée pour aujourd&apos;hui.
            </div>
          ) : (
            <div className="space-y-3">
              {selectedEvents.map((event) => (
                <div
                  key={event.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                >
                  <p className="text-sm font-semibold text-slate-950">{event.objet}</p>
                  <p className="mt-1 text-sm text-slate-700">
                    {event.destination} • {event.ville}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <StatusBadge statut={event.statut} />
                    <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
                      {event.service ?? "N/A"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-900">Prochaines missions</p>
            <div className="mt-4 space-y-3">
              {upcomingTasks.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Aucune mission planifiée pour le moment.
                </p>
              ) : (
                upcomingTasks.map((mission) => (
                  <div
                    key={mission.id}
                    className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 text-sm shadow-sm"
                  >
                    <div>
                      <p className="font-semibold text-slate-950">{mission.objet}</p>
                      <p className="text-slate-500">
                        {mission.dateDepart} • {mission.ville}
                      </p>
                    </div>
                    <StatusBadge statut={mission.statut} />
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>

      <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-ms-blue-dark">
        <span>←</span>
        <Link href="/dashboard" className="hover:underline">
          {t("returnDashboard", "Retour au tableau de bord")}
        </Link>
      </div>
    </div>
  );
}
