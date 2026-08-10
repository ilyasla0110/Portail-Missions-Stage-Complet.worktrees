"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import {
  LayoutGrid,
  CheckSquare,
  Settings,
  HelpCircle,
  Headphones,
  ClipboardCheck,
  LogOut,
  History,
  MapPin,
  Calendar,
  Bell,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";
import { PersonAvatar } from "@/components/ui/PersonAvatar";
import type { UserRole } from "@/lib/auth";

const NAV_BY_ROLE: Record<
  UserRole,
  { href: string; labelKey: string; icon: typeof LayoutGrid }[]
> = {
  FONCTIONNAIRE: [
    { href: "/dashboard", labelKey: "navDashboard", icon: LayoutGrid },
    { href: "/dashboard/missions", labelKey: "navMyMissions", icon: CheckSquare },
    { href: "/dashboard/cartegraphie", labelKey: "navMap", icon: MapPin },
    { href: "/dashboard/calendrier", labelKey: "navCalendar", icon: Calendar },
    {
      href: "/dashboard/notifications",
      labelKey: "navNotifications",
      icon: Bell,
    },
  ],
  SECRETAIRE: [
    { href: "/dashboard", labelKey: "navDashboard", icon: LayoutGrid },
    { href: "/dashboard/missions", labelKey: "navAllMissions", icon: CheckSquare },
    { href: "/dashboard/gestion", labelKey: "navManagement", icon: Settings },
    { href: "/dashboard/journal", labelKey: "navJournal", icon: History },
    { href: "/dashboard/cartegraphie", labelKey: "navMap", icon: MapPin },
    { href: "/dashboard/calendrier", labelKey: "navCalendar", icon: Calendar },
    {
      href: "/dashboard/notifications",
      labelKey: "navNotifications",
      icon: Bell,
    },
  ],
  CHEF: [
    { href: "/dashboard", labelKey: "navDashboard", icon: LayoutGrid },
    {
      href: "/dashboard/validations",
      labelKey: "navValidations",
      icon: ClipboardCheck,
    },
    { href: "/dashboard/missions", labelKey: "navAllMissions", icon: CheckSquare },
    { href: "/dashboard/journal", labelKey: "navJournal", icon: History },
    { href: "/dashboard/cartegraphie", labelKey: "navMap", icon: MapPin },
    { href: "/dashboard/calendrier", labelKey: "navCalendar", icon: Calendar },
    {
      href: "/dashboard/notifications",
      labelKey: "navNotifications",
      icon: Bell,
    },
  ],
};

const ROLE_BADGE: Record<UserRole, string> = {
  FONCTIONNAIRE: "Fonctionnaire",
  SECRETAIRE: "Secrétaire",
  CHEF: "Chef de service",
};

function roleLabel(role: UserRole, locale: string): string {
  if (locale === "ar") {
    if (role === "CHEF") return "رئيس مصلحة";
    if (role === "SECRETAIRE") return "سكرتيرة";
    return "موظف";
  }
  if (locale === "en") {
    if (role === "CHEF") return "Head of Department";
    if (role === "SECRETAIRE") return "Secretary";
    return "Employee";
  }
  return ROLE_BADGE[role];
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { t, locale } = useLocale();
  const navItems = useMemo(() => (user ? NAV_BY_ROLE[user.role] : []), [user]);

  useEffect(() => {
    if (!user) return;
    navItems.forEach(({ href }) => {
      router.prefetch(href);
    });
  }, [navItems, router, user]);

  if (!user) return null;

  return (
    <aside className="flex h-screen w-[240px] shrink-0 flex-col bg-ms-sidebar text-white shadow-lg">
      <div className="border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <Image
              src="/logo.png"
              width={40}
              height={40}
              alt="Logo"
              className="h-10 w-10 rounded-lg object-contain"
            />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight text-white">
              Ministère de la Santé
            </p>
            <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-white/55">
              {roleLabel(user.role, locale)}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
        {navItems.map(({ href, labelKey, icon: Icon }) => {
          const active =
            pathname === href ||
            (href !== "/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                active
                  ? "bg-gradient-to-r from-ms-blue to-[#2b5f88] text-white shadow-[0_4px_14px_rgba(0,0,0,0.22)]"
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.75} />
              {t(labelKey, labelKey)}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-white/10 px-4 py-4">
        <Link
          href="/dashboard/aide"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/90 transition hover:bg-white/10"
        >
          <HelpCircle className="h-[18px] w-[18px]" strokeWidth={1.75} />
          {t("help", "Aide")}
        </Link>
        <Link
          href="/dashboard/parametres"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/90 transition hover:bg-white/10"
        >
          <Settings className="h-[18px] w-[18px]" strokeWidth={1.75} />
          {t("settings", "Paramètres")}
        </Link>
        <a
          href="mailto:support.missions@sante.gov.ma?subject=Support%20Portail%20Missions"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-ms-accent px-4 py-2.5 text-sm font-semibold text-ms-sidebar transition hover:bg-[#d1a446]"
        >
          <Headphones className="h-4 w-4" />
          {t("support", "Support")}
        </a>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/80 transition hover:bg-white/10"
        >
          <LogOut className="h-[18px] w-[18px]" strokeWidth={1.75} />
          {t("logout", "Déconnexion")}
        </button>

        <div className="mt-2 flex items-center gap-3 rounded-xl border border-white/10 px-3 py-3">
          <PersonAvatar name={user.name} photoUrl={user.photoUrl} size={34} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user.name}</p>
            <p className="truncate text-[11px] uppercase tracking-wide text-white/50">
              {roleLabel(user.role, locale)}
            </p>
            {user.ppr ? (
              <p className="truncate text-[11px] text-white/55">PPR: {user.ppr}</p>
            ) : null}
            {user.grade ? (
              <p className="truncate text-[11px] text-white/55">{user.grade}</p>
            ) : null}
          </div>
        </div>
      </div>
    </aside>
  );
}
