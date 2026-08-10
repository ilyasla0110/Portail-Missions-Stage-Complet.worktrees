"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";

type NotifItem = {
  id: number;
  message: string;
  lu: boolean;
  dateLabel: string;
  href: string;
};

export default function NotificationsPage() {
  const { t } = useLocale();
  const [notifications, setNotifications] = useState<NotifItem[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { notifications?: NotifItem[] };
      setNotifications(data.notifications ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function markAllRead() {
    await fetch("/api/notifications", { method: "PATCH" });
    await load();
  }

  return (
    <div className="page-wrap">
      <div className="page-hero flex items-center justify-between">
        <div>
          <h1 className="section-title">{t("notificationsCenter", "Centre des notifications")}</h1>
          <p className="section-subtitle">
            {t(
              "noData",
              "Historique des notifications pour les missions et validations.",
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void markAllRead()}
          className="inline-flex items-center gap-2 rounded-lg bg-ms-blue-dark px-4 py-2 text-sm font-semibold text-white hover:bg-ms-blue-darker"
        >
          <CheckCheck className="h-4 w-4" />
          {t("markRead", "Marquer comme lu")}
        </button>
      </div>

      <div className="surface-card mt-6 overflow-hidden">
        {loading ? (
          <div className="px-6 py-10 text-sm text-ms-muted">Chargement…</div>
        ) : notifications.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-ms-muted">
            {t("noNotifications", "Aucune notification pour le moment.")}
          </div>
        ) : (
          <ul className="divide-y divide-ms-border">
            {notifications.map((n) => (
              <li key={n.id} className="px-6 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 rounded-full p-1.5 ${
                        n.lu ? "bg-gray-100 text-gray-500" : "bg-blue-100 text-ms-blue-dark"
                      }`}
                    >
                      <Bell className="h-4 w-4" />
                    </span>
                    <div>
                      <p className={`${n.lu ? "text-gray-700" : "font-semibold text-gray-900"}`}>
                        {n.message}
                      </p>
                      <p className="mt-1 text-xs text-ms-muted">{n.dateLabel}</p>
                    </div>
                  </div>
                  <Link
                    href={n.href}
                    className="rounded-md border border-ms-border px-3 py-1.5 text-xs font-semibold text-ms-blue-dark hover:bg-blue-50"
                  >
                    {t("open", "Ouvrir")}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
