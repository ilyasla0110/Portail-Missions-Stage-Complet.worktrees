"use client";

import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, Bell, LayoutGrid, HelpCircle } from "lucide-react";
import { useState, Suspense, useRef, useEffect, useCallback, useMemo } from "react";
import { Modal } from "@/components/ui/Modal";

import { PersonAvatar } from "@/components/ui/PersonAvatar";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";
import { ROLE_ROUTES } from "@/lib/auth";

const QUICK_LABELS: Record<string, { key: string; fallback: string }> = {
  "/dashboard": { key: "dashboard", fallback: "Tableau de bord" },
  "/dashboard/nouvelle-demande": {
    key: "navManagement",
    fallback: "Nouvelle demande",
  },
  "/dashboard/missions": { key: "missions", fallback: "Missions" },
  "/dashboard/gestion": { key: "navManagement", fallback: "Gestion référentiels" },
  "/dashboard/validations": { key: "navValidations", fallback: "Validations" },
  "/dashboard/journal": { key: "navJournal", fallback: "Journal des actions" },
  "/dashboard/aide": { key: "help", fallback: "Aide" },
  "/dashboard/parametres": { key: "settings", fallback: "Paramètres" },
  "/dashboard/cartegraphie": { key: "map", fallback: "Cartographie" },
  "/dashboard/calendrier": { key: "calendar", fallback: "Calendrier" },
  "/dashboard/notifications": {
    key: "navNotifications",
    fallback: "Notifications",
  },
};

type NotifItem = {
  id: number;
  message: string;
  lu: boolean;
  dateLabel: string;
  href: string;
};

function HeaderInner({
  userName,
  userRole,
}: {
  userName: string;
  userRole: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotifItem[]>([]);
  const [unread, setUnread] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const { locale, setLocale, t } = useLocale();
  const quickLinks = user
    ? ROLE_ROUTES[user.role].map((href) => ({
        href,
        label: t(QUICK_LABELS[href]?.key ?? href, QUICK_LABELS[href]?.fallback ?? href),
      }))
    : [];

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        notifications?: NotifItem[];
        unread?: number;
      };
      const nextNotifications = data.notifications ?? [];
      const nextUnread = data.unread ?? 0;
      setNotifications(nextNotifications);
      setUnread(nextUnread);
      return { notifications: nextNotifications, unread: nextUnread };
    } catch {
      return null;
    }
  }, []);

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.lu),
    [notifications],
  );
  const featuredNotification = unreadNotifications[0] ?? null;

  const markNotificationIdsAsRead = useCallback(async (ids: number[]) => {
    if (ids.length === 0) return true;
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    if (!res.ok) return false;
    setUnread(0);
    setNotifications((prev) =>
      prev.map((n) => (ids.includes(n.id) ? { ...n, lu: true } : n)),
    );
    return true;
  }, []);

  useEffect(() => {
    void loadNotifications();
    const t = window.setInterval(() => void loadNotifications(), 30_000);
    return () => window.clearInterval(t);
  }, [loadNotifications]);

  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
  }, [searchParams]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [menuOpen]);

  async function openNotifications() {
    setNotifOpen(true);
    const data = await loadNotifications();
    if (data && data.unread > 0) {
      const ids = data.notifications.filter((n) => !n.lu).map((n) => n.id);
      await markNotificationIdsAsRead(ids);
    }
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (query.trim()) params.set("q", query.trim());
    else params.delete("q");
    const qs = params.toString();
    const target = pathname.startsWith("/dashboard")
      ? pathname
      : "/dashboard";
    router.push(`${target}${qs ? `?${qs}` : ""}`);
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex h-[68px] items-center gap-3 border-b border-ms-border bg-white/95 px-6 backdrop-blur-sm shadow-sm">
        {/* Search bar — left side */}
        <form
          onSubmit={handleSearch}
          className="relative w-full max-w-sm"
        >
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ms-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder", "Rechercher une mission...")}
            className="w-full rounded-full border border-ms-border bg-gray-50 py-2 pl-10 pr-4 text-sm outline-none transition focus:border-ms-blue focus:bg-white focus:ring-2 focus:ring-ms-blue/20"
          />
        </form>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Right controls */}
        <div className="flex items-center gap-1">
          {/* Notifications */}
          <button
            type="button"
            onClick={() => void openNotifications()}
            className="relative rounded-full p-2 text-gray-500 transition hover:bg-gray-100"
            aria-label={t("notifications", "Notifications")}
          >
            <Bell className="h-5 w-5" />
            {unread > 0 ? (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {unread > 9 ? "9+" : unread}
              </span>
            ) : null}
          </button>
          <Link
            href="/dashboard/notifications"
            className="hidden rounded-lg border border-ms-border px-2.5 py-1.5 text-xs font-semibold text-ms-blue-dark hover:bg-blue-50 md:inline-flex"
          >
            {t("navNotifications", "Notifications")}
          </Link>

          {/* Help */}
          <Link
            href="/dashboard/aide"
            className="rounded-full p-2 text-gray-500 transition hover:bg-gray-100"
            aria-label={t("help", "Aide")}
          >
            <HelpCircle className="h-5 w-5" />
          </Link>

          {/* Quick menu */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-full p-2 text-gray-500 transition hover:bg-gray-100"
              aria-label={t("quickMenu", "Menu rapide")}
              aria-expanded={menuOpen}
            >
              <LayoutGrid className="h-5 w-5" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-ms-border bg-white py-2 shadow-xl">
                {quickLinks.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2.5 text-sm text-gray-700 transition hover:bg-gray-50"
                  >
                    {l.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <select
            value={locale}
            onChange={(e) => setLocale(e.target.value as "fr" | "ar" | "en")}
            className="ml-1 rounded-lg border border-ms-border bg-white px-2 py-1 text-xs font-medium text-gray-700"
            aria-label="Langue"
          >
            <option value="fr">FR</option>
            <option value="ar">AR</option>
            <option value="en">EN</option>
          </select>

          {/* User profile */}
          <Link
            href="/dashboard/parametres"
            className="ml-2 flex items-center gap-3 border-l border-ms-border pl-4"
          >
            <div className="text-right">
              <p className="text-sm font-semibold text-gray-900">{userName}</p>
              <p className="text-xs text-ms-muted">{userRole}</p>
              {user?.ppr ? (
                <p className="text-[11px] text-ms-muted">PPR: {user.ppr}</p>
              ) : null}
            </div>
            <PersonAvatar
              name={userName}
              photoUrl={user?.photoUrl}
              size={38}
            />
          </Link>
        </div>
      </header>

      {featuredNotification ? (
        <div className="bg-yellow-50 border-b border-ms-border px-8 py-2">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 text-sm">
            <div className="text-ms-muted truncate">
              <strong className="mr-2">{t("notifications", "Notification")} :</strong>
              <span className="font-medium text-gray-900">{featuredNotification.message}</span>
              <span className="ml-2 text-xs text-ms-muted">{featuredNotification.dateLabel}</span>
            </div>
            <div className="flex gap-2">
              <Link
                href={featuredNotification.href}
                className="rounded-md bg-ms-blue-dark px-3 py-1 text-sm font-semibold text-white"
                onClick={() => setNotifOpen(false)}
              >
                {t("open", "Ouvrir")}
              </Link>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const ids = unreadNotifications.map((n) => n.id);
                    await markNotificationIdsAsRead(ids);
                  } catch {
                    // ignore
                  }
                }}
                className="rounded-md border border-ms-border bg-white px-3 py-1 text-sm"
              >
                {t("markRead", "Marquer comme lu")}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <Modal
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title={t("notifications", "Notifications")}
        footer={
          <button
            type="button"
            onClick={() => setNotifOpen(false)}
            className="rounded-lg bg-ms-blue-dark px-4 py-2 text-sm font-semibold text-white"
          >
            {t("close", "Fermer")}
          </button>
        }
      >
        {notifications.length === 0 ? (
          <p className="text-sm text-ms-muted">
            {t("noNotifications", "Aucune notification pour le moment.")}
          </p>
        ) : (
          <ul className="space-y-3">
            {notifications.map((n) => (
              <li key={n.id}>
                <Link
                  href={n.href}
                  onClick={() => setNotifOpen(false)}
                  className={`block rounded-lg border p-3 text-sm hover:bg-blue-50 ${
                    n.lu
                      ? "border-ms-border bg-gray-50"
                      : "border-blue-200 bg-blue-50/80"
                  }`}
                >
                  <p className="text-gray-900">{n.message}</p>
                  <p className="mt-1 text-xs text-ms-muted">{n.dateLabel}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </>
  );
}

export function Header({
  userName,
  userRole,
}: {
  userName: string;
  userRole: string;
}) {
  return (
    <Suspense fallback={<header className="h-[72px] border-b bg-white" />}>
      <HeaderInner userName={userName} userRole={userRole} />
    </Suspense>
  );
}
