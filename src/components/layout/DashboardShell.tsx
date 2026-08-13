"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import dynamic from "next/dynamic";
import {
  subscribeMissionsLoading,
  warmMissionsCache,
} from "@/lib/missions-store";

const LoadingIndicator = dynamic(() => import("@/components/ui/LoadingIndicator"), { ssr: false });

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const [missionsLoading, setMissionsLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeMissionsLoading(setMissionsLoading);
    warmMissionsCache();
    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ms-bg text-sm text-ms-muted">
        <LoadingIndicator />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ms-bg text-sm text-ms-muted">
        Redirection vers la connexion…
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-ms-bg">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header userName={user.name} userRole={user.roleLabel} />
        {missionsLoading ? (
          <div className="h-1 w-full overflow-hidden bg-slate-200/70">
            <div className="h-full w-1/3 animate-[ms-nav-progress_1.1s_ease-in-out_infinite] bg-gradient-to-r from-ms-blue-dark via-ms-blue to-ms-green" />
          </div>
        ) : null}
        <main className="relative z-0 flex-1 overflow-auto">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>
      <style jsx>{`
        @keyframes ms-nav-progress {
          0% { transform: translateX(-130%); }
          100% { transform: translateX(380%); }
        }
      `}</style>
    </div>
  );
}
