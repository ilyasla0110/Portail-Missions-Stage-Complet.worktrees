"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type AppLocale = "fr" | "ar" | "en";

const LOCALE_KEY = "ms_user_locale";

const DICT: Record<AppLocale, Record<string, string>> = {
  fr: {
    searchPlaceholder: "Rechercher une mission...",
    notifications: "Notifications",
    help: "Aide",
    quickMenu: "Menu rapide",
    markRead: "Marquer comme lu",
    open: "Ouvrir",
    close: "Fermer",
    noNotifications: "Aucune notification pour le moment.",
    dashboard: "Tableau de bord",
    missions: "Missions",
    settings: "Paramètres",
    calendar: "Calendrier",
    map: "Cartographie",
    support: "Support",
    logout: "Déconnexion",
    profileDetails: "Informations du profil",
    navDashboard: "Tableau",
    navMyMissions: "Mes missions",
    navAllMissions: "Toutes les missions",
    navManagement: "Gestion",
    navJournal: "Journal",
    navValidations: "Validations",
    navMap: "Cartographie",
    navCalendar: "Calendrier",
    navNotifications: "Notifications",
    notificationsCenter: "Centre des notifications",
    noData: "Aucune donnée disponible.",
    filter: "Filtrer",
    from: "Du",
    to: "Au",
    type: "Type",
    status: "Statut",
    search: "Recherche",
    allTypes: "Tous les types",
    allStatuses: "Tous les statuts",
    calendarTitle: "Agenda des missions",
    mapTitle: "Vue cartographique",
    today: "Aujourd'hui",
    returnDashboard: "Retour au tableau de bord",
  },
  ar: {
    searchPlaceholder: "ابحث عن مهمة...",
    notifications: "الإشعارات",
    help: "مساعدة",
    quickMenu: "القائمة السريعة",
    markRead: "تحديد كمقروء",
    open: "فتح",
    close: "إغلاق",
    noNotifications: "لا توجد إشعارات حالياً.",
    dashboard: "لوحة التحكم",
    missions: "المهام",
    settings: "الإعدادات",
    calendar: "التقويم",
    map: "الخريطة",
    support: "الدعم",
    logout: "تسجيل الخروج",
    profileDetails: "معلومات الملف الشخصي",
    navDashboard: "الرئيسية",
    navMyMissions: "مهامي",
    navAllMissions: "كل المهام",
    navManagement: "الإدارة",
    navJournal: "السجل",
    navValidations: "المصادقات",
    navMap: "الخريطة",
    navCalendar: "التقويم",
    navNotifications: "الإشعارات",
    notificationsCenter: "مركز الإشعارات",
    noData: "لا توجد بيانات.",
    filter: "تصفية",
    from: "من",
    to: "إلى",
    type: "النوع",
    status: "الحالة",
    search: "بحث",
    allTypes: "كل الأنواع",
    allStatuses: "كل الحالات",
    calendarTitle: "جدول المهام",
    mapTitle: "العرض الجغرافي",
    today: "اليوم",
    returnDashboard: "العودة إلى لوحة التحكم",
  },
  en: {
    searchPlaceholder: "Search a mission...",
    notifications: "Notifications",
    help: "Help",
    quickMenu: "Quick menu",
    markRead: "Mark as read",
    open: "Open",
    close: "Close",
    noNotifications: "No notifications for now.",
    dashboard: "Dashboard",
    missions: "Missions",
    settings: "Settings",
    calendar: "Calendar",
    map: "Map",
    support: "Support",
    logout: "Logout",
    profileDetails: "Profile details",
    navDashboard: "Dashboard",
    navMyMissions: "My missions",
    navAllMissions: "All missions",
    navManagement: "Management",
    navJournal: "Journal",
    navValidations: "Validations",
    navMap: "Map",
    navCalendar: "Calendar",
    navNotifications: "Notifications",
    notificationsCenter: "Notifications center",
    noData: "No data available.",
    filter: "Filter",
    from: "From",
    to: "To",
    type: "Type",
    status: "Status",
    search: "Search",
    allTypes: "All types",
    allStatuses: "All statuses",
    calendarTitle: "Missions calendar",
    mapTitle: "Map view",
    today: "Today",
    returnDashboard: "Back to dashboard",
  },
};

type LocaleContextValue = {
  locale: AppLocale;
  setLocale: (locale: AppLocale) => void;
  t: (key: string, fallback?: string) => string;
  dir: "ltr" | "rtl";
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

function normalizeLocale(value: string | null): AppLocale {
  if (value === "ar" || value === "en") return value;
  return "fr";
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocale>("fr");

  useEffect(() => {
    if (typeof window === "undefined") return;
    setLocaleState(normalizeLocale(window.localStorage.getItem(LOCALE_KEY)));
  }, []);

  const setLocale = useCallback((next: AppLocale) => {
    setLocaleState(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LOCALE_KEY, next);
      document.documentElement.lang = next;
      document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key, fallback) => DICT[locale][key] ?? fallback ?? key,
      dir: locale === "ar" ? "rtl" : "ltr",
    }),
    [locale, setLocale],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used within LocaleProvider");
  return ctx;
}
