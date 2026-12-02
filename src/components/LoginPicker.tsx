"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type UserSummary = { id: string; name: string; email: string };

export function LoginPicker({ users }: { users: UserSummary[] }) {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signInAs(userId: string) {
    setLoadingId(userId);
    setError(null);
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not sign in");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
      setLoadingId(null);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 rounded-lg bg-blue-600 text-white font-bold flex items-center justify-center text-lg">
            A
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Ajaia Docs</h1>
        </div>
        <p className="text-sm text-slate-600 mb-6">
          Choose a seeded workspace account to explore document editing, file import, and sharing.
        </p>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="space-y-2.5">
          {users.map((user) => (
            <button
              key={user.id}
              type="button"
              disabled={loadingId !== null}
              onClick={() => signInAs(user.id)}
              className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition text-left disabled:opacity-60 cursor-pointer"
            >
              <div>
                <div className="font-medium text-slate-900">{user.name}</div>
                <div className="text-xs text-slate-500">{user.email}</div>
              </div>
              <span className="text-xs font-medium text-blue-600">
                {loadingId === user.id ? "Signing in..." : "Continue →"}
              </span>
            </button>
          ))}
        </div>

        <p className="mt-6 text-xs text-slate-400">
          Demo authentication uses a signed HTTP-only cookie so reviewers can switch users and verify sharing permissions in seconds.
        </p>
      </div>
    </div>
  );
}
