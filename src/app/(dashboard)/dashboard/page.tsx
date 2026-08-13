import { Suspense } from "react";
import { DashboardContent } from "@/components/dashboard/DashboardContent";

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="px-8 py-6 text-sm text-ms-muted">Chargement…</div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
