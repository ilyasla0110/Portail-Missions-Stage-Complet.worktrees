"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Gauge,
  Globe,
  Languages,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { login } from "@/lib/auth";
import { useToast } from "@/contexts/ToastContext";
import { useAuth } from "@/contexts/AuthContext";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-white text-sm text-ms-muted">Chargement…</div>}>
      <LoginInner />
    </Suspense>
  );
}

function LoginInner() {
  const router = useRouter();
  const { showToast, showError } = useToast();
  const { user, loading } = useAuth();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [lang, setLang] = useState<"fr" | "ar">("fr");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const u = username.trim();
    const p = password;
    if (!u) {
      showError("Veuillez saisir votre nom d'utilisateur.");
      return;
    }
    if (!p) {
      showError("Veuillez saisir votre mot de passe.");
      return;
    }
    if (p.length < 6) {
      showError("Le mot de passe est trop court.");
      return;
    }
    void (async () => {
      const result = await login(u, p);
      if (!result.ok) {
        showError(result.error);
        return;
      }
      showToast(`Connecté en tant que ${result.user.roleLabel}`);
      const next = searchParams.get("next");
      const destination =
        next && next.startsWith("/dashboard") ? next : "/dashboard";
      router.replace(destination);
    })();
  }

  if (loading || user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-sm text-ms-muted">
        {user ? "Redirection vers le tableau de bord…" : "Chargement…"}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <div className="hidden w-[42%] flex-col justify-between bg-ms-blue p-12 text-white lg:flex">
        <div />
        <div className="mx-auto max-w-md text-center">
          <img
  src="/logo.png"
  alt="Ministère de la Santé"
  className="mx-auto mb-6 h-28 w-auto"
/>
<h1 className="mb-4 text-2xl font-bold leading-tight">
  Portail de Gestion des Missions
</h1>
          <p className="text-sm leading-relaxed text-blue-100">
            Connectez-vous pour gérer et suivre vos missions de service.
          </p>
        </div>
        <div className="mx-auto flex w-full max-w-md gap-4">
          <div className="flex flex-1 items-center gap-3 rounded-xl border border-white/20 bg-white/10 px-4 py-3">
            <ShieldCheck className="h-5 w-5" />
            <span className="text-xs font-semibold">ACCÈS SÉCURISÉ</span>
          </div>
          <div className="flex flex-1 items-center gap-3 rounded-xl border border-white/20 bg-white/10 px-4 py-3">
            <Gauge className="h-5 w-5" />
            <span className="text-xs font-semibold">TRAITEMENT RAPIDE</span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-center overflow-y-auto bg-white px-8 py-12 sm:px-16">
        <div className="mx-auto w-full max-w-md">
          <h2 className="text-3xl font-bold text-ms-blue-dark">
            {lang === "fr" ? "Bienvenue" : "مرحباً"}
          </h2>
          <p className="mt-2 text-sm text-ms-muted">
            Connectez-vous.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Nom d&apos;utilisateur
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ms-muted" />
                <input
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-lg border border-ms-border py-3 pl-11 pr-4 text-sm outline-none focus:border-ms-blue-dark focus:ring-1 focus:ring-ms-blue-dark"
                />
              </div>
            </div>
            <div>
              <div className="mb-2 flex justify-between">
                <label className="text-sm font-medium text-gray-700">
                  Mot de passe
                </label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-xs font-medium text-ms-blue hover:underline"
                >
                  Mot de passe oublié ?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ms-muted" />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-ms-border py-3 pl-11 pr-11 text-sm outline-none focus:border-ms-blue-dark focus:ring-1 focus:ring-ms-blue-dark"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ms-muted"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-ms-blue-dark py-3.5 text-sm font-semibold text-white hover:bg-ms-blue-darker"
            >
              Se connecter
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-8 flex justify-center gap-8 text-xs font-semibold text-ms-muted">
            <button
              type="button"
              onClick={() => setLang("fr")}
              className={lang === "fr" ? "text-ms-blue-dark" : ""}
            >
              <Globe className="mr-1 inline h-4 w-4" />
              FRANÇAIS
            </button>
            <button
              type="button"
              onClick={() => setLang("ar")}
              className={lang === "ar" ? "text-ms-blue-dark" : ""}
            >
              <Languages className="mr-1 inline h-4 w-4" />
              العربية
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Mot de passe oublié"
        footer={
          <button
            type="button"
            onClick={() => setForgotOpen(false)}
            className="rounded-lg bg-ms-blue-dark px-4 py-2 text-sm font-semibold text-white"
          >
            Fermer
          </button>
        }
      >
        <p className="text-sm text-gray-600">
          Contactez support.missions@sante.gov.ma
        </p>
      </Modal>
    </div>
  );
}
