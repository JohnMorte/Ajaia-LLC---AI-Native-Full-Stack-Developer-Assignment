# Architecture Note — Ajaia Docs

## Product Prioritization

Given a tight 4–6 hour timebox, I prioritized **depth and reliability across the core document lifecycle** over breadth of secondary features:

1. **Coherent editing experience:** Choosing Tiptap (ProseMirror) with StarterKit + Underline + Placeholder delivers reliable rich-text formatting (Bold, Italic, Underline, H1–H3, bullet/numbered lists, undo/redo) and stores documents as structured JSONB in Postgres so formatting round-trips cleanly across refreshes.
2. **Server-enforced sharing:** Access checks live in a single pure module (`src/lib/access.ts`) and are enforced on every API route and server-rendered page. Unauthorized requests return `404` rather than `403` to avoid leaking document existence.
3. **Practical file import:** Importing `.txt`, `.md`, and `.docx` files directly into editable documents avoids needing object storage while delivering a high-value workflow. Raw HTML in `.txt` and `.md` is escaped before loading, and Tiptap's schema acts as an allow-list on load.
4. **Low-friction reviewer demo:** A signed HTTP-only cookie (`<userId>.<hmac>`) with three seeded accounts lets reviewers test ownership, sharing, revocation, and unauthorized access in seconds without creating accounts.

## System Overview

```
Browser (Next.js App Router + React + Tiptap)
   │
   ├── Server Components (/ and /documents/[id])
   │      └── Read session cookie -> Query Prisma directly
   │
   └── API Routes (/api/session, /api/documents, /api/documents/[id]/shares, /api/import)
          ├── Zod input validation (src/lib/validation.ts)
          ├── Pure access & import logic (src/lib/access.ts, src/lib/import.ts)
          └── Prisma Client -> Supabase Postgres (PgBouncer pooler)
```

### Data Model (`prisma/schema.prisma`)
- **`User`**: `id`, `email` (unique), `name`
- **`Document`**: `id`, `title`, `content` (`Json`), `ownerId`, `createdAt`, `updatedAt`
- **`DocumentShare`**: composite primary key `(documentId, userId)` with `role` (`EDITOR` | `VIEWER`, default `EDITOR`) and cascading deletes

### Key Tradeoffs
- **Single-repo Next.js App Router + Prisma + Supabase:** Eliminates CORS, separate backend deployment, and manual SQL migrations. Uses Supabase's transaction pooler (`DATABASE_URL`, port 6543, `connection_limit=5`) for serverless compatibility on Vercel and session pooler (`DIRECT_URL`, port 5432) for schema pushes.
- **Debounced autosave (800ms) + explicit Save button:** Prevents excessive write traffic on every keystroke while giving users immediate feedback (`Saving...` / `Saved` / `Save failed`).
- **Mocked auth instead of Supabase Auth + RLS:** Explicitly permitted by the prompt and saves 45+ minutes of auth/session boilerplate while still demonstrating HMAC-signed cookies and server-side authorization.

## Stretch Enhancements Implemented

After verifying all core requirements end-to-end, I implemented all five optional stretch enhancements in a way that stays reliable on Vercel serverless + Supabase Postgres:
- **Role-based sharing (`EDITOR` vs. `VIEWER`):** Added a `ShareRole` enum to `DocumentShare`, role selection/switching in `ShareModal`, read-only Tiptap mode with a "View only" banner for viewers, and server-side `403` enforcement in `PATCH /api/documents/[id]`.
- **Export to Markdown (`.md`) & PDF:** Added a pure Tiptap JSON → Markdown serializer (`src/lib/export.ts`, unit-tested) and print-optimized `@media print` CSS for clean PDF export.
- **Document version history (`DocumentVersion`):** Throttled automatic snapshots on save (at most once per minute) plus manual snapshots and one-click restore (which snapshots the current state before restoring so no work is lost).
- **Commenting (`DocumentComment`):** Slide-over comments drawer supporting posting, resolving/reopening, and deleting comments with role-aware permissions.
- **Real-time collaboration indicators (`DocumentPresence`):** Heartbeat-based presence (`POST /api/documents/[id]/presence` every 8s with a 20s TTL) showing live active collaborator avatars in the editor header without requiring a stateful WebSocket server.

## Intentionally Deprioritized

- True CRDT / operational-transform simultaneous character-level merging (Yjs + WebSocket server)
- Inline text-anchored comment ranges and suggestion mode tracked changes
- Full authentication (OAuth / password reset) and Row-Level Security policies
- File attachment storage (S3 / Supabase Storage)

## What I Would Build Next (2–4 Hours)

1. **Real authentication:** Replace the user-picker session with Supabase Auth while keeping the same `User` / `DocumentShare` authorization model.
2. **Real-time CRDT sync:** Integrate Yjs + Hocuspocus or Supabase Realtime Broadcast for simultaneous multi-cursor editing.
3. **Inline selection-anchored comments:** Anchor comments directly to Tiptap marks/ranges in the document body.
4. **End-to-end Playwright suite:** Automate full browser regression tests covering create → edit → reload → share (Editor & Viewer) → comments → history restore → export.
