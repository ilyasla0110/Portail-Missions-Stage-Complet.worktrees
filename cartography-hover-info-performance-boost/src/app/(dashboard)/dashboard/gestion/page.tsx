"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Check, X } from "lucide-react";
import {
  getVilles,
  addVille,
  removeVille,
  getCustomVilles,
  getGrades,
  updateGrade,
  type GradeOption,
  getAgents,
  addAgent,
  removeAgent,
} from "@/lib/referentiels-store";
import type { AgentFonc } from "@/lib/mock-data";
import { useToast } from "@/contexts/ToastContext";
import { PersonAvatar } from "@/components/ui/PersonAvatar";
import { readImageAsDataUrl } from "@/lib/avatar";

type Tab = "villes" | "grades" | "agents";

export default function GestionPage() {
  const [tab, setTab] = useState<Tab>("villes");
  const [villes, setVilles] = useState<string[]>([]);
  const [customVilles, setCustomVilles] = useState<string[]>([]);
  const [grades, setGrades] = useState<GradeOption[]>([]);
  const [newVille, setNewVille] = useState("");
  const [agents, setAgents] = useState<AgentFonc[]>([]);
  const [nom, setNom] = useState("");
  const [ppr, setPpr] = useState("");
  const [grade, setGrade] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | undefined>();
  const { showToast, showError } = useToast();

  // Inline confirm state (replaces browser confirm())
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [confirmDeleteAgent, setConfirmDeleteAgent] = useState<string | null>(null);

  // Grade inline editing
  const [editingGradeId, setEditingGradeId] = useState<number | null>(null);
  const [editingGradePrix, setEditingGradePrix] = useState("");

  async function refreshAll() {
    const [v, cv, a, g] = await Promise.all([
      getVilles(),
      getCustomVilles(),
      getAgents(),
      getGrades(),
    ]);
    setVilles(v);
    setCustomVilles(cv);
    setAgents(a);
    setGrades(g);
    setGrade((prev) => prev || g[0]?.libelle || "");
  }

  useEffect(() => {
    void refreshAll();
  }, []);

  async function handleAddVille(e: React.FormEvent) {
    e.preventDefault();
    const label = newVille.trim();
    if (!label) {
      showError("Veuillez saisir le nom de la ville.");
      return;
    }
    if (label.length < 2) {
      showError("Le nom de ville est trop court.");
      return;
    }
    if (await addVille(newVille)) {
      await refreshAll();
      setNewVille("");
      showToast(`Ville « ${label} » ajoutée.`);
    } else {
      showError("Ville invalide ou déjà existante.");
    }
  }

  async function handleRemove(ville: string) {
    if (!customVilles.includes(ville)) {
      showError("Seules les villes que vous avez ajoutées peuvent être supprimées.");
      return;
    }
    if (confirmDelete !== ville) {
      setConfirmDelete(ville);
      return;
    }
    setConfirmDelete(null);
    if (await removeVille(ville)) {
      await refreshAll();
      showToast(`Ville « ${ville} » retirée.`);
    }
  }

  async function handlePhotoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file);
      setPhotoUrl(dataUrl);
    } catch (err) {
      showError(err instanceof Error ? err.message : "Image invalide.");
    }
  }

  async function handleAddAgent(e: React.FormEvent) {
    e.preventDefault();
    const result = await addAgent({ nom, ppr, grade, photoUrl });
    if (!result.ok) {
      showError(result.error);
      return;
    }
    await refreshAll();
    setNom("");
    setPpr("");
    setPhotoUrl(undefined);
    showToast(
      result.loginHint
        ? `Agent ajouté. ${result.loginHint}`
        : `Agent « ${result.agent.nom} » ajouté.`,
    );
  }

  async function handleRemoveAgent(a: AgentFonc) {
    if (confirmDeleteAgent !== a.id) {
      setConfirmDeleteAgent(a.id);
      return;
    }
    setConfirmDeleteAgent(null);
    if (await removeAgent(a.id)) {
      await refreshAll();
      showToast(`Agent « ${a.nom} » retiré.`);
    } else {
      showError("Impossible de supprimer cet agent.");
    }
  }

  async function handleSaveGradePrix(g: GradeOption) {
    const prix = editingGradePrix.trim();
    if (!prix) return showError("Veuillez saisir un montant.");
    const result = await updateGrade(g.id, prix);
    if (!result.ok) {
      showError(result.error);
      return;
    }
    await refreshAll();
    setEditingGradeId(null);
    showToast(`Indemnité du grade « ${g.libelle} » mise à jour.`);
  }

  return (
    <div className="page-wrap">
      <div className="page-hero">
        <h1 className="section-title">Gestion</h1>
        <p className="section-subtitle">Référentiels villes, grades et agents</p>
      </div>

      <div className="mt-6 flex gap-2 border-b border-ms-border">
        {(
          [
            ["villes", "Villes"],
            ["grades", "Grades"],
            ["agents", "Agents"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`border-b-2 px-4 py-2 text-sm font-medium transition ${
              tab === id
                ? "border-ms-blue-dark text-ms-blue-dark"
                : "border-transparent text-ms-muted hover:text-gray-700"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="surface-card mt-6 p-6">
        {tab === "villes" && (
          <>
            <form
              onSubmit={(e) => void handleAddVille(e)}
              className="mb-6 flex flex-wrap gap-3"
            >
              <input
                type="text"
                value={newVille}
                onChange={(e) => setNewVille(e.target.value)}
                placeholder="Nom de la ville"
                className="min-w-[200px] flex-1 rounded-lg border border-ms-border px-4 py-2 text-sm outline-none focus:border-ms-blue-dark"
              />
              <button
                type="submit"
                className="flex items-center gap-2 rounded-lg bg-ms-blue-dark px-4 py-2 text-sm font-semibold text-white hover:bg-ms-blue-darker"
              >
                <Plus className="h-4 w-4" />
                Ajouter
              </button>
            </form>
            <ul className="divide-y divide-ms-border">
              {villes.map((v) => (
                <li
                  key={v}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <span className="font-medium text-gray-900">{v}</span>
                  {customVilles.includes(v) && (
                    confirmDelete === v ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-red-600 font-medium">Confirmer ?</span>
                        <button
                          type="button"
                          onClick={() => void handleRemove(v)}
                          className="rounded p-1 text-red-600 hover:bg-red-50"
                          title="Confirmer la suppression"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(null)}
                          className="rounded p-1 text-gray-500 hover:bg-gray-100"
                          title="Annuler"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleRemove(v)}
                        title="Supprimer cette ville"
                        className="rounded p-1 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )
                  )}
                </li>
              ))}
            </ul>
          </>
        )}

        {tab === "grades" && (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-xs uppercase text-ms-muted">
                <th className="pb-3">Grade</th>
                <th className="pb-3">Indemnité journalière</th>
                <th className="pb-3 w-24">Actions</th>
              </tr>
            </thead>
            <tbody>
              {grades.map((g) => (
                <tr key={g.id} className="border-b border-ms-border">
                  <td className="py-3 font-medium">{g.libelle}</td>
                  <td className="py-3">
                    {editingGradeId === g.id ? (
                      <input
                        type="text"
                        value={editingGradePrix}
                        onChange={(e) => setEditingGradePrix(e.target.value)}
                        className="w-32 rounded border border-ms-border px-2 py-1 text-sm outline-none focus:border-ms-blue-dark"
                        autoFocus
                      />
                    ) : (
                      <span className="text-ms-muted">{g.prix}</span>
                    )}
                  </td>
                  <td className="py-3">
                    {editingGradeId === g.id ? (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => void handleSaveGradePrix(g)}
                          className="rounded p-1 text-green-600 hover:bg-green-50"
                          title="Enregistrer"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingGradeId(null)}
                          className="rounded p-1 text-gray-500 hover:bg-gray-100"
                          title="Annuler"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGradeId(g.id);
                          setEditingGradePrix(g.prix);
                        }}
                        className="text-xs font-medium text-ms-blue-dark hover:underline"
                      >
                        Modifier
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {grades.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-ms-muted">
                    Aucun grade en base.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}

        {tab === "agents" && (
          <>
            <form
              onSubmit={(e) => void handleAddAgent(e)}
              className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
            >
              <div className="flex items-end gap-3 sm:col-span-2 lg:col-span-1">
                <PersonAvatar
                  name={nom || "Nouveau"}
                  photoUrl={photoUrl}
                  size={48}
                />
                <div className="min-w-0 flex-1">
                  <label className="mb-1 block text-xs font-medium text-ms-muted">
                    Photo
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handlePhotoFile(e)}
                    className="w-full text-xs text-ms-muted file:mr-2 file:rounded file:border-0 file:bg-blue-50 file:px-2 file:py-1 file:text-xs file:font-medium file:text-ms-blue-dark"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ms-muted">
                  Nom complet
                </label>
                <input
                  type="text"
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  placeholder="Ex. Dr. Fatima Zahra"
                  className="w-full rounded-lg border border-ms-border px-4 py-2 text-sm outline-none focus:border-ms-blue-dark"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ms-muted">
                  PPR
                </label>
                <input
                  type="text"
                  value={ppr}
                  onChange={(e) => setPpr(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-lg border border-ms-border px-4 py-2 text-sm outline-none focus:border-ms-blue-dark"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ms-muted">
                  Grade
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full rounded-lg border border-ms-border px-4 py-2 text-sm outline-none focus:border-ms-blue-dark"
                >
                  {grades.map((g) => (
                    <option key={g.id} value={g.libelle}>
                      {g.libelle}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-ms-blue-dark px-4 py-2 text-sm font-semibold text-white hover:bg-ms-blue-darker"
                >
                  <Plus className="h-4 w-4" />
                  Ajouter
                </button>
              </div>
            </form>
            <ul className="divide-y divide-ms-border">
              {agents.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="flex items-center gap-3">
                    <PersonAvatar name={a.nom} photoUrl={a.photoUrl} size={36} />
                    <div>
                      <p className="font-medium text-gray-900">{a.nom}</p>
                      <p className="text-xs text-ms-muted">
                        {a.grade} · PPR {a.ppr}
                      </p>
                    </div>
                  </div>
                  {a.id.startsWith("custom-") && (
                    confirmDeleteAgent === a.id ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-red-600 font-medium">Confirmer ?</span>
                        <button
                          type="button"
                          onClick={() => void handleRemoveAgent(a)}
                          className="rounded p-1 text-red-600 hover:bg-red-50"
                          title="Confirmer"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAgent(null)}
                          className="rounded p-1 text-gray-500 hover:bg-gray-100"
                          title="Annuler"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleRemoveAgent(a)}
                        title="Supprimer"
                        className="rounded p-1 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
