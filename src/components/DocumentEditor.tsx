"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEditor, EditorContent, type Content } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import { UserSwitcher } from "./UserSwitcher";
import { ShareModal, type ShareEntry } from "./ShareModal";
import { CommentsDrawer } from "./CommentsDrawer";
import { HistoryDrawer } from "./HistoryDrawer";
import { PresenceBar } from "./PresenceBar";
import type { UserSummary } from "./LoginPicker";
import type { AccessRole } from "@/lib/access";
import { safeFilename, tiptapJsonToMarkdown } from "@/lib/export";

type SaveState = "saved" | "saving" | "unsaved" | "error";

export function DocumentEditor({
  doc,
  role,
  currentUser,
  allUsers,
}: {
  doc: {
    id: string;
    title: string;
    content: Content;
    updatedAt: string;
    owner: UserSummary;
    shares: ShareEntry[];
  };
  role: Exclude<AccessRole, null>;
  currentUser: UserSummary;
  allUsers: UserSummary[];
}) {
  const router = useRouter();
  const canEdit = role === "owner" || role === "editor";
  const [title, setTitle] = useState(doc.title);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const titleRef = useRef(title);
  titleRef.current = title;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef = useRef(false);
  const queuedSaveRef = useRef<{ title: string; content: unknown } | null>(null);

  const persist = useCallback(
    async (nextTitle: string, nextContent: unknown) => {
      if (!canEdit) return;
      // Serialize saves so rapid typing never piles up concurrent PATCH requests.
      if (inFlightRef.current) {
        queuedSaveRef.current = { title: nextTitle, content: nextContent };
        return;
      }

      inFlightRef.current = true;
      const cleanTitle = nextTitle.trim() || "Untitled document";
      setSaveState("saving");
      setSaveError(null);
      try {
        const res = await fetch(`/api/documents/${doc.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: cleanTitle, content: nextContent }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Failed to save");
        }
        setSaveState("saved");
      } catch (err) {
        setSaveState("error");
        setSaveError(err instanceof Error ? err.message : "Failed to save");
      } finally {
        inFlightRef.current = false;
        const next = queuedSaveRef.current;
        if (next) {
          queuedSaveRef.current = null;
          void persist(next.title, next.content);
        }
      }
    },
    [doc.id, canEdit],
  );

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
      Placeholder.configure({ placeholder: "Start writing your document..." }),
    ],
    content: doc.content,
    editable: canEdit,
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => {
      if (!canEdit) return;
      setSaveState("unsaved");
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        persist(titleRef.current, ed.getJSON());
      }, 1200);
    },
  });

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function handleTitleChange(next: string) {
    if (!canEdit) return;
    setTitle(next);
    setSaveState("unsaved");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (editor) persist(next, editor.getJSON());
    }, 800);
  }

  function handleManualSave() {
    if (!canEdit) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    if (editor) persist(titleRef.current, editor.getJSON());
  }

  function handleExportMarkdown() {
    if (!editor) return;
    const md = tiptapJsonToMarkdown(editor.getJSON(), titleRef.current);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = safeFilename(titleRef.current, "md");
    a.click();
    URL.revokeObjectURL(url);
  }

  function handlePrintPdf() {
    window.print();
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/");
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setSaveError(data.error || "Could not delete document");
    }
  }

  function btnClass(active: boolean) {
    return `px-2.5 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
      active
        ? "bg-blue-100 text-blue-700"
        : "text-slate-700 hover:bg-slate-100"
    }`;
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 no-print">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-[220px]">
            <Link
              href="/"
              className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 shrink-0"
            >
              ← Docs
            </Link>
            <input
              id="document-title"
              name="documentTitle"
              type="text"
              aria-label="Document title"
              readOnly={!canEdit}
              value={title}
              maxLength={200}
              onChange={(e) => handleTitleChange(e.target.value)}
              onBlur={() => {
                if (canEdit && !title.trim()) setTitle("Untitled document");
              }}
              className={`text-base sm:text-lg font-semibold text-slate-900 bg-transparent border border-transparent rounded-md px-2 py-1 focus:outline-none flex-1 min-w-0 ${
                canEdit ? "hover:border-slate-200 focus:border-blue-400 focus:bg-white" : "cursor-default"
              }`}
            />
            <span
              className={`hidden md:inline-block shrink-0 text-xs px-2 py-0.5 rounded-full border ${
                role === "owner"
                  ? "bg-slate-100 text-slate-600 border-slate-200"
                  : role === "viewer"
                    ? "bg-amber-50 text-amber-700 border-amber-200"
                    : "bg-blue-50 text-blue-700 border-blue-200"
              }`}
            >
              {role === "owner"
                ? "Owner"
                : role === "viewer"
                  ? `View only · ${doc.owner.name}`
                  : `Editor · ${doc.owner.name}`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <PresenceBar documentId={doc.id} currentUserId={currentUser.id} />

            {canEdit && (
              <>
                <span className="text-xs text-slate-500">
                  {saveState === "saving" && "Saving..."}
                  {saveState === "saved" && "Saved"}
                  {saveState === "unsaved" && "Unsaved"}
                  {saveState === "error" && <span className="text-red-600">Save failed</span>}
                </span>
                <button
                  type="button"
                  onClick={handleManualSave}
                  disabled={saveState === "saving"}
                  className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                >
                  Save
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              History
            </button>
            <button
              type="button"
              onClick={() => setCommentsOpen(true)}
              className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Comments
            </button>
            <button
              type="button"
              onClick={handleExportMarkdown}
              title="Download as Markdown (.md)"
              className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              .md
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              title="Print or Save as PDF"
              className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              PDF
            </button>

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="text-xs font-medium px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
            >
              Share
            </button>
            {role === "owner" && (
              <button
                type="button"
                onClick={handleDelete}
                className="text-xs font-medium px-2.5 py-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
              >
                Delete
              </button>
            )}
            <div className="hidden lg:block pl-2 border-l border-slate-200">
              <UserSwitcher currentUser={currentUser} allUsers={allUsers} />
            </div>
          </div>
        </div>

        {/* Formatting toolbar (only for owners & editors) */}
        {editor && canEdit && (
          <div className="border-t border-slate-100 bg-slate-50/80">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleBold().run()}
                className={btnClass(editor.isActive("bold"))}
                title="Bold (Ctrl+B)"
              >
                <strong>B</strong>
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleItalic().run()}
                className={btnClass(editor.isActive("italic"))}
                title="Italic (Ctrl+I)"
              >
                <em>I</em>
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleUnderline().run()}
                className={btnClass(editor.isActive("underline"))}
                title="Underline (Ctrl+U)"
              >
                <span className="underline">U</span>
              </button>

              <span className="w-px h-4 bg-slate-300 mx-1" />

              <button
                type="button"
                onClick={() => editor.chain().focus().setParagraph().run()}
                className={btnClass(editor.isActive("paragraph"))}
              >
                Normal
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                className={btnClass(editor.isActive("heading", { level: 1 }))}
              >
                H1
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                className={btnClass(editor.isActive("heading", { level: 2 }))}
              >
                H2
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                className={btnClass(editor.isActive("heading", { level: 3 }))}
              >
                H3
              </button>

              <span className="w-px h-4 bg-slate-300 mx-1" />

              <button
                type="button"
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                className={btnClass(editor.isActive("bulletList"))}
              >
                • Bullet list
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                className={btnClass(editor.isActive("orderedList"))}
              >
                1. Numbered list
              </button>

              <span className="w-px h-4 bg-slate-300 mx-1" />

              <button
                type="button"
                onClick={() => editor.chain().focus().undo().run()}
                disabled={!editor.can().undo()}
                className="px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-md disabled:opacity-40 cursor-pointer"
              >
                Undo
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().redo().run()}
                disabled={!editor.can().redo()}
                className="px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-md disabled:opacity-40 cursor-pointer"
              >
                Redo
              </button>
            </div>
          </div>
        )}
      </header>

      {!canEdit && (
        <div className="max-w-3xl w-full mx-auto mt-4 px-4 no-print">
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-800">
            You have <strong>view-only</strong> access to this document (shared by {doc.owner.name}). You can read or export it, but edits are disabled.
          </div>
        </div>
      )}

      {saveError && (
        <div className="max-w-3xl w-full mx-auto mt-4 px-4 no-print">
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">
            {saveError}
          </div>
        </div>
      )}

      {/* Document page */}
      <main className="flex-1 py-8 px-4 print:p-0">
        <div className="max-w-3xl mx-auto bg-white rounded-xl border border-slate-200 shadow-xs px-8 sm:px-14 py-10 print:border-0 print:shadow-none print:px-0 print:py-0">
          <h1 className="hidden print:block text-2xl font-bold mb-6 text-slate-900">{title}</h1>
          <EditorContent editor={editor} />
        </div>
      </main>

      {shareOpen && (
        <ShareModal
          documentId={doc.id}
          owner={doc.owner}
          initialShares={doc.shares}
          allUsers={allUsers}
          isOwner={role === "owner"}
          currentUserId={currentUser.id}
          onClose={() => setShareOpen(false)}
        />
      )}

      {commentsOpen && (
        <CommentsDrawer
          documentId={doc.id}
          currentUserId={currentUser.id}
          role={role}
          onClose={() => setCommentsOpen(false)}
        />
      )}

      {historyOpen && (
        <HistoryDrawer
          documentId={doc.id}
          canEdit={canEdit}
          onRestored={(restoredTitle, restoredContent) => {
            setTitle(restoredTitle);
            editor?.commands.setContent(restoredContent);
            setSaveState("saved");
          }}
          onClose={() => setHistoryOpen(false)}
        />
      )}
    </div>
  );
}
