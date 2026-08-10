"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { CheckCircle, AlertCircle, Info, X } from "lucide-react";

export type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
  showError: (message: string) => void;
  showSuccess: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const STYLES: Record<
  ToastType,
  {
    border: string;
    bg: string;
    icon: typeof CheckCircle;
    iconClass: string;
    title?: string;
  }
> = {
  success: {
    border: "border-green-200",
    bg: "bg-white",
    icon: CheckCircle,
    iconClass: "text-green-600",
  },
  error: {
    border: "border-red-300",
    bg: "bg-red-50",
    icon: AlertCircle,
    iconClass: "text-red-600",
    title: "Erreur",
  },
  info: {
    border: "border-blue-200",
    bg: "bg-white",
    icon: Info,
    iconClass: "text-ms-blue-dark",
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "success") => {
      const id = ++idRef.current;
      setToasts((prev) => [...prev, { id, message, type }]);
      window.setTimeout(() => dismiss(id), type === "error" ? 6000 : 5000);
    },
    [dismiss],
  );

  const showError = useCallback(
    (message: string) => showToast(message, "error"),
    [showToast],
  );

  const showSuccess = useCallback(
    (message: string) => showToast(message, "success"),
    [showToast],
  );

  return (
    <ToastContext.Provider value={{ showToast, showError, showSuccess }}>
      {children}
      <div className="pointer-events-none fixed bottom-6 right-6 z-[9999] flex w-full max-w-md flex-col gap-2 px-4 sm:px-0">
        {toasts.map((t) => {
          const style = STYLES[t.type];
          const Icon = style.icon;
          return (
            <div
              key={t.id}
              role="alert"
              className={`pointer-events-auto flex items-start gap-3 rounded-lg border px-4 py-3 shadow-xl ${style.border} ${style.bg}`}
            >
              <Icon
                className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconClass}`}
              />
              <div className="flex-1">
                {style.title ? (
                  <p className="text-sm font-semibold text-red-800">
                    {style.title}
                  </p>
                ) : null}
                <p
                  className={`text-sm text-gray-800 ${style.title ? "mt-0.5" : ""}`}
                >
                  {t.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="shrink-0 text-ms-muted hover:text-gray-800"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    const fallback = (msg: string) => {
      if (typeof window !== "undefined") alert(msg);
    };
    return {
      showToast: (msg: string, _type?: ToastType) => fallback(msg),
      showError: fallback,
      showSuccess: fallback,
    };
  }
  return ctx;
}
