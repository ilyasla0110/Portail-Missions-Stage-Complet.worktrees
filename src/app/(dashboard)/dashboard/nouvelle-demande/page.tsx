"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import {
  UserSearch,
  FileText,
  MapPin,
  Calendar,
  ChevronDown,
} from "lucide-react";
import { getVilles, getAgentLabels } from "@/lib/referentiels-store";
import { addMission, generateMissionId } from "@/lib/missions-store";
import { logAction } from "@/lib/audit-store";
import { useToast } from "@/contexts/ToastContext";
import { useAuth } from "@/contexts/AuthContext";
import {
  paysEtrangerMock,
  typeMissionLabel,
  type MissionRow,
  type TypeMission,
} from "@/lib/mock-data";
import {
  dateRangeError,
  objetMissionError,
  formatPeriodeFr,
  todayIso,
  isPastDate,
} from "@/lib/validation";
import { villeMarocError } from "@/lib/geo";

const steps = ["Identification", "Détails de Mission", "Confirmation"] as const;

export default function NouvelleDemandePage() {
  const router = useRouter();
  const { user } = useAuth();
  const isSecretaire = user?.role === "SECRETAIRE";
  const [step, setStep] = useState(1);
  const { showToast, showError } = useToast();
  const [agent, setAgent] = useState("");
  const [service, setService] = useState("Direction des Ressources Humaines");
  const [objet, setObjet] = useState("");
  const [typeMission, setTypeMission] = useState<TypeMission>("NATIONALE");
  const [pays, setPays] = useState("Maroc");
  const [ville, setVille] = useState("");
  const [villeLibre, setVilleLibre] = useState("");
  const [site, setSite] = useState("");
  const [dateDebut, setDateDebut] = useState("");
  const [dateFin, setDateFin] = useState("");
  const [dateError, setDateError] = useState<string | null>(null);
  const [villes, setVilles] = useState<string[]>([]);
  const [agentOptions, setAgentOptions] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const isEtrangere = typeMission === "ETRANGERE";
  const villeEffective = isEtrangere ? villeLibre.trim() : ville;

  useEffect(() => {
    void (async () => {
      setVilles(await getVilles());
      setAgentOptions(await getAgentLabels());
      if (user && !isSecretaire) {
        setAgent(user.agentName);
        setService("Direction des Ressources Humaines");
      }
    })();
  }, [user, isSecretaire]);

  function handleTypeChange(t: TypeMission) {
    setTypeMission(t);
    if (t === "NATIONALE") {
      setPays("Maroc");
      setVilleLibre("");
    } else {
      setPays("");
      setVille("");
    }
  }

  const minMissionDate = todayIso();

  function handleDateDebutChange(value: string) {
    if (value && isPastDate(value)) {
      setDateDebut("");
      setDateError("La date de début ne peut pas être dans le passé.");
      showError("La date de début ne peut pas être dans le passé.");
      return;
    }
    setDateDebut(value);
    if (value && dateFin && dateFin < value) {
      setDateFin("");
      setDateError(
        "La date de fin a été réinitialisée : elle doit être ≥ à la date de début.",
      );
      showError(
        "La date de fin doit être postérieure ou égale à la date de début.",
      );
      return;
    }
    if (value && dateFin) {
      setDateError(dateRangeError(value, dateFin));
    } else {
      setDateError(null);
    }
  }

  function handleDateFinChange(value: string) {
    if (value && isPastDate(value)) {
      setDateError("La date de fin ne peut pas être dans le passé.");
      showError("La date de fin ne peut pas être dans le passé.");
      return;
    }
    if (value && dateDebut && value < dateDebut) {
      setDateError(
        "La date de fin doit être postérieure ou égale à la date de début.",
      );
      showError(
        "La date de fin doit être postérieure ou égale à la date de début.",
      );
      return;
    }
    setDateFin(value);
    if (dateDebut && value) {
      setDateError(dateRangeError(dateDebut, value));
    } else {
      setDateError(null);
    }
  }

  function validateStep(s: number): boolean {
    if (s === 1) {
      if (isSecretaire && !agent) {
        showError("Veuillez sélectionner un agent.");
        return false;
      }
      if (!service.trim()) {
        showError("Veuillez indiquer la direction / le service.");
        return false;
      }
    }
    if (s === 2) {
      const objErr = objetMissionError(objet);
      if (objErr) {
        showError(objErr);
        return false;
      }
      if (isEtrangere && !pays) {
        showError("Veuillez sélectionner le pays de destination.");
        return false;
      }
      if (!villeEffective) {
        showError(
          isEtrangere
            ? "Veuillez indiquer la ville de destination à l'étranger."
            : "Veuillez choisir une ville du Maroc.",
        );
        return false;
      }
      if (!isEtrangere) {
        const vErr = villeMarocError(villeEffective);
        if (vErr) {
          showError(vErr);
          return false;
        }
      }
      if (!site.trim() || site.trim().length < 3) {
        showError("Veuillez saisir un lieu / site précis (min. 3 caractères).");
        return false;
      }
      const err = dateRangeError(dateDebut, dateFin);
      if (err) {
        setDateError(err);
        showError(err);
        return false;
      }
      setDateError(null);
    }
    return true;
  }

  function handleContinue() {
    if (!validateStep(step)) return;
    if (step < 3) setStep(step + 1);
  }

  async function handleSubmit() {
    // Empêche le double-clic (la ref est synchrone, contrairement au state)
    if (submittingRef.current) return;
    if (!validateStep(2)) {
      setStep(2);
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const id = generateMissionId();
      const mission: MissionRow = {
        id,
        objet,
        destination: service,
        periode: formatPeriodeFr(dateDebut, dateFin),
        ville: villeEffective,
        statut: "En attente",
        typeMission,
        pays: isEtrangere ? pays : "Maroc",
        site: site || villeEffective,
        agent: agent.includes(" — ") ? agent.split(" — ")[0] : agent,
        service,
        dateDepart: dateDebut,
        dateRetour: dateFin,
      };
      const result = await addMission(mission);
      if (!result.ok) {
        showError(result.error);
        setStep(2);
        submittingRef.current = false;
        setSubmitting(false);
        return;
      }
      const savedId = result.mission.id;
      if (user) {
        await logAction({
          type: "CREATION",
          userName: user.name,
          userRole: user.role,
          missionId: savedId,
          detail: `Demande ${typeMissionLabel(typeMission)} — ${mission.pays ?? ""}`,
        });
      }
      showToast(`Demande ${savedId} enregistrée — en attente de validation.`);
      // Garde submitting=true jusqu'à la redirection (pas de 2e envoi)
      window.setTimeout(() => {
        router.replace("/dashboard");
      }, 800);
    } catch {
      showError("Échec de l'enregistrement. Réessayez.");
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="px-8 py-6">
      <div className="mb-2">
        <h1 className="text-2xl font-bold text-gray-900">
          Nouvelle Demande de Mission
        </h1>
        <p className="mt-1 text-sm text-ms-muted">
          Veuillez remplir le formulaire ci-dessous pour initier un nouvel ordre
          de mission.
        </p>
      </div>

      <div className="my-10 flex items-center justify-center">
        {steps.map((label, i) => {
          const num = i + 1;
          const active = num === step;
          const done = num < step;
          return (
            <div key={label} className="flex items-center">
              <button
                type="button"
                onClick={() => num < step && setStep(num)}
                className="flex flex-col items-center"
                disabled={num > step}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold ${
                    active || done
                      ? "bg-ms-blue-dark text-white"
                      : "bg-gray-200 text-gray-500"
                  }`}
                >
                  {num}
                </div>
                <span
                  className={`mt-2 text-xs font-medium ${
                    active ? "text-ms-blue-dark" : "text-ms-muted"
                  }`}
                >
                  {label}
                </span>
              </button>
              {i < steps.length - 1 && (
                <div className="mx-4 mb-6 h-px w-24 border-t-2 border-dashed border-gray-300 sm:w-32 md:w-40" />
              )}
            </div>
          );
        })}
      </div>

      {step === 1 && (
        <section className="mx-auto max-w-4xl rounded-xl border border-ms-border bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-2">
            <UserSearch className="h-5 w-5 text-ms-blue-dark" />
            <h2 className="text-base font-semibold text-gray-900">
              Identification de l&apos;Agent
            </h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                {isSecretaire
                  ? "Sélectionner un Agent (Secrétaire)"
                  : "Agent demandeur (Fonctionnaire)"}
              </label>
              {isSecretaire ? (
                <select
                  value={agent}
                  onChange={(e) => setAgent(e.target.value)}
                  className="w-full rounded-lg border border-ms-border bg-white py-3 pl-4 pr-10 text-sm outline-none focus:border-ms-blue-dark focus:ring-1 focus:ring-ms-blue-dark"
                >
                  <option value="">Rechercher par nom ou PPR</option>
                  {agentOptions.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  readOnly
                  value={agent}
                  className="w-full rounded-lg border border-ms-border bg-gray-50 py-3 px-4 text-sm text-gray-700"
                />
              )}
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Direction / Service
              </label>
              <input
                type="text"
                value={service}
                onChange={(e) => setService(e.target.value)}
                className="w-full rounded-lg border border-ms-border py-3 px-4 text-sm outline-none focus:border-ms-blue-dark focus:ring-1 focus:ring-ms-blue-dark"
              />
            </div>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="mx-auto max-w-4xl rounded-xl border border-ms-border bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-2">
            <FileText className="h-5 w-5 text-ms-blue-dark" />
            <h2 className="text-base font-semibold text-gray-900">
              Détails de la Mission
            </h2>
          </div>
          <div className="space-y-6">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Type de mission
              </label>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleTypeChange("NATIONALE")}
                  className={`rounded-lg border px-4 py-2.5 text-sm font-medium transition ${
                    typeMission === "NATIONALE"
                      ? "border-ms-blue-dark bg-blue-50 text-ms-blue-dark"
                      : "border-ms-border text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  Maroc
                </button>
                <button
                  type="button"
                  onClick={() => handleTypeChange("ETRANGERE")}
                  className={`rounded-lg border px-4 py-2.5 text-sm font-medium transition ${
                    typeMission === "ETRANGERE"
                      ? "border-ms-blue-dark bg-blue-50 text-ms-blue-dark"
                      : "border-ms-border text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  Étranger
                </button>
              </div>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Objet de la Mission
              </label>
              <textarea
                rows={4}
                value={objet}
                onChange={(e) => setObjet(e.target.value)}
                placeholder="Décrivez l'objet et le but de la mission..."
                className="w-full resize-none rounded-lg border border-ms-border px-4 py-3 text-sm outline-none focus:border-ms-blue-dark focus:ring-1 focus:ring-ms-blue-dark"
              />
            </div>
            {isEtrangere && (
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Pays de destination
                </label>
                <select
                  value={pays}
                  onChange={(e) => setPays(e.target.value)}
                  className="w-full rounded-lg border border-ms-border bg-white px-4 py-3 text-sm outline-none focus:border-ms-blue-dark focus:ring-1 focus:ring-ms-blue-dark"
                >
                  <option value="">Sélectionner un pays</option>
                  {paysEtrangerMock.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {isEtrangere ? "Ville à l'étranger" : "Ville au Maroc"}
                </label>
                {isEtrangere ? (
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ms-muted" />
                    <input
                      type="text"
                      value={villeLibre}
                      onChange={(e) => setVilleLibre(e.target.value)}
                      placeholder="ex: Paris, Genève…"
                      className="w-full rounded-lg border border-ms-border py-3 pl-10 pr-4 text-sm outline-none focus:border-ms-blue-dark focus:ring-1 focus:ring-ms-blue-dark"
                    />
                  </div>
                ) : (
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ms-muted" />
                    <select
                      value={ville}
                      onChange={(e) => setVille(e.target.value)}
                      className="w-full rounded-lg border border-ms-border bg-white py-3 pl-10 pr-10 text-sm outline-none focus:border-ms-blue-dark focus:ring-1 focus:ring-ms-blue-dark"
                    >
                      <option value="">Choisir une ville du Maroc</option>
                      {villes.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ms-muted" />
                  </div>
                )}
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Lieu exact / Site
                </label>
                <input
                  type="text"
                  value={site}
                  onChange={(e) => setSite(e.target.value)}
                  placeholder={
                    isEtrangere
                      ? "ex: Siège OMS, avenue Appia"
                      : "ex: CHU Ibn Sina, Bloc B"
                  }
                  className="w-full rounded-lg border border-ms-border py-3 px-4 text-sm outline-none focus:border-ms-blue-dark focus:ring-1 focus:ring-ms-blue-dark"
                />
              </div>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Date de Début
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ms-muted" />
                  <input
                    type="date"
                    value={dateDebut}
                    min={minMissionDate}
                    max={dateFin || undefined}
                    onChange={(e) => handleDateDebutChange(e.target.value)}
                    className={`w-full rounded-lg border py-3 pl-10 pr-4 text-sm outline-none focus:ring-1 ${
                      dateError
                        ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                        : "border-ms-border focus:border-ms-blue-dark focus:ring-ms-blue-dark"
                    }`}
                  />
                </div>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Date de Fin
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ms-muted" />
                  <input
                    type="date"
                    value={dateFin}
                    min={
                      dateDebut && dateDebut > minMissionDate
                        ? dateDebut
                        : minMissionDate
                    }
                    onChange={(e) => handleDateFinChange(e.target.value)}
                    className={`w-full rounded-lg border py-3 pl-10 pr-4 text-sm outline-none focus:ring-1 ${
                      dateError
                        ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                        : "border-ms-border focus:border-ms-blue-dark focus:ring-ms-blue-dark"
                    }`}
                  />
                </div>
              </div>
            </div>
            {dateError && (
              <p className="text-sm text-red-600" role="alert">
                {dateError}
              </p>
            )}
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="mx-auto max-w-4xl rounded-xl border border-ms-border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-gray-900">
            Confirmation
          </h2>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <Item label="Agent" value={agent || "—"} />
            <Item label="Service" value={service} />
            <Item label="Type" value={typeMissionLabel(typeMission)} />
            <Item label="Pays" value={isEtrangere ? pays || "—" : "Maroc"} />
            <Item label="Objet" value={objet} />
            <Item label="Ville" value={villeEffective || "—"} />
            <Item label="Site" value={site || "—"} />
            <Item
              label="Dates"
              value={
                dateDebut && dateFin
                  ? formatPeriodeFr(dateDebut, dateFin)
                  : "—"
              }
            />
          </dl>
        </section>
      )}

      <div className="mx-auto mt-6 flex max-w-4xl justify-end gap-3">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            disabled={submitting}
            className="rounded-lg border border-ms-border px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Retour
          </button>
        ) : (
          <Link
            href="/dashboard"
            className="rounded-lg border border-ms-border px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Annuler
          </Link>
        )}
        {step < 3 ? (
          <button
            type="button"
            onClick={handleContinue}
            className="rounded-lg bg-ms-blue-dark px-6 py-2.5 text-sm font-semibold text-white hover:bg-ms-blue-darker"
          >
            Continuer
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting}
            className="rounded-lg bg-ms-blue-dark px-6 py-2.5 text-sm font-semibold text-white hover:bg-ms-blue-darker disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Envoi en cours…" : "Soumettre la demande"}
          </button>
        )}
      </div>
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-gray-50 p-3">
      <dt className="text-xs text-ms-muted">{label}</dt>
      <dd className="font-medium text-gray-900">{value}</dd>
    </div>
  );
}
