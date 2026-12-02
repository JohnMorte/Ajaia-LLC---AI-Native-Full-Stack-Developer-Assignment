"use client";

import { useEffect, useState } from "react";
import type { UserSummary } from "./LoginPicker";
import type { AccessRole } from "@/lib/access";

type CommentItem = {
  id: string;
  body: string;
  resolved: boolean;
  createdAt: string;
  author: UserSummary;
};

export function CommentsDrawer({
  documentId,
  currentUserId,
  role,
  onClose,
}: {
  documentId: string;
  currentUserId: string;
  role: Exclude<AccessRole, null>;
  onClose: () => void;
}) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showResolved, setShowResolved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/documents/${documentId}/comments`);
        const data = await res.json();
        if (!cancelled && res.ok) setComments(data.comments ?? []);
      } catch {
        if (!cancelled) setError("Could not load comments");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: body.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not post comment");
      setComments((prev) => [data.comment, ...prev]);
      setBody("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not post comment");
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleResolve(c: CommentItem) {
    setError(null);
    const res = await fetch(`/api/documents/${documentId}/comments`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId: c.id, resolved: !c.resolved }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setComments((prev) => prev.map((item) => (item.id === c.id ? data.comment : item)));
    } else {
      setError(data.error || "Could not update comment");
    }
  }

  async function handleDelete(commentId: string) {
    setError(null);
    const res = await fetch(
      `/api/documents/${documentId}/comments?commentId=${encodeURIComponent(commentId)}`,
      { method: "DELETE" },
    );
    if (res.ok) {
      setComments((prev) => prev.filter((item) => item.id !== commentId));
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not delete comment");
    }
  }

  const visible = showResolved ? comments : comments.filter((c) => !c.resolved);
  const resolvedCount = comments.filter((c) => c.resolved).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/30 flex justify-end no-print" onClick={onClose}>
      <aside
        className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Comments</h2>
            <p className="text-xs text-slate-500">
              {comments.length - resolvedCount} open · {resolvedCount} resolved
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-sm px-2 py-1 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleAdd} className="p-4 border-b border-slate-100 bg-slate-50/60">
          <textarea
            id="new-comment"
            name="newComment"
            rows={2}
            placeholder="Add a comment or feedback..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
          <div className="mt-2 flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer">
              <input
                type="checkbox"
                checked={showResolved}
                onChange={(e) => setShowResolved(e.target.checked)}
              />
              Show resolved ({resolvedCount})
            </label>
            <button
              type="submit"
              disabled={submitting || !body.trim()}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Posting..." : "Comment"}
            </button>
          </div>
        </form>

        {error && (
          <div className="mx-4 mt-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <p className="text-xs text-slate-400 text-center py-8">Loading comments...</p>
          ) : visible.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              No {showResolved ? "" : "open "}comments yet.
            </p>
          ) : (
            visible.map((c) => {
              const canResolve = role !== "viewer" || c.author.id === currentUserId;
              const canDelete = role === "owner" || c.author.id === currentUserId;
              return (
                <div
                  key={c.id}
                  className={`rounded-xl border p-3.5 ${
                    c.resolved ? "bg-slate-50 border-slate-200 opacity-75" : "bg-white border-slate-200"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-semibold text-slate-800">{c.author.name}</span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(c.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">{c.body}</p>
                  <div className="mt-2.5 flex items-center gap-3">
                    {canResolve && (
                      <button
                        type="button"
                        onClick={() => toggleResolve(c)}
                        className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                      >
                        {c.resolved ? "Reopen" : "Resolve"}
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id)}
                        className="text-xs text-red-600 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
