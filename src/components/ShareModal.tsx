"use client";

import { useState } from "react";
import type { UserSummary } from "./LoginPicker";
import type { ShareRoleValue } from "@/lib/access";

export type ShareEntry = { user: UserSummary; role: ShareRoleValue };

export function ShareModal({
  documentId,
  owner,
  initialShares,
  allUsers,
  isOwner,
  currentUserId,
  onClose,
}: {
  documentId: string;
  owner: UserSummary;
  initialShares: ShareEntry[];
  allUsers: UserSummary[];
  isOwner: boolean;
  currentUserId: string;
  onClose: () => void;
}) {
  const [shares, setShares] = useState<ShareEntry[]>(initialShares);
  const [email, setEmail] = useState("");
  const [newRole, setNewRole] = useState<ShareRoleValue>("EDITOR");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const suggestions = allUsers.filter(
    (u) => u.id !== owner.id && !shares.some((s) => s.user.id === u.id),
  );

  async function handleAdd(targetEmail: string, role: ShareRoleValue = newRole) {
    const trimmed = targetEmail.trim();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not share document");
      setShares((prev) => [...prev, { user: data.user, role: data.role ?? role }]);
      setEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not share document");
    } finally {
      setBusy(false);
    }
  }

  async function handleRoleChange(userId: string, role: ShareRoleValue) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/shares`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not update role");
      setShares((prev) => prev.map((s) => (s.user.id === userId ? { ...s, role } : s)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update role");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(userId: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/documents/${documentId}/shares?userId=${encodeURIComponent(userId)}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not remove access");
      }
      setShares((prev) => prev.filter((s) => s.user.id !== userId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove access");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900">Share document</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-sm px-2 py-1 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {isOwner ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAdd(email, newRole);
            }}
            className="mb-4"
          >
            <label htmlFor="share-email" className="block text-xs font-medium text-slate-600 mb-1.5">
              Grant access by email
            </label>
            <div className="flex gap-2">
              <input
                id="share-email"
                name="shareEmail"
                type="email"
                required
                placeholder="bob@ajaia.test"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                id="share-role"
                name="shareRole"
                aria-label="Permission role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as ShareRoleValue)}
                className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-medium text-slate-700 bg-white cursor-pointer"
              >
                <option value="EDITOR">Can edit</option>
                <option value="VIEWER">Can view</option>
              </select>
              <button
                type="submit"
                disabled={busy}
                className="px-3.5 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 cursor-pointer shrink-0"
              >
                Share
              </button>
            </div>

            {suggestions.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-slate-400">Quick add ({newRole === "EDITOR" ? "Editor" : "Viewer"}):</span>
                {suggestions.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    disabled={busy}
                    onClick={() => handleAdd(u.email, newRole)}
                    className="text-xs px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 transition cursor-pointer"
                  >
                    + {u.name}
                  </button>
                ))}
              </div>
            )}
          </form>
        ) : (
          <p className="text-xs text-slate-500 mb-4">
            Only the document owner ({owner.name}) can add or change collaborators.
          </p>
        )}

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            People with access
          </div>

          <div className="flex items-center justify-between py-2 border-b border-slate-100">
            <div>
              <div className="text-sm font-medium text-slate-900">{owner.name}</div>
              <div className="text-xs text-slate-500">{owner.email}</div>
            </div>
            <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
              Owner
            </span>
          </div>

          {shares.length === 0 ? (
            <p className="text-xs text-slate-400 py-2">Not shared with anyone yet.</p>
          ) : (
            shares.map(({ user: u, role }) => (
              <div
                key={u.id}
                className="flex items-center justify-between py-2 border-b border-slate-100 last:border-b-0 gap-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">{u.name}</div>
                  <div className="text-xs text-slate-500 truncate">{u.email}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isOwner ? (
                    <select
                      aria-label={`Role for ${u.name}`}
                      disabled={busy}
                      value={role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value as ShareRoleValue)}
                      className="text-xs rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-slate-700 cursor-pointer disabled:opacity-50"
                    >
                      <option value="EDITOR">Editor</option>
                      <option value="VIEWER">Viewer</option>
                    </select>
                  ) : (
                    <span className="text-xs text-slate-500">
                      {role === "VIEWER" ? "Viewer" : "Editor"}
                    </span>
                  )}
                  {(isOwner || u.id === currentUserId) && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRemove(u.id)}
                      className="text-xs text-red-600 hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
