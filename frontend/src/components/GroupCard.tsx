import { useState } from "react";
import type { Group, ResourceStatus } from "../types";
import { StatusBadge } from "./StatusBadge";

const ICONS: Record<string, string> = {
  compute: "🖥️",
  storage: "💾",
  network: "🌐",
  database: "🗄️",
};

const RES_DOT: Record<ResourceStatus, string> = {
  ACTIVE: "bg-emerald-500",
  ISOLATING: "bg-amber-500 animate-pulse",
  ISOLATED: "bg-red-500",
  RESTORING: "bg-sky-500 animate-pulse",
};

const RES_LABEL: Record<ResourceStatus, string> = {
  ACTIVE: "",
  ISOLATING: "isolating…",
  ISOLATED: "isolated",
  RESTORING: "restoring…",
};

const isQuarantined = (p: Group["phase"]) =>
  p === "ISOLATING" || p === "QUARANTINED" || p === "RESTORING";

export function GroupCard({
  group,
  onQuarantine,
  onUnquarantine,
}: {
  group: Group;
  onQuarantine: (id: string, reason: string) => void;
  onUnquarantine: (id: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const quarantined = isQuarantined(group.phase);
  const inFlight = group.phase === "ISOLATING" || group.phase === "RESTORING";

  async function act(fn: () => Promise<void> | void) {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
            {group.project} · {group.team}
          </p>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {group.name}
          </h3>
        </div>
        <StatusBadge phase={group.phase} />
      </div>

      <ul className="mt-4 flex-1 space-y-1.5">
        {group.resources.map((r) => (
          <li
            key={r.id}
            className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${RES_DOT[r.status]}`}
              title={r.status}
            />
            <span>{ICONS[r.type] ?? "📦"}</span>
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {r.name}
            </span>
            <span className="text-slate-400 dark:text-slate-500">· {r.region}</span>
            {RES_LABEL[r.status] && (
              <span className="ml-auto text-xs text-slate-400 dark:text-slate-500">
                {RES_LABEL[r.status]}
              </span>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-5 flex items-center justify-between gap-2">
        {quarantined ? (
          <button
            disabled={busy || inFlight}
            onClick={() => act(() => onUnquarantine(group.id))}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            Unquarantine
          </button>
        ) : (
          <button
            disabled={busy}
            onClick={() =>
              act(() =>
                onQuarantine(group.id, "Suspicious activity flagged by security")
              )
            }
            className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
          >
            Quarantine
          </button>
        )}
        <a
          href={group.webUi}
          target="_blank"
          rel="noreferrer"
          className="text-xs font-medium text-indigo-600 hover:text-indigo-500"
        >
          View in Temporal ↗
        </a>
      </div>
    </div>
  );
}
