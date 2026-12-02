# Ajaia Docs

A lightweight collaborative document editor inspired by Google Docs, built with **Next.js (App Router)**, **TypeScript**, **Tiptap**, **Prisma**, and **Supabase Postgres**.

## Core Capabilities

- **Document creation & editing:** Create, rename, edit, delete, and reopen documents. Rich-text formatting supports **Bold**, *Italic*, <u>Underline</u>, Headings (H1–H3), Normal text, Bulleted lists, Numbered lists, Undo/Redo, debounced autosave, and manual save.
- **File import:** Upload a `.txt`, `.md`, or `.docx` file (max **2 MB**) to convert it into a new editable document.
  - `.txt`: plain text converted to HTML paragraphs (special characters escaped).
  - `.md`: parsed with `marked` (GFM enabled; raw HTML blocks escaped).
  - `.docx`: parsed on the server with `mammoth`.
  - Unsupported file types, empty files, and oversized files are rejected with clear error messages.
- **Sharing & role-based access control:** Every document has one owner. Owners can share a document by email (or quick-pick a seeded account) as **Can edit (`EDITOR`)** or **Can view (`VIEWER`)**, change roles, or revoke access at any time. Viewers get a read-only editor with an explicit banner, and `PATCH /api/documents/[id]` rejects edits with `403`. The dashboard clearly separates **Owned by me** and **Shared with me**.
- **Export to Markdown & PDF:** Any authorized user (owner, editor, or viewer) can download a document as `.md` or print/save it as a clean PDF via the editor header.
- **Document version history:** Automatic throttled snapshots on edits (every minute) plus manual snapshot saving and one-click restore (with safety snapshot before restoring).
- **Comments:** Slide-over comments drawer where owners, editors, and viewers can post feedback, resolve/reopen threads, and delete comments.
- **Live presence indicators:** Serverless-friendly heartbeat presence (`DocumentPresence`) displays active collaborator avatars with a live indicator in the editor header.
- **Persistence:** Documents are stored in Supabase Postgres (`Document.content` as JSONB for lossless Tiptap round-tripping) along with `User` and `DocumentShare` records.

## Seeded Accounts (for Reviewing Sharing)

To keep authentication lightweight and make sharing flows easy to test without sign-up friction, the app uses a signed HTTP-only cookie with three seeded accounts:

| User | Email | Seeded State |
| --- | --- | --- |
| Alice Johnson | `alice@ajaia.test` | Owns **"Welcome to Ajaia Docs"** (shared with Bob) |
| Bob Smith | `bob@ajaia.test` | Sees **"Welcome to Ajaia Docs"** under **Shared with me** |
| Carol Lee | `carol@ajaia.test` | Does **not** have access to Alice's document (can be used to verify access denial and grant access) |

Use the **Signed in as** switcher in the top-right header to switch between users at any time.

## Local Setup & Run Instructions

### Prerequisites
- Node.js 20+
- A PostgreSQL database (configured for Supabase Postgres by default)

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and fill in your Supabase database password and a random `SESSION_SECRET` (at least 16 characters):

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL`: Supabase transaction-mode pooler URL (port `6543`, with `?pgbouncer=true&connection_limit=5`)
- `DIRECT_URL`: Supabase session-mode pooler URL (port `5432`, used by Prisma schema commands)
- `SESSION_SECRET`: Random string (16+ chars) used to HMAC-sign the session cookie

### 3. Push schema and seed data
```bash
npm run db:push
npm run db:seed
```

### 4. Start the development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### 5. Run automated tests
```bash
npm test
```

## Deployment (Vercel + Supabase)

1. Push the repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Add `DATABASE_URL`, `DIRECT_URL`, and `SESSION_SECRET` under **Project Settings → Environment Variables**.
4. Deploy (`npm run build` runs `prisma generate && next build`).
5. Ensure `npm run db:push` and `npm run db:seed` have been run once against the target Supabase database.

> **Note on Supabase Free Tier:** Free Supabase projects pause after 7 days of inactivity. If the live deployment returns a database connection error after being idle, unpause the project in the Supabase dashboard.

## Project Structure

- `prisma/schema.prisma` — `User`, `Document`, and `DocumentShare` models
- `prisma/seed.ts` — Idempotent seed script for Alice, Bob, Carol, and a welcome document
- `src/lib/` — Pure business logic (`access.ts`, `import.ts`, `session.ts`, `validation.ts`) and DB helpers (`prisma.ts`, `auth.ts`, `documents.ts`, `http.ts`)
- `src/app/api/` — REST endpoints for session, documents CRUD, sharing, and file import
- `src/components/` — `LoginPicker`, `UserSwitcher`, `DashboardClient`, `DocumentEditor`, `ShareModal`
- `tests/` — Vitest unit tests covering access control, file import/sanitization, and signed session tokens
