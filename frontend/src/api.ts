import type { Group } from "./types";

export async function getGroups(): Promise<Group[]> {
  const res = await fetch("/api/groups");
  if (!res.ok) throw new Error("Failed to load groups");
  return res.json();
}

export async function quarantine(groupId: string, reason: string): Promise<void> {
  await fetch(`/api/groups/${groupId}/quarantine`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  });
}

export async function unquarantine(groupId: string): Promise<void> {
  await fetch(`/api/groups/${groupId}/unquarantine`, { method: "POST" });
}
