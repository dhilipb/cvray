# CVRay

A local-first Next.js workspace for managing Base CV profiles, per-job tailored CVs, cover letters, ATS keyword matching, and PDF exports—with an embedded terminal dock and CLI built for AI agents (Claude, Gemini, Agy) and power users.

## Architecture & Highlights

- **Zero-Setup Local Storage:** All profiles, job applications, uploaded CVs, global AI settings (`data/settings.json`), and active UI context live as plain JSON files under `data/`. No PostgreSQL, no OAuth, and no login gate.
- **Base CV -> Per-Job Tailoring:** Upload an initial CV (PDF/TXT) to create a Base Profile. Raw uploads are always saved in `data/uploads/`, parsed with Gemini when `GEMINI_API_KEY` is configured, or automatically handed off to the embedded AI CLI when `GEMINI_API_KEY` is missing or rejected. Every new job application automatically snapshots that Base CV into its own independent editable copy (`tweakedCvJson`), with one-click reset back to Base CV.
- **Embedded AI Terminal Dock:** Minimal right-side **AI** dock (`Cmd/Ctrl + J` to toggle) powered by xterm.js + `/ws/terminal` PTY bridge. Pick your preferred engine (**Claude**, **Gemini**, **Agy**, or **Shell**) in the **Global AI Setting** dialog (`data/settings.json`, `/api/settings`). `cvray` is automatically on `PATH`.
- **Live UI Sync (SSE):** Any change made via the `cvray` CLI or direct edits to `data/` streams through `/api/events` and refreshes the browser live.
- **PDF Preview & Export:** 4 clean `@react-pdf/renderer` templates (`modern`, `minimalist`, `professional`, `creative`) and 6 color themes (`emerald`, `blue`, `violet`, `amber`, `rose`, `slate`), with custom section order, visibility, headings, and custom sections.
- **ATS Keyword Scoring:** Instant keyword extraction and match scoring comparing any tailored CV against its job description.
- **Flat Material UI Design:** Clean, responsive MUI interface without heavy gradients or visual clutter.

## Tech Stack

- **Framework:** Next.js (App Router) + custom Node server (`server.mjs`) hosting Next.js and the `/ws/terminal` WebSocket PTY bridge
- **Storage:** Local atomic JSON store (`data/profiles/*.json`, `data/jobs/*.json`, `data/uploads/`, `data/settings.json`)
- **UI & Terminal:** Material UI (MUI), `@xterm/xterm`
- **PDF Rendering:** `@react-pdf/renderer`
- **AI:** Google Gemini (`@ai-sdk/google`) via Vercel AI SDK (optional, for in-app CV parsing)
- **Language:** TypeScript (strict ESLint, deprecation checks, Prettier)

## Getting Started

1. Install dependencies:

```bash
pnpm install
```

2. (Optional) Configure environment variables if you want in-app Gemini CV parsing:

```bash
cp .env.example .env
# Set GEMINI_API_KEY in .env
```

3. Start the workspace:

```bash
pnpm dev
```

4. Open [http://localhost:3344](http://localhost:3344). No database or sign-in required.

5. Optional: seed a sample profile and job application from the CLI:

```bash
./bin/cvray seed
```

## Embedded AI Dock

Press **`Cmd + J`** (macOS) or **`Ctrl + J`** (Windows/Linux) on any page to open or collapse the right-side **AI** dock.

- The dock header stays minimal (**AI** title + active engine badge + quick actions). Click the engine badge or gear icon to open the **Global AI Setting** dialog (`data/settings.json`, `/api/settings`) and pick **Claude**, **Gemini**, **Agy**, or **Shell**.
- `bin/` is preloaded on `PATH`, so `cvray` works immediately without `./bin/`.
- When you upload a Base CV without a working `GEMINI_API_KEY`, CVRay saves the raw file under `data/uploads/` and automatically hands the file path to your configured AI CLI to parse and save via `cvray cv set`.
- The browser syncs your current page, profile, and job to `data/.context.json` so agents running `cvray context` immediately know what you are viewing.

## `cvray` CLI Reference

Invoke via `cvray` inside the embedded terminal, or `./bin/cvray` from any shell directory. All commands support `--json` for structured output.

### Workspace

```bash
cvray status [--json]
cvray context [--json]
cvray seed [--json]
```

### Profiles (Base CVs)

```bash
cvray profile list [--json]
cvray profile get <id> [--json]
cvray profile create --name <name> [--description <desc>] [--email <email>] [--cv-file <path.json|txt>] [--json]
cvray profile update <id> [--name <name>] [--description <desc>] [--email <email>] [--json]
cvray profile delete <id> [--json]
```

### Job Applications

```bash
cvray job list [--profile <profileId>] [--status <Saved|Applied|Interviewing|Offer|Rejected>] [--search <q>] [--json]
cvray job get <jobId> [--json]
cvray job create --profile <profileId> --company <c> --role <r> [--status <s>] [--url <u>] [--jd <text> | --jd-file <path>] [--notes <n>] [--json]
cvray job update <jobId> [--company <c>] [--role <r>] [--status <s>] [--url <u>] [--jd <text> | --jd-file <path>] [--notes <n>] [--json]
cvray job duplicate <jobId> [--json]
cvray job delete <jobId> [--json]
```

### CV, Cover Letter, Template & ATS

Omit `--profile` and `--job` to automatically target the active job/profile open in the UI.

```bash
cvray cv get [--profile <id> | --job <id>] [--json]
cvray cv set [--profile <id> | --job <id>] (--file <path.json> | --stdin) [--json]
cvray cv mutate [--profile <id> | --job <id>] --tool <toolName> --args '<json>' [--json]
cvray cv tools [--json]
cvray cv ats [--job <jobId>] [--json]
cvray cv cover-letter [--profile <id> | --job <id>] [--set <text> | --file <path> | --stdin] [--json]
cvray cv template [--profile <id> | --job <id>] [--template <modern|minimalist|professional|creative>] [--theme <emerald|blue|violet|amber|rose|slate>] [--json]
cvray cv reset [--job <jobId>] [--json]
```

## Development Scripts

- `pnpm dev` — Run `node server.mjs` (Next.js dev server + `/ws/terminal` PTY bridge on port `3344`)
- `pnpm build` — Build production bundle
- `pnpm start` — Run production server
- `pnpm lint` — Run Next.js ESLint checks
- `pnpm type-check` — Run TypeScript type check (`tsc --noEmit`)
- `pnpm format` — Format codebase with Prettier
- `pnpm format:check` — Verify Prettier formatting
- `pnpm check-all` — Run `lint`, `type-check`, and `format:check` (enforced by Husky pre-commit hook)

## Project Structure

- `bin/cvray` — Executable CLI wrapper (symlink-safe, directory-independent)
- `src/cli/` — CLI parser (`args.ts`) and modular command handlers (`commands/`)
- `src/app/` — Next.js App Router pages and API routes
- `src/components/cv/templates/` — PDF templates, color themes, and shared PDF render helpers
- `src/components/terminal/` — Minimal right-side **AI** xterm dock, **Global AI Setting** dialog, and `TerminalContext` (SSE + active UI context)
- `src/lib/store/` — Local atomic JSON persistence (`profiles`, `jobs`, `context`, `settings`, `sampleData`)
- `src/lib/cv/` — CV Zod validation (`parseCv`), incremental mutations (`applyCvMutation`), ATS scoring (`computeAtsMatch`), and section layout helpers
- `data/` — Local workspace storage (`profiles/`, `jobs/`, `uploads/`, `settings.json`, `.context.json`)
- `CLAUDE.md` & `.gemini/GEMINI.md` — Agent guides for working inside CVRay
