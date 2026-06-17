import { useEffect, useState } from "react";
import { getGroups, quarantine, unquarantine } from "./api";
import { GroupCard } from "./components/GroupCard";
import type { Group } from "./types";

function useTheme() {
  const [dark, setDark] = useState(
    () => (localStorage.getItem("theme") ?? "dark") === "dark"
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);
  return { dark, toggle: () => setDark((d) => !d) };
}

export default function App() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { dark, toggle } = useTheme();

  async function refresh() {
    try {
      setGroups(await getGroups());
      setError(null);
    } catch {
      setError("Cannot reach the API — is the backend running on :8001?");
    }
  }

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 2000);
    return () => clearInterval(t);
  }, []);

  async function onQuarantine(id: string, reason: string) {
    await quarantine(id, reason);
    await refresh();
  }
  async function onUnquarantine(id: string) {
    await unquarantine(id);
    await refresh();
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <header className="mb-10 flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="text-4xl drop-shadow-[0_0_12px_rgba(56,189,248,0.5)]">
            🛡️
          </span>
          <div>
            <h1 className="bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 bg-clip-text font-black uppercase tracking-tight text-transparent text-3xl sm:text-4xl">
              Quarantine Control
            </h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              Live isolation &amp; remediation · orchestrated by Temporal
            </p>
          </div>
        </div>
        <button
          onClick={toggle}
          aria-label="Toggle theme"
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
        >
          {dark ? "☀️" : "🌙"}
        </button>
      </header>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => (
          <GroupCard
            key={g.id}
            group={g}
            onQuarantine={onQuarantine}
            onUnquarantine={onUnquarantine}
          />
        ))}
      </div>
    </div>
  );
}
