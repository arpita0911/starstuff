# Starstuff

A private daily astronomy puzzle app with five games. The question bank is staged: the eventual target is 100 records per game, as set out in `docs/STAGED_CONTENT_PLAN.md`, which overrides the original 200-per-game plan in `docs/spec/`. See `docs/spec/START_HERE.md` for the full plan, and `CLAUDE.md` for working rules.

## Working status

| Game | Status |
|---|---|
| Cosmic Mystery | Complete: 100 / 100 (cm-0001..cm-0100) |
| Name That Space | 20 / 100 (nts-0001..nts-0020, with 20 images) |
| Fact or Fiction | 20 / 100 (fof-0001..fof-0020) |
| Event Horizon | 20 / 100 (et-0001..et-0020) |
| Starspell | 20 / 100 (ss-0001..ss-0020; frozen dictionary guesses-v1) |

Pack `initial-v1` (180 records) is reviewed and engineering-ready; the full bank (500) is not. For the details, see `docs/QUESTION_BANK_HANDOFF.md`, `content/progress.json` and `docs/CONTENT_AUDIT.md`.

**Backend (Phase 1): complete and locally verified, not deployed.** It covers Supabase schema and RLS, independent per-game schedules, the `game-api` and `send-reminders` Edge Functions, and admin scripts. See `docs/PHASE_1_HANDOFF.md`, `docs/ARCHITECTURE.md`, `docs/API.md` and `docs/DEPLOYMENT.md`.

**Frontend (Phase 2): implemented and verified locally against the real backend, not deployed.** It is an installable React PWA with the five games, offline play and sync, a calendar, the Cosmic Journal, stats, settings and opt-in reminders. See `docs/PHASE_2_REPORT.md` for what was verified and what still needs a hosted environment. The mobile UI refinement of 2026-12-22 (new dashboard, Reveal answer in every game, correct-answer streaks, the Stats view and the Journal carousel) is described in `docs/PHASE_2_REFINEMENT_REPORT.md`. Current screenshots are in `docs/screenshots/refinement/` (the originals stay in `docs/screenshots/phase-2/`).

## Play it locally

```sh
eval "$(fnm env --shell bash)"       # this machine: Node 22 via fnm
npm run db:setup                     # once
npm run dev:stack                    # terminal 1: real game-api on embedded PostgreSQL, emulated Auth, port 54321
npm run dev                          # terminal 2: http://127.0.0.1:5173
```

To point the dev server at the local stack, create `.env.development.local` (never commit it):

```
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_PUBLISHABLE_KEY=local-dev-publishable-key
```

`npm run dev:stack` keeps its `starstuff_dev` database between runs and applies any newer migration on start (for example `202612220005_reveal_answer.sql`), so local progress survives an upgrade. Restart it after pulling backend changes.

Sign in as `owner@starstuff.test`. The password is `STARSTUFF_DEV_OWNER_PASSWORD` if set, otherwise the local-only default `local-dev-only-password`. The account exists only in the throwaway local database.

## Setup

```sh
# Node 22 (see .nvmrc)
npm ci
```

## Commands

| Command | What it does |
|---|---|
| `npm run content:validate -- --pack <pack> --game <gameId> --batch N` | Validates one draft batch (it must be declared for that pack in `content/content-targets.json`) against all other passed batches, and records a checkpoint in `content/progress.json` |
| `npm run content:validate -- --pack <pack> --game <gameId>` | Validates one assembled game file against the pack's declared batches |
| `npm run content:validate -- --pack <pack> [--mark-reviewed]` | Validates the whole pack, including media and the dictionary; `--mark-reviewed` marks the manifest reviewed only if everything passes |
| `npm run content:assemble -- --pack <pack> --game <gameId>` | Assembles the pack's passed batches into its game file |
| `npm run content:audit -- --pack initial-v1` | Writes `content/audit-summary.json` and the generated block of `docs/CONTENT_AUDIT.md` |
| `npm run content:prepare-media` / `npm run content:media` | Image preparation and checks (for Name That Space) |
| `npm run content:wordlist -- --pack initial-v1` | Verifies the frozen Starspell guess list `guesses-v1` against its lock, and refuses any change |
| `npm test` | Runs the Vitest unit tests (fixtures only) |
| `npm run typecheck` | TypeScript 7 native, strict, no emit (root, app, service worker and E2E projects) |
| `npm run lint` | ESLint (typescript-eslint) |
| `npm run check` | lint + typecheck + unit + content validate/media |
| `npm run dev` / `npm run dev:stack` | Vite dev server / local backend stack (dev and tests only) |
| `npm run build` | typecheck, then the production PWA build into `dist/` |
| `npm run test:e2e` | Playwright against the real backend handlers and the production build (Chromium and WebKit) |
| `npm run test:all` | Every gate: check, test:db, test:integration, check:edge, test:edge, build, test:e2e |
| `npm run icons:generate` | Regenerates the original app icons in `public/icons/` |
| `npm run db:setup` | Once: downloads pinned pgTAP 1.3.3 (sha256-verified) into `.local/` |
| `npm run test:db` | pgTAP suites on embedded PostgreSQL 17 (no Docker) |
| `npm run test:integration` | Real bank + Edge handlers on embedded PostgreSQL 17 |
| `npm run check:edge` / `npm run test:edge` | `deno check` / Deno smoke tests of the Edge Functions |
| `npm run db:local` | Long-running local DB `starstuff_dev` (127.0.0.1:54339) |
| `npm run content:import -- --pack <id> [--dry-run] [--db-url URL] [--remote --confirm]` | Validates, then atomically imports a reviewed pack |
| `npm run owner:provision -- --email EMAIL` | Creates/binds the single owner (needs a running Supabase) |
| `npm run reminders:keys` | Generates VAPID keys into `.env.functions.local` |
| `npm run supabase:start` / `supabase:stop` / `db:reset` / `functions:serve` / `test:db:docker` | Docker-based local Supabase (not verified on this machine) |

## Research helpers (Stage 0)

These scripts in `scripts/research/` support drafting. They write only under `content/drafts/<pack>/<game>/work/`, and each `cache/` folder is git-ignored. The steps below are for Cosmic Mystery. For the other four games, use `build-batch.ts --game <gameId> --batch N [--write]` in place of the mystery builder. Use `nasa-images.ts` to find and register Name That Space images, and `extract-scowl.ts` for the dictionary export documented in `content/licenses/wordlist-source.json`.

1. `npx tsx scripts/research/plan-mystery.ts` deals `work/plan-input.json` into a 200-slot topic and difficulty plan (`work/topic-plan.json` and `work/topic-plan.md`).
2. `npx tsx scripts/research/fetch-source.ts --game-dir cosmic-mystery key=https://...` fetches a source page and caches its main text as `work/cache/<key>.txt`. The source registry is `work/sources.json`.
   - Add `--grep key "phrase"` to search a cached page.
3. Write `work/authoring/batch-NN.ts` with 20 compact drafts. Each evidence item lists anchor phrases that must appear in the cached source text.
4. `npx tsx scripts/research/build-mystery-batch.ts --batch N` checks the anchors and the schemas.
   - Add `--write` to save `batch-NN.json` and rebuild `content/evidence/source-ledger.jsonl`.
5. Run batch validation (see above), then do the semantic review and record it in `docs/CONTENT_AUDIT.md`.
