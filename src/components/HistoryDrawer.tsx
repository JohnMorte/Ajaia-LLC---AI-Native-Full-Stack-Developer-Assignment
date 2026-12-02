"use client";

import { useEffect, useState } from "react";
import type { Content } from "@tiptap/react";
import type { UserSummary } from "./LoginPicker";

type VersionItem = {
  id: string;
  title: string;
  content: Content;
  createdAt: string;
  author: UserSummary;
};

export function HistoryDrawer({
  documentId,
  canEdit,
  onRestored,
  onClose,
}: {
  documentId: string;
  canEdit: boolean;
  onRestored: (title: string, content: Content) => void;
  onClose: () => void;
}) {
  const [versions, setVersions] = useState<VersionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingSnapshot, setSavingSnapshot] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(`/api/documents/${documentId}/versions`);
      const data = await res.json();
      if (res.ok) setVersions(data.versions ?? []);
    } catch {
      setError("Could not load version history");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId]);

  async function handleSaveSnapshot() {
    setSavingSnapshot(true);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/versions`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not save snapshot");
      setVersions((prev) => [data.version, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save snapshot");
    } finally {
      setSavingSnapshot(false);
    }
  }

  async function handleRestore(v: VersionItem) {
    if (!window.confirm(`Restore version from ${new Date(v.createdAt).toLocaleString()}? Your current state will be saved in history first.`)) {
      return;
    }
    setBusyId(v.id);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/versions`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versionId: v.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not restore version");
      onRestored(data.title, data.content);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not restore version");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/30 flex justify-end no-print" onClick={onClose}>
      <aside
        className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Version history</h2>
            <p className="text-xs text-slate-500">Auto-snapshots on edits (every minute) or manual saves</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-sm px-2 py-1 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {canEdit && (
          <div className="p-4 border-b border-slate-100 bg-slate-50/60">
            <button
              type="button"
              disabled={savingSnapshot}
              onClick={handleSaveSnapshot}
              className="w-full px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-50 cursor-pointer"
            >
              {savingSnapshot ? "Saving snapshot..." : "+ Save snapshot of current version"}
            </button>
          </div>
        )}

        {error && (
          <div className="mx-4 mt-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <p className="text-xs text-slate-400 text-center py-8">Loading history...</p>
          ) : versions.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              No snapshots yet. Edit the document or click &ldquo;Save snapshot&rdquo; above.
            </p>
          ) : (
            versions.map((v, idx) => (
              <div
                key={v.id}
                className="rounded-xl border border-slate-200 p-3.5 bg-white flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    {v.title}
                    {idx === 0 && (
                      <span className="ml-2 text-[10px] font-medium px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
                        Latest
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {new Date(v.createdAt).toLocaleString()} · {v.author.name}
                  </div>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    disabled={busyId !== null}
                    onClick={() => handleRestore(v)}
                    className="shrink-0 text-xs font-medium px-2.5 py-1 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                  >
                    {busyId === v.id ? "Restoring..." : "Restore"}
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
