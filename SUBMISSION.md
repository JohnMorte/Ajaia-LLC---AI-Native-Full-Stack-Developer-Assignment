# Submission — Ajaia LLC AI-Native Full Stack Developer Assignment

## Links
- **Live Deployment URL:** https://ajaia-llc-ai-native-full-stack-deve-hazel.vercel.app/
- **GitHub Repository URL:** https://github.com/JohnMorte/Ajaia-LLC---AI-Native-Full-Stack-Developer-Assignment
- **Walkthrough Video URL:** https://drive.google.com/file/d/1QUCQpqpjr4YYqIhJhwiKNaSbjo0k-yog/view?usp=sharing
- **Google Drive Folder URL:** https://drive.google.com/drive/folders/12FBF4CePxtdFSLt3HCg63Zbd95vtVjGu

## Included Deliverables
- **Source code:** Full Next.js + TypeScript + Prisma + Supabase application (`src/`, `prisma/`, `tests/`, config files)
- **`README.md`:** Local setup, environment variables, supported file types, seeded test accounts, and deployment instructions
- **`ARCHITECTURE.md`:** Architecture overview, prioritization, tradeoffs, intentionally deprioritized features, and next steps
- **`AI_WORKFLOW.md`:** AI tools used, where AI accelerated delivery, decisions changed/rejected, and verification steps
- **`SUBMISSION.md`:** This summary document
- **`VIDEO_URL.txt`:** Walkthrough video link

## Test Accounts (for Reviewing Sharing)
No password is required—select a user on the sign-in screen or switch users via the top-right dropdown:
- **Alice Johnson** (`alice@ajaia.test`) — Owns *"Welcome to Ajaia Docs"* (pre-shared with Bob)
- **Bob Smith** (`bob@ajaia.test`) — Has shared edit access to *"Welcome to Ajaia Docs"*
- **Carol Lee** (`carol@ajaia.test`) — No access to Alice's document initially; use to test access denial and sharing

## Status Summary
- **Working end-to-end:**
  - Create, rename, edit, delete, and reopen rich-text documents (Bold, Italic, Underline, H1–H3, Normal text, Bulleted/Numbered lists, Undo/Redo)
  - Autosave (debounced) + manual Save with clear status indicator and persistence in Supabase Postgres
  - File upload/import for `.txt`, `.md`, and `.docx` (max 2 MB) with validation and error handling
  - Sharing by email or quick-pick with **role-based permissions (`Editor` vs. `Viewer`)**, live role updates, access revocation, Owned vs. Shared tabs, and server-side access enforcement
  - **Optional stretch features implemented:**
    - Role-based sharing permissions (`Editor` vs. `Viewer`)
    - Export to Markdown (`.md`) and Print / Save as PDF
    - Document version history (auto-snapshots, manual snapshots, one-click restore)
    - Document comments (post, resolve/reopen, delete)
    - Live collaboration presence indicators (active collaborator avatars via serverless heartbeat)
  - Automated Vitest unit test suite (14 passing tests across 5 suites)
- **Intentionally scoped out:**
  - Simultaneous CRDT multi-cursor text merging (Yjs/WebSockets), selection-anchored suggestion mode, and full OAuth/password auth
- **What I would build next (2–4 hours):**
  - Supabase Auth integration, Yjs real-time CRDT syncing, selection-anchored comments, and Playwright E2E tests
