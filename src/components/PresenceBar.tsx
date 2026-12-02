"use client";

import { useEffect, useState } from "react";
import type { UserSummary } from "./LoginPicker";

const COLORS = [
  "bg-emerald-500",
  "bg-blue-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-rose-500",
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function colorFor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return COLORS[Math.abs(hash) % COLORS.length];
}

export function PresenceBar({
  documentId,
  currentUserId,
}: {
  documentId: string;
  currentUserId: string;
}) {
  const [active, setActive] = useState<UserSummary[]>([]);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    async function ping() {
      if (!document.hidden) {
        try {
          const res = await fetch(`/api/documents/${documentId}/presence`, { method: "POST" });
          if (res.ok && !cancelled) {
            const data = await res.json();
            if (!cancelled && Array.isArray(data.activeUsers)) {
              setActive(data.activeUsers);
            }
          }
        } catch {
          // Ignore transient network errors on heartbeat
        }
      }
      if (!cancelled) {
        timer = setTimeout(ping, 20_000);
      }
    }

    ping();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [documentId]);

  if (active.length === 0) return null;

  const others = active.filter((u) => u.id !== currentUserId);

  return (
    <div
      className="flex items-center gap-1.5"
      title={active.map((u) => (u.id === currentUserId ? `${u.name} (you)` : u.name)).join(", ")}
    >
      <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
      <div className="flex -space-x-1.5">
        {active.slice(0, 4).map((u) => (
          <span
            key={u.id}
            title={u.id === currentUserId ? `${u.name} (you)` : `${u.name} is active now`}
            className={`w-6 h-6 rounded-full ${colorFor(u.id)} text-white text-[10px] font-semibold flex items-center justify-center ring-2 ring-white`}
          >
            {initials(u.name)}
          </span>
        ))}
      </div>
      <span className="hidden xl:inline text-xs text-slate-500">
        {others.length === 0
          ? "Live"
          : others.length === 1
            ? `${others[0].name.split(" ")[0]} here`
            : `${others.length} others here`}
      </span>
    </div>
  );
}
