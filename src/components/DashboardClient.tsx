"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserSwitcher } from "./UserSwitcher";
import type { UserSummary } from "./LoginPicker";

export type DocumentListItem = {
  id: string;
  title: string;
  updatedAt: string;
  owner: UserSummary;
  _count: { shares: number };
  shareRole?: "EDITOR" | "VIEWER";
};

export function DashboardClient({
  currentUser,
  allUsers,
  owned,
  shared,
}: {
  currentUser: UserSummary;
  allUsers: UserSummary[];
  owned: DocumentListItem[];
  shared: DocumentListItem[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<"owned" | "shared">("owned");
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleCreate() {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled document" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not create document");
      router.push(`/documents/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create document");
      setCreating(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setImporting(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/import", { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Import failed");
      router.push(`/documents/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
      setImporting(false);
    }
  }

  async function handleDelete(doc: DocumentListItem) {
    if (!window.confirm(`Delete "${doc.title}"? This cannot be undone.`)) return;
    setDeletingId(doc.id);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not delete document");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete document");
    } finally {
      setDeletingId(null);
    }
  }

  const list = tab === "owned" ? owned : shared;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-bold flex items-center justify-center">
              A
            </div>
            <span className="font-semibold text-lg text-slate-900 tracking-tight">Ajaia Docs</span>
          </div>
          <UserSwitcher currentUser={currentUser} allUsers={allUsers} />
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 flex-1">
        {/* Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Documents</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Create a blank document or import a <code className="text-slate-700">.txt</code>,{" "}
              <code className="text-slate-700">.md</code>, or{" "}
              <code className="text-slate-700">.docx</code> file (max 2 MB).
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.docx"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={importing || creating}
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition disabled:opacity-60 cursor-pointer"
            >
              {importing ? "Importing..." : "Import file"}
            </button>
            <button
              type="button"
              disabled={creating || importing}
              onClick={handleCreate}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition disabled:opacity-60 cursor-pointer"
            >
              {creating ? "Creating..." : "+ New document"}
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-4">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-red-500 hover:text-red-800 text-xs font-medium cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Owned vs Shared tabs */}
        <div className="flex items-center gap-1 border-b border-slate-200 mb-6">
          <button
            type="button"
            onClick={() => setTab("owned")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
              tab === "owned"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Owned by me
            <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
              {owned.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab("shared")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
              tab === "shared"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Shared with me
            <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
              {shared.length}
            </span>
          </button>
        </div>

        {/* Document list */}
        {list.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
            <p className="text-slate-600 font-medium">
              {tab === "owned"
                ? "You haven't created any documents yet."
                : "No documents have been shared with you yet."}
            </p>
            <p className="text-sm text-slate-400 mt-1">
              {tab === "owned"
                ? "Click \"+ New document\" or import a .txt, .md, or .docx file to get started."
                : "Switch to another user in the top right and share a document with " + currentUser.email + "."}
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            {list.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50/80 transition"
              >
                <Link href={`/documents/${doc.id}`} className="flex-1 min-w-0 group">
                  <div className="flex items-center gap-2.5">
                    <span className="font-medium text-slate-900 group-hover:text-blue-600 truncate">
                      {doc.title}
                    </span>
                    {tab === "owned" ? (
                      doc._count.shares > 0 && (
                        <span className="shrink-0 text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Shared ({doc._count.shares})
                        </span>
                      )
                    ) : (
                      <>
                        <span className="shrink-0 text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          Shared by {doc.owner.name}
                        </span>
                        <span
                          className={`shrink-0 text-xs px-2 py-0.5 rounded-full border ${
                            doc.shareRole === "VIEWER"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                        >
                          {doc.shareRole === "VIEWER" ? "View only" : "Can edit"}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 mt-1" suppressHydrationWarning>
                    Updated {new Date(doc.updatedAt).toLocaleString()}
                  </div>
                </Link>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/documents/${doc.id}`}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                  >
                    Open
                  </Link>
                  {tab === "owned" && (
                    <button
                      type="button"
                      disabled={deletingId === doc.id}
                      onClick={() => handleDelete(doc)}
                      className="text-xs font-medium px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                    >
                      {deletingId === doc.id ? "..." : "Delete"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
