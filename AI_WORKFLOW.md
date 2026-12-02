# AI-Native Workflow Note

## Tools Used
- **Antigravity IDE (agentic coding assistant)** with browser automation for reviewing the assignment prompt, inspecting the Supabase project connection details, scaffolding the full-stack Next.js + Prisma + Tiptap codebase, and running tests/builds.

## Where AI Materially Sped Up Work
- **Project scaffolding & boilerplate:** Setting up Next.js 15 App Router, Tailwind v4, Prisma schema, Zod validation schemas, and REST API routes in minutes rather than spending an hour on wiring.
- **File conversion pipeline:** Implementing `.txt`, `.md` (`marked`), and `.docx` (`mammoth`) parsing with consistent validation, size limits, and error classes.
- **Pure-function testability:** Extracting access control (`src/lib/access.ts`), file import (`src/lib/import.ts`), and HMAC cookie signing (`src/lib/session.ts`) into isolated modules and generating focused Vitest suites for each.

## What Was Changed or Rejected from AI Suggestions
- **Database & Auth scope:** Initially considered Neon Postgres and full Supabase Auth + RLS. I opted for **Supabase Postgres** with **Prisma** and kept authentication as a **signed-cookie seeded user picker** so reviewers can test sharing immediately without sign-up friction and the build stays within the timebox.
- **Supabase MCP setup:** Rather than spending time troubleshooting IDE-level MCP OAuth during a tight countdown, I bypassed the optional MCP integration and connected directly via Prisma + Supabase connection strings (`DATABASE_URL` with `connection_limit=1` for Vercel serverless + `DIRECT_URL` for schema push).
- **Security hardening on imports:** Ensured raw HTML inside uploaded `.md` and `.txt` files is explicitly escaped rather than trusting default Markdown HTML passthrough, and relied on Tiptap's schema as an allow-list.
- **UTF-8 BOM in `.env`:** Caught and stripped a UTF-8 BOM introduced when editing `.env` on Windows PowerShell so Prisma and Next.js load environment variables cleanly.

## How Correctness, UX Quality, and Reliability Were Verified
- **Automated tests (`npm test`):** 14 unit tests across 5 suites verifying owner/editor/viewer/unauthorized access rules, share-target validation, file extension/size/empty checks, HTML escaping on `.txt`/`.md` imports, Markdown export, presence TTL / snapshot throttling, and HMAC token tamper detection.
- **Type-checking & production build (`npm run build`):** Verified strict TypeScript compilation, Prisma Client generation, and Next.js production bundling.
- **Database sync & seeding:** Ran `prisma db push` and `npm run db:seed` against the live Supabase Postgres instance.
- **Live Vercel debugging & load testing:** During live testing on Vercel, rapid typing overlapped with presence heartbeats and surfaced Prisma `P2024` connection-pool timeouts (`connection_limit=1` on Fluid Compute). Inspecting Vercel Runtime Logs confirmed the exact root cause; I bumped the runtime PgBouncer pool limit to `5`, serialized in-flight autosaves, made version snapshots non-blocking, and switched presence to a sequential 20-second heartbeat—eliminating all `500` errors on production.
- **Manual end-to-end walkthrough:** Verified document creation, rich-text formatting persistence across page reloads, file upload (`.txt`, `.md`, `.docx`, plus invalid file rejection), cross-user role-based sharing (`Editor` vs `Viewer`), comments, version history restore, presence, and Markdown/PDF export.
