# CVRay Architecture & Agent Reference

## Architecture Overview

CVRay is a local-first Next.js workspace for managing Base CV profiles, per-job tailored CVs, cover letters, ATS keyword matching, and PDF exports—paired with an embedded terminal dock for AI coding agents (Claude, Gemini, Agy, or Shell).

- **Local File Store (`data/`):** Zero database or auth setup required. No NextAuth, no OAuth, no landing/login gate. Root `/` routes directly into the workspace.
  - `data/profiles/*.json` — Base CV profiles (`StoredProfile`).
  - `data/jobs/*.json` — Job applications (`StoredJob`), each snapshotting its Base CV into `tweakedCvJson` on creation so every application has an independent editable CV.
  - `data/uploads/` — Uploaded raw CV files (PDF, TXT, etc.) saved on every upload, with automatic AI CLI handoff when `GEMINI_API_KEY` is missing or rejected.
  - `data/settings.json` — Global AI CLI engine selection (`claude`, `gemini`, `agy`, or `shell`) persisted via `/api/settings`.
  - `data/.context.json` — Active UI page, `profileId`, and `jobId` synced from the browser.
- **Live SSE Sync:** File writes under `data/` emit change events over `/api/events`, refreshing the UI automatically whenever `cvray` CLI or an agent modifies data.
- **Embedded AI Dock:** A minimal resizable right-side **AI** xterm.js panel (`Cmd/Ctrl + J` to toggle) backed by `pnpm dev` (`node server.mjs` running Next.js + `/ws/terminal` PTY bridge). The engine (**Claude**, **Gemini**, **Agy**, or **Shell**) is configured via the **Global AI Setting** dialog (`data/settings.json`, `/api/settings`) instead of multiple header tabs. `bin/` is automatically on `PATH` so `cvray` works immediately.

## `cvray` CLI

Entrypoint: `bin/cvray` -> `src/cli/index.ts`. Reuses `@/lib/store`, `@/lib/cv/mutations`, `@/lib/cv/ats`, and `@/lib/cv/sections` directly.

- `cvray context [--json]` — Inspect what profile/job the user is currently viewing.
- `cvray status [--json]` — Workspace summary (counts by status, recent apps, active UI context).
- `cvray seed [--json]` — Seed a sample profile and job application.
- `cvray profile list|get|create|update|delete` — Manage Base CV profiles (`--cv-file` supports `.json` CVData or raw `.txt`).
- `cvray job list|get|create|update|duplicate|delete` — Manage applications (`create` snapshots Base CV into `tweakedCvJson`).
- `cvray cv get|set|mutate|tools|ats|cover-letter|template|reset` — Inspect, validate, incrementally mutate, score ATS match, edit cover letters, switch PDF template/theme, or reset a job CV back to its Base CV.

## UI / UX & PDF Engine

- **Material UI (MUI):** Core UI component library with a clean, flat, **no-gradient** design system. Never use native `alert()`.
- **Grid Layouts:** Standard MUI `<Grid size={{ xs: 12, md: 6 }}>`.
- **PDF Generation (`@react-pdf/renderer`):** 4 customizable templates (`modern`, `minimalist`, `professional`, `creative`) and 6 color themes (`emerald`, `blue`, `violet`, `amber`, `rose`, `slate`) in `src/components/cv/templates/`.
- **Dynamic Sections:** Section ordering (`sectionsOrder`), visibility (`hiddenSections`), custom headings (`sectionLabels`), custom sections (`customSections`), and experience page breaks (`break`).
- **ATS Matching (`src/lib/cv/ats.ts`):** Local keyword extraction and match scoring against job descriptions.
- **In-App AI:** Uses Google Gemini (`@ai-sdk/google`) via Vercel AI SDK (`GEMINI_API_KEY`) for multi-modal CV parsing.

## Key Directories

- `bin/cvray` — Executable bash wrapper for the CLI (symlink-safe, works from any directory).
- `src/cli/` — Zero-dependency arg parser (`args.ts`) and modular command handlers (`commands/`).
- `src/lib/store/` — Local atomic JSON storage (`fsUtils`, `profiles`, `jobs`, `context`, `settings`, `sampleData`).
- `src/lib/cv/` — `mutations.ts` (`parseCv`, `applyCvMutation`), `ats.ts`, `sections.ts`, `mutation-schemas.ts`.
- `src/lib/types/` — Shared TypeScript interfaces (`cv.ts`, `profile.ts`).
- `src/components/terminal/` — Minimal right-side **AI** xterm dock, **Global AI Setting** dialog, and `TerminalContext` (SSE + active context + settings sync).
- `src/components/cv/templates/` — PDF templates, `themes.ts`, and `constants.tsx`.
- `server.mjs` — Custom server (`pnpm dev` runs `node server.mjs`) combining Next.js with the `/ws/terminal` PTY WebSocket bridge.

## Coding Standards

- **Self-Updating Docs:** Update `README.md`, `CLAUDE.md`, and `.gemini/GEMINI.md` whenever significant architectural or feature changes land.
- **Modularity & Size:** Keep every file modular and strictly **under 200 lines**.
- **Loops:** Always use `for` loops; **never** `.forEach`.
- **Exports:** Prefer named exports; avoid `export default` where possible.
- **Comments:** Add separator comment blocks `/* --------- Something --------- */` for major sections.
- **Type Safety:** Strict TypeScript — zero `any`, zero unused vars, zero deprecated APIs. Keep types in dedicated files.
- **Verification:** Run `pnpm check-all` (ESLint + `tsc --noEmit` + Prettier check).
