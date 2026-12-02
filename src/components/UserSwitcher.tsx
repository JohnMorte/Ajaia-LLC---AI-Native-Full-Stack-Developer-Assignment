"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { UserSummary } from "./LoginPicker";

export function UserSwitcher({
  currentUser,
  allUsers,
}: {
  currentUser: UserSummary;
  allUsers: UserSummary[];
}) {
  const router = useRouter();
  const [switching, setSwitching] = useState(false);

  async function handleSwitch(userId: string) {
    if (userId === currentUser.id) return;
    setSwitching(true);
    try {
      await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      router.push("/");
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  async function handleSignOut() {
    setSwitching(true);
    try {
      await fetch("/api/session", { method: "DELETE" });
      router.push("/");
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="user-switch" className="text-xs text-slate-500 hidden sm:inline">
        Signed in as
      </label>
      <select
        id="user-switch"
        disabled={switching}
        value={currentUser.id}
        onChange={(e) => handleSwitch(e.target.value)}
        className="text-sm bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 font-medium cursor-pointer disabled:opacity-60"
      >
        {allUsers.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name} ({u.email})
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={switching}
        onClick={handleSignOut}
        className="text-xs text-slate-500 hover:text-slate-800 px-2 py-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
      >
        Sign out
      </button>
    </div>
  );
}
