"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, Pencil, Save, X } from "lucide-react";
import { useToast } from "@/contexts/ToastContext";
import { useAuth } from "@/contexts/AuthContext";
import { PersonAvatar } from "@/components/ui/PersonAvatar";
import { readImageAsDataUrl } from "@/lib/avatar";
import { updateProfilePhoto } from "@/lib/auth";
import { useLocale } from "@/contexts/LocaleContext";

const PREFS_KEY = "ms_user_prefs";

type Prefs = { emailNotif: boolean; lang: "fr" | "ar" | "en" };

type EmployeeForm = {
  ppr: string;
  grade: string;
  prenom: string;
  nom: string;
  mail: string;
  tel: string;
  dateNaiss: string;
  adresse: string;
};

function loadPrefs(): Prefs {
  if (typeof window === "undefined") {
    return { emailNotif: true, lang: "fr" };
  }
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { emailNotif: true, lang: "fr" };
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return {
      emailNotif: parsed.emailNotif ?? true,
      lang:
        parsed.lang === "ar" || parsed.lang === "en" ? parsed.lang : "fr",
    };
  } catch {
    return { emailNotif: true, lang: "fr" };
  }
}

function createEmployeeForm(user: {
  ppr?: string;
  grade?: string;
  prenom?: string;
  nom?: string;
  mail?: string;
  tel?: string;
  dateNaiss?: string;
  adresse?: string;
} | null): EmployeeForm {
  return {
    ppr: user?.ppr ?? "",
    grade: user?.grade ?? "",
    prenom: user?.prenom ?? "",
    nom: user?.nom ?? "",
    mail: user?.mail ?? "",
    tel: user?.tel ?? "",
    dateNaiss: user?.dateNaiss ?? "",
    adresse: user?.adresse ?? "",
  };
}

export default function ParametresPage() {
  const [emailNotif, setEmailNotif] = useState(true);
  const [lang, setLang] = useState<"fr" | "ar" | "en">("fr");
  const { showToast, showError } = useToast();
  const { user, refresh, setUser } = useAuth();
  const { setLocale } = useLocale();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(false);
  const [savingEmployee, setSavingEmployee] = useState(false);
  const [employeeForm, setEmployeeForm] = useState<EmployeeForm>(
    createEmployeeForm(null),
  );

  useEffect(() => {
    const p = loadPrefs();
    setEmailNotif(p.emailNotif);
    setLang(p.lang);
    setLocale(p.lang);
  }, [setLocale]);

  useEffect(() => {
    if (user?.name) setDisplayName(user.name);
  }, [user?.name]);

  useEffect(() => {
    if (!editingEmployee) {
      setEmployeeForm(createEmployeeForm(user));
    }
  }, [editingEmployee, user]);

  const photo = preview ?? user?.photoUrl;

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    try {
      const dataUrl = await readImageAsDataUrl(file);
      const result = await updateProfilePhoto(dataUrl);
      if (!result.ok) {
        showError(result.error);
        return;
      }
      setPreview(dataUrl);
      setUser(result.user);
      refresh();
      showToast("Photo de profil mise à jour.");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Échec du chargement.");
    }
  }

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    const name = displayName.trim();
    if (!name) return showError("Nom invalide.");
    setSavingName(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: name }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showError(data.error ?? "Échec de la mise à jour.");
        return;
      }
      showToast("Nom affiché mis à jour.");
      refresh();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur réseau.");
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      return showError("Veuillez remplir tous les champs.");
    }
    if (newPassword !== confirmPassword) {
      return showError("Les mots de passe ne correspondent pas.");
    }
    if (newPassword.length < 6) {
      return showError(
        "Le nouveau mot de passe doit contenir au moins 6 caractères.",
      );
    }
    setSavingPwd(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current: currentPassword, password: newPassword }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showError(data.error ?? "Échec du changement de mot de passe.");
        return;
      }
      showToast("Mot de passe mis à jour.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur réseau.");
    } finally {
      setSavingPwd(false);
    }
  }

  async function handleSaveEmployee() {
    setSavingEmployee(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employee: employeeForm }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showError(data.error ?? "Échec de l'enregistrement.");
        return;
      }
      await refresh();
      setEditingEmployee(false);
      showToast("Données de l'employé enregistrées.");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur réseau.");
    } finally {
      setSavingEmployee(false);
    }
  }

  function handleCancelEmployeeEdit() {
    setEmployeeForm(createEmployeeForm(user));
    setEditingEmployee(false);
  }

  function handleSavePrefs() {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ emailNotif, lang }));
    setLocale(lang);
    showToast("Préférences enregistrées.");
  }

  return (
    <div className="px-8 py-6">
      <h1 className="text-2xl font-bold text-gray-900">Paramètres</h1>
      <p className="mt-1 text-sm text-ms-muted">Profil et préférences du compte</p>

      <div className="mt-8 grid max-w-5xl gap-6 lg:grid-cols-2">
        <div className="space-y-6 rounded-xl border border-ms-border bg-white p-6 shadow-sm">
          {user && (
            <div className="flex items-center gap-4 border-b border-ms-border pb-6">
              <div className="relative">
                <PersonAvatar name={user.name} photoUrl={photo} size={72} />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="absolute -bottom-1 -right-1 rounded-full bg-ms-blue-dark p-1.5 text-white shadow hover:bg-ms-blue-darker"
                  title="Changer la photo"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoChange}
                />
              </div>
              <div>
                <p className="text-base font-semibold text-gray-900">{user.name}</p>
                <p className="text-sm text-ms-muted">{user.roleLabel}</p>
                <p className="mt-1 text-xs text-ms-muted">{user.username}</p>
              </div>
            </div>
          )}

          <form onSubmit={(e) => void handleSaveName(e)}>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Nom affiché
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-ms-border px-3 py-2 text-sm outline-none focus:border-ms-blue-dark focus:ring-1 focus:ring-ms-blue-dark"
            />
            <div className="mt-2">
              <button
                type="submit"
                disabled={savingName}
                className="rounded-lg bg-ms-blue-dark px-4 py-2 text-sm font-semibold text-white hover:bg-ms-blue-darker disabled:opacity-60"
              >
                {savingName ? "Enregistrement…" : "Enregistrer le nom"}
              </button>
            </div>
          </form>

          <form onSubmit={(e) => void handleChangePassword(e)}>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Changer le mot de passe
            </label>
            <div className="grid grid-cols-1 gap-2">
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Mot de passe actuel"
                autoComplete="current-password"
                className="w-full rounded-lg border border-ms-border px-3 py-2 text-sm outline-none focus:border-ms-blue-dark focus:ring-1 focus:ring-ms-blue-dark"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nouveau mot de passe (min. 6 caractères)"
                autoComplete="new-password"
                className="w-full rounded-lg border border-ms-border px-3 py-2 text-sm outline-none focus:border-ms-blue-dark focus:ring-1 focus:ring-ms-blue-dark"
              />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirmer le nouveau mot de passe"
                autoComplete="new-password"
                className="w-full rounded-lg border border-ms-border px-3 py-2 text-sm outline-none focus:border-ms-blue-dark focus:ring-1 focus:ring-ms-blue-dark"
              />
            </div>
            <div className="mt-3">
              <button
                type="submit"
                disabled={savingPwd}
                className="rounded-lg bg-ms-blue-dark px-4 py-2 text-sm font-semibold text-white hover:bg-ms-blue-darker disabled:opacity-60"
              >
                {savingPwd ? "Mise à jour…" : "Changer le mot de passe"}
              </button>
            </div>
          </form>
        </div>

        <div className="space-y-6 rounded-xl border border-ms-border bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-gray-900">
              Données de l&apos;employé
            </h2>
            <div className="flex flex-wrap gap-2">
              {editingEmployee ? (
                <>
                  <button
                    type="button"
                    onClick={() => void handleSaveEmployee()}
                    disabled={savingEmployee}
                    className="inline-flex items-center gap-2 rounded-lg bg-ms-blue-dark px-4 py-2 text-sm font-semibold text-white hover:bg-ms-blue-darker disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {savingEmployee ? "Enregistrement…" : "Enregistrer"}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEmployeeEdit}
                    disabled={savingEmployee}
                    className="inline-flex items-center gap-2 rounded-lg border border-ms-border bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    <X className="h-4 w-4" />
                    Annuler
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingEmployee(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-ms-border bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-4 w-4" />
                  Modifier
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <FieldCard
              label="PPR / ID"
              value={editingEmployee ? employeeForm.ppr : user?.ppr ?? "—"}
              editable={editingEmployee}
              onChange={(value) =>
                setEmployeeForm((current) => ({ ...current, ppr: value }))
              }
            />
            <FieldCard
              label="Grade"
              value={editingEmployee ? employeeForm.grade : user?.grade ?? user?.roleLabel ?? "—"}
              editable={editingEmployee}
              onChange={(value) =>
                setEmployeeForm((current) => ({ ...current, grade: value }))
              }
            />
            <FieldCard
              label="Prénom"
              value={editingEmployee ? employeeForm.prenom : user?.prenom ?? "—"}
              editable={editingEmployee}
              onChange={(value) =>
                setEmployeeForm((current) => ({ ...current, prenom: value }))
              }
            />
            <FieldCard
              label="Nom"
              value={editingEmployee ? employeeForm.nom : user?.nom ?? "—"}
              editable={editingEmployee}
              onChange={(value) =>
                setEmployeeForm((current) => ({ ...current, nom: value }))
              }
            />
            <FieldCard
              label="Email"
              value={editingEmployee ? employeeForm.mail : user?.mail ?? "—"}
              editable={editingEmployee}
              type="email"
              onChange={(value) =>
                setEmployeeForm((current) => ({ ...current, mail: value }))
              }
            />
            <FieldCard
              label="Téléphone"
              value={editingEmployee ? employeeForm.tel : user?.tel ?? "—"}
              editable={editingEmployee}
              onChange={(value) =>
                setEmployeeForm((current) => ({ ...current, tel: value }))
              }
            />
            <FieldCard
              label="Date de naissance"
              value={editingEmployee ? employeeForm.dateNaiss : user?.dateNaiss ?? "—"}
              editable={editingEmployee}
              type="date"
              onChange={(value) =>
                setEmployeeForm((current) => ({ ...current, dateNaiss: value }))
              }
            />
            <FieldCard
              label="Adresse"
              value={editingEmployee ? employeeForm.adresse : user?.adresse ?? "—"}
              editable={editingEmployee}
              onChange={(value) =>
                setEmployeeForm((current) => ({ ...current, adresse: value }))
              }
            />
          </div>

          <hr className="border-ms-border" />

          <label className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">
              Notifications par e-mail
            </span>
            <input
              type="checkbox"
              checked={emailNotif}
              onChange={(e) => setEmailNotif(e.target.checked)}
              className="h-4 w-4"
            />
          </label>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Langue
            </label>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as "fr" | "ar" | "en")}
              className="w-full rounded-lg border border-ms-border px-3 py-2 text-sm outline-none focus:border-ms-blue-dark"
            >
              <option value="fr">Français (par défaut)</option>
              <option value="ar">العربية</option>
              <option value="en">English</option>
            </select>
          </div>
          <button
            type="button"
            onClick={handleSavePrefs}
            className="rounded-lg bg-ms-blue-dark px-5 py-2.5 text-sm font-semibold text-white hover:bg-ms-blue-darker"
          >
            Enregistrer les préférences
          </button>
        </div>
      </div>

      <Link
        href="/dashboard"
        className="mt-6 inline-block text-sm text-ms-blue-dark hover:underline"
      >
        ← Retour
      </Link>
    </div>
  );
}

function FieldCard({
  label,
  value,
  editable,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  editable?: boolean;
  onChange?: (value: string) => void;
  type?: "text" | "email" | "date";
}) {
  return (
    <div className="rounded-lg border border-ms-border bg-gray-50 p-3">
      <p className="text-xs font-medium text-ms-muted">{label}</p>
      {editable ? (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          className="mt-2 w-full rounded-md border border-ms-border bg-white px-3 py-2 text-sm font-semibold text-gray-900 outline-none focus:border-ms-blue-dark focus:ring-1 focus:ring-ms-blue-dark"
        />
      ) : (
        <p className="mt-1 text-sm font-semibold text-gray-900">{value || "—"}</p>
      )}
    </div>
  );
}
