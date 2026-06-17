import type { Phase } from "../types";

const STYLES: Record<Phase, string> = {
  ACTIVE:
    "bg-emerald-100 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30",
  ISOLATING:
    "bg-amber-100 text-amber-700 ring-amber-600/20 animate-pulse dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30",
  QUARANTINED:
    "bg-red-100 text-red-700 ring-red-600/20 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-400/30",
  RESTORING:
    "bg-sky-100 text-sky-700 ring-sky-600/20 animate-pulse dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/30",
  RESTORED:
    "bg-emerald-100 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30",
};

const LABELS: Record<Phase, string> = {
  ACTIVE: "Active",
  ISOLATING: "Isolating…",
  QUARANTINED: "Quarantined",
  RESTORING: "Restoring…",
  RESTORED: "Active",
};

export function StatusBadge({ phase }: { phase: Phase }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STYLES[phase]}`}
    >
      {LABELS[phase]}
    </span>
  );
}
