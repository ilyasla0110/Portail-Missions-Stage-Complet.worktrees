"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  type AuthUser,
  getSession,
  logout as apiLogout,
  canAccessRoute,
} from "@/lib/auth";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  logout: () => void;
  refresh: () => void;
  setUser: (u: AuthUser | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PUBLIC_ROUTES = new Set(["/login"]);

function isPublicRoute(path: string): boolean {
  const normalized = path.split("?")[0].replace(/\/$/, "") || "/";
  return PUBLIC_ROUTES.has(normalized);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const refresh = useCallback(() => {
    void (async () => {
      const session = await getSession();
      setUser(session);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    setMounted(true);
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!mounted || loading) return;

    const normalized =
      pathname.split("?")[0].replace(/\/$/, "") || "/";

    // Pas connecté → pages protégées → login
    if (!user) {
      if (!isPublicRoute(normalized)) {
        router.replace("/login");
      }
      return;
    }

    // Déjà connecté → login / accueil → dashboard
    if (normalized === "/login" || normalized === "/") {
      router.replace("/dashboard");
      return;
    }

    // Connecté mais route interdite pour le rôle → dashboard
    if (!canAccessRoute(user.role, pathname)) {
      router.replace("/dashboard");
    }
  }, [user, loading, mounted, pathname, router]);

  function logout() {
    void apiLogout().finally(() => {
      setUser(null);
      router.replace("/login");
    });
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading: loading || !mounted,
        logout,
        refresh,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
