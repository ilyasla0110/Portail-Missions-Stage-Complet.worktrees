import type { StatutMission } from "@/lib/mock-data";

const styles: Record<StatutMission, string> = {
  Approuvé: "bg-green-50 text-green-800 border-green-200",
  "En attente": "bg-[#fff4df] text-[#9c6b18] border-[#f1d79b]",
  Refusé: "bg-[#fee8e6] text-[#9c2d34] border-[#f5c3c1]",
};

export function StatusBadge({ statut }: { statut: StatutMission }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] ${styles[statut]}`}
    >
      {statut}
    </span>
  );
}
