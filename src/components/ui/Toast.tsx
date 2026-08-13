"use client";

import { useEffect } from "react";
import { CheckCircle, AlertCircle, Info, X } from "lucide-react";
import type { ToastType } from "@/contexts/ToastContext";

interface ToastProps {
  message: string;
  onClose: () => void;
  duration?: number;
  type?: ToastType;
}

const STYLES: Record<
  ToastType,
  { border: string; icon: typeof CheckCircle; iconClass: string }
> = {
  success: {
    border: "border-green-200",
    icon: CheckCircle,
    iconClass: "text-green-600",
  },
  error: {
    border: "border-red-200",
    icon: AlertCircle,
    iconClass: "text-red-600",
  },
  info: {
    border: "border-blue-200",
    icon: Info,
    iconClass: "text-ms-blue-dark",
  },
};

export function Toast({
  message,
  onClose,
  duration = 4000,
  type = "success",
}: ToastProps) {
  useEffect(() => {
    const t = setTimeout(onClose, duration);
    return () => clearTimeout(t);
  }, [onClose, duration]);

  const style = STYLES[type];
  const Icon = style.icon;

  return (
    <div
      role="alert"
      className={`fixed bottom-6 right-6 z-[60] flex items-center gap-3 rounded-lg border bg-white px-4 py-3 shadow-lg ${style.border}`}
    >
      <Icon className={`h-5 w-5 shrink-0 ${style.iconClass}`} />
      <p className="text-sm text-gray-800">{message}</p>
      <button
        type="button"
        onClick={onClose}
        className="text-ms-muted hover:text-gray-700"
        aria-label="Fermer"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
