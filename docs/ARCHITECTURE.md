# Starstuff architecture (Phase 1 backend)

This document describes the backend as built. It follows `docs/spec/STARSTUFF_MASTER_SPECIFICATION.md`, with one difference: the owner's staged-content plan (`docs/STAGED_CONTENT_PLAN.md`) replaces the master's equal-pool scheduling (§9) with **independent per-game pools**. Nothing under `docs/spec/` was changed.

## Overview

```mermaid
flowchart LR
  subgraph Browser["Phase 2 PWA (not built yet)"]
    UI[Routes and UI] --> ENG[Shared engine<br/>_shared/domain]
    UI --> IDB[(IndexedDB<br/>attempts + outbox)]
  end
  UI -- "POST game-api<br/>Bearer access token" --> GA[game-api<br/>Edge Function]
  GA -- "auth.getUser(token)" --> AUTH[Supabase Auth]
  GA -- "service-role RPC" --> DB[(Postgres<br/>RLS on, no client grants)]
  GA --> ENG2[Shared engine<br/>replay + validation]
  CRON[Supabase Cron<br/>13:30 UTC] -- "x-cron-secret" --> SR[send-reminders<br/>Edge Function]
  SR -- "service-role RPC" --> DB
  SR -- "VAPID Web Push" --> PUSH[Browser push services]
  CLI[Admin CLI<br/>content:import, owner:provision] -- "service role" --> DB
  CLI --> AUTH
```

## Components

| Part | Where | Role |
|---|---|---|
| Shared domain | `supabase/functions/_shared/domain/` | Pure TypeScript used by the Edge Functions, the scripts and, later, the browser: types, Zod schemas, answer normalization, IST dates, the game engine (`replay`), Starspell evaluation, statistics, streaks, the journal and the API contracts. No clocks, no I/O. |
| SQL | `supabase/migrations/2026122100{01..04}_*.sql` | Schema, immutability triggers, owner singleton, pack import, per-game scheduling, attempt merge, read RPCs, push subscriptions and reminder claims. |
| game-api | `supabase/functions/game-api/` | `index.ts` wires production ports (supabase-js); `handlers.ts` is a portable `Request → Response` pipeline with the seven actions. |
| send-reminders | `supabase/functions/send-reminders/` | `index.ts` wires web-push; `deliver.ts` is the portable pipeline. |
| Ports | `_shared/database.ts`, `_shared/supabase.ts` | `Rpc(name, args)` and `GetUserId(token)`. Production binds them to supabase-js. Tests bind them to a pg connection running `SET ROLE service_role` and calling the same SQL functions. |
| Admin scripts | `scripts/import-pack.ts`, `provision-owner.ts`, `generate-vapid-keys.ts` | Local-first; hosted targets need `--remote --confirm`. |
| Test harness | `scripts/dev/` | Docker-free PostgreSQL 17 (`embedded-postgres`), a test-only Supabase shim (roles, `auth.users`, default grants), pinned pgTAP 1.3.3, and a TAP runner. |

## Security boundaries

- **One owner.** `owner_profile` is a singleton bound to one Auth user by `provision_owner` (admin only). Public sign-up is disabled in `supabase/config.jsonc`.
- **No direct client data access.**
  - Every public table has RLS enabled and no policies.
  - `anon` and `authenticated` have no table privileges and cannot execute any Starstuff function (verified by pgTAP).
  - All data access goes through the Edge Functions using the service role.
- **Token check.**
  - `verify_jwt = false` for both functions, as configured in `config.jsonc`.
  - `game-api` validates every bearer token with `auth.getUser(token)` and never decodes JWTs locally.
  - It passes only that user id to SQL, and every RPC re-checks it against the owner (`NOT_OWNER`).
  - `send-reminders` requires `x-cron-secret`, compared in constant time before any database access.
- **No client-supplied outcomes.**
  - A sync snapshot carries only actions.
  - The server replays them with the shared engine against the question actually scheduled for that date and game, then computes `result` itself.
- **Functions.** All are `SECURITY INVOKER` with `search_path = ''`, use fully qualified names, and raise typed errors (`STARSTUFF:<CODE>: …`). Unknown errors reach clients only as `INTERNAL` with no details.
- **HTTP.**
  - CORS uses an exact-origin allow-list.
  - Bodies are POST JSON of at most 64 KiB, with `Cache-Control: no-store` and `Vary: Origin`.
  - Validation messages name paths, never submitted values.
  - Logs hold action, status, duration and error code only: no tokens, guesses or subscriptions.
- **Push.** Endpoints must belong to known browser push services (FCM, Apple, Mozilla, WNS). This is checked in TypeScript and again by a CHECK constraint, so the reminder sender can't be pointed at arbitrary URLs.

## Data model

| Table | Key | Notes |
|---|---|---|
| `owner_profile` | singleton | `owner_id` → `auth.users`; `launch_date` set on the first `ensure_schedule`. |
| `content_packs` | `id` | Reviewed manifest; immutable. |
| `questions` | `id` | Full reviewed record in `payload`, plus `content_hash` (SHA-256 of canonical JSON). Immutable. CHECKs tie the id prefix to the game and the payload to the row. |
| `challenge_schedule` | (owner, date, game) | `question_id`, persisted `option_order` (MCQ only), per-game `cycle_number`. Immutable. |
| `game_attempts` | (owner, date, game) | `revision`, `last_mutation_id`, `actions` (1–10), server-computed `result` or null. FK to the scheduled question. |
| `push_subscriptions` | id; unique endpoint; unique (owner, device) | At most 10 per owner. |
| `reminder_deliveries` | (subscription, date) | At-most-once claim, pruned after 90 days. |

There are no score, points or streak columns. Streaks, stats, the calendar and the journal are derived from activity by `statistics.ts`.

Outcomes are `won`, `lost` and `revealed` (Reveal answer, 2026-12-22). A streak counts consecutive IST days whose challenge was answered correctly on the day; a wrong guess, a revealed answer or a missed day breaks it, an unfinished today keeps yesterday's streak, and an archive completion never restores one. Accuracy is correct ÷ completed, pooled across games for "All games". Because nothing is stored, existing history is re-read under these rules without changing any attempt.

## Scheduling (staged override of master §9)

Each game is scheduled independently by `ensure_schedule(owner, through)`. That function serializes per owner with an advisory lock and a row lock.

1. **Launch.**
   - The first call sets `launch_date` to IST today.
   - It is refused with `CONTENT_NOT_READY` while any game has no reviewed questions.
   - Pools may be any size; Cosmic Mystery's 100 are never limited by the smaller games.
2. **Unseen cycle.**
   - When a game has questions never assigned to the owner, all of them are appended after that game's last scheduled date as one new cycle.
   - They are ordered by `SHA-256("starstuff-schedule-v1|owner|cycle|game|questionId")`, ties broken by id.
   - So there are no repeats until the pool is exhausted.
3. **Reshuffle.**
   - When nothing is unseen, a new cycle over the whole pool uses the same hash order.
   - If its first question equals the previous day's, the first two swap.
   - This cycle is committed **one day at a time**, only up to the requested date (at most today + 13).
4. **Extension packs.**
   - Their new questions are "unseen", so they take over from the next unassigned day.
   - That day is at most 14 days after import, because the window is already committed.
   - Nothing already scheduled changes.
5. **Window.**
   - Bootstrap ensures dates through IST today + 13, giving 70 assignments for offline use.
   - The archive (`get_date`) serves launch through today.
   - Rows are never updated or deleted, so downloaded offline assignments stay valid forever.
6. **MCQ option order.** Each option is ranked by `SHA-256("starstuff-options-v1|date|game|questionId|optionId")`, ascending. The order is persisted per row.

The day changes at 00:00 Asia/Kolkata (18:30 UTC). SQL derives "today" from `now()` inside a single transaction, so each RPC is internally consistent across midnight. There is no midnight job.

## Attempts and sync

- Clients send whole snapshots: `baseRevision`, `mutationId` and actions.
- `game-api` checks each item before calling `merge_attempt`:
  1. The item must be scheduled, and its question must match.
  2. Action times must be at most serverNow + 5 min.
  3. Action IST dates must be no later than today; otherwise the response is a retryable `TEMPORARILY_UNAVAILABLE`.
  4. The actions must replay validly.
- `merge_attempt` applies master §11 under an advisory lock:
  - Same mutation or identical actions: `unchanged`.
  - A draft never replaces a terminal attempt.
  - A terminal attempt replaces a draft.
  - Between two terminal attempts, the earlier `completedAt` wins; on a tie, the smaller SHA-256 of the actions wins.
  - A draft replaces a draft only when it has the current base and extends it as a prefix.
- One invalid item never blocks the others.
- The response's `today`, `serverNow` and `activity` come from a single final read.

## Media attribution

The `PlayImage.attribution` object in every Name That Space question carries `credit`, `license`, `licenseUrl`, `modifications`, `licenseKind` and `displayRequired`.

| Images | licenseKind | displayRequired | sourceUrl |
|---|---|---|---|
| 12 | `cc-by-4.0` (ESA/CSA credit) | `true` | Link to the source material, as CC BY 4.0 asks where practicable. It can name the subject, so the UI should show it after the answer. |
| 8 | `nasa-media-guidelines` | `false` | `null` |

This is legally required attribution. It is not the excluded "educational source browsing" feature: evidence, review notes and source lists are never sent to clients.

## Dictionary

Starspell uses the frozen `guesses-v1` (SCOWL 2020.12.07, `content/wordlists/guesses-v1.lock.json`).
- `import_pack` requires every Starspell record's `dictionaryVersion` to equal the pack's.
- The import CLI requires the pack's version to equal the compiled `DICTIONARY_VERSION`.
- A future dictionary would be a new version (`guesses-v2`) added alongside, never an edit of v1.
