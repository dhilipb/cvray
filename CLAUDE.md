# CVRay Agent Guide

You are running inside CVRay, a local-first CV and job-application workspace. Use this guide to manage profiles, job applications, tailored CVs, cover letters, ATS scoring, or modify CVRay itself.

## Quick Start (`cvray` CLI)

`bin/` is already on `PATH` inside CVRay's embedded terminal. Run `cvray` from any directory:

```bash
cvray context               # Active UI page, profileId, and jobId the user is viewing
cvray status                # Data dir, profile count, job status counts, recent apps
cvray help                  # Full CLI usage reference
```

Always start with `cvray context` when the user refers to "this CV", "this job", or "this profile".
`cvray context` also names the current page and lists relevant commands. `job get/update/duplicate`, `profile get/update`, `job create --profile` and all `cv` commands default to the active UI job/profile when the id is omitted. `--stdin` supplies a job description to `job create/update`.

### Base CV & Per-Job Workflow

1. **Profiles hold Base CVs** (`data/profiles/<id>.json`).
2. **Uploaded raw CVs** (PDFs, text, etc.) are always saved under `data/uploads/`. On upload, CVRay creates the profile and automatically hands the uploaded file path to the configured AI CLI dock so you can extract structured `CVData` JSON and persist it with `cvray cv set --profile <id> --stdin` (or `--file <cv.json>`).
3. **Job applications snapshot the Base CV**: `cvray job create` (and the UI) automatically copies `profile.parsedProfileJson` into the new job's `tweakedCvJson`, giving every application an independent editable CV with one-click reset back to Base CV.

### Key CLI Commands

```bash
# Workspace
cvray status [--json]
cvray context [--json]
cvray seed [--json]

# Profiles (Base CVs)
cvray profile list [--json]
cvray profile get <id> [--json]
cvray profile create --name <name> [--description <d>] [--email <e>] [--cv-file <path.json|txt>] [--json]
cvray profile update <id> [--name <n>] [--description <d>] [--email <e>] [--json]
cvray profile delete <id> [--json]

# Job Applications
cvray job list [--profile <id>] [--status <Saved|Applied|Interviewing|Offer|Rejected>] [--search <q>] [--json]
cvray job get <jobId> [--json]
cvray job create --profile <id> --company <c> --role <r> [--status <s>] [--url <u>] [--jd <text> | --jd-file <path>] [--notes <n>] [--json]
cvray job update <jobId> [--company <c>] [--role <r>] [--status <s>] [--url <u>] [--jd <text> | --jd-file <path>] [--notes <n>] [--json]
cvray job duplicate <jobId> [--json]
cvray job delete <jobId> [--json]

# CV, Cover Letter, Template & ATS (omit --job/--profile to target active UI context)
cvray cv get [--profile <id> | --job <id>] [--json]
cvray cv set [--profile <id> | --job <id>] (--file <path.json> | --stdin) [--json]
cvray cv mutate [--profile <id> | --job <id>] --tool <toolName> --args '<json>' [--json]
cvray cv tools [--json]
cvray cv ats [--job <jobId>] [--json]
cvray cv cover-letter [--profile <id> | --job <id>] [--set <text> | --file <path> | --stdin] [--json]
cvray cv template [--profile <id> | --job <id>] [--template <modern|minimalist|professional|creative>] [--theme <emerald|blue|violet|amber|rose|slate>] [--json]
cvray cv reset [--job <jobId>] [--json]
```

## Local Data Store & Live Reload

- All data is stored locally as plain JSON files under `data/`:
  - `data/profiles/<id>.json` — Base CV profiles (`StoredProfile`)
  - `data/jobs/<id>.json` — Job applications & per-job `tweakedCvJson` (`StoredJob`)
  - `data/uploads/` — Uploaded raw CV files (PDF, TXT, etc.) saved on every upload for automatic AI CLI handoff
  - `data/settings.json` — Global AI CLI setting (`claude`, `gemini`, `agy`, or `shell`) managed via `/api/settings` and the **Global AI Setting** dialog
  - `data/.context.json` — Active UI route, profile, and job synced from the browser
- Any edit to `data/` (via `cvray` CLI or direct file edit) triggers an automatic Server-Sent Events (SSE) refresh via `/api/events`, updating the open UI immediately.
- Prefer `cvray cv mutate` or `cvray cv set` over raw JSON edits so `parseCv` schema validation always runs.

## Modifying CVRay Itself

You can edit CVRay's own codebase directly with live reload:

- `src/app/` — Next.js App Router pages and API routes
- `src/components/` — MUI UI components, PDF templates (`src/components/cv/templates/`), and minimal right-side **AI** dock + **Global AI Setting** dialog (`src/components/terminal/`)
- `src/lib/store/` — Local JSON file store (`profiles`, `jobs`, `context`, `settings`, `sampleData`)
- `src/lib/cv/` — CV schema validation, incremental mutations, ATS keyword scoring, section ordering
- `src/cli/` & `bin/cvray` — Local `cvray` CLI
- `server.mjs` — Custom server (`pnpm dev` runs `node server.mjs`) hosting Next.js + `/ws/terminal` PTY WebSocket bridge

## Coding Conventions

- **UI:** Material UI (MUI) components only; clean flat surfaces with **no gradients**; never use native `alert()`.
- **File size:** Keep every file modular and **under 200 lines**.
- **Loops:** Always use `for` loops, **never** `.forEach`.
- **Exports:** Prefer named exports; avoid `export default` where possible.
- **Navigation comments:** Use separator comment blocks like `/* --------- Something --------- */`.
- **Types:** Keep shared types in `src/lib/types/`. Strict TypeScript: zero `any`, zero unused vars, zero deprecated APIs.
- **AI:** No in-app AI SDKs or API keys; all AI work runs through the embedded AI CLI dock.
- **Verification:** Run `pnpm check-all` (lint + type-check + prettier check) before finishing code changes.
