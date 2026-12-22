# Phase 1 handoff: backend

| Readiness | Status |
|---|---|
| **Backend engineering** | **READY for Phase 2.** Locally verified; hosted and Docker-stack verification is still pending (see the limitations below). |
| **Current content (`initial-v1`, 180 records)** | **READY.** Imports cleanly, schedules with unequal pools, and plays correctly in all five games. |
| **Final expanded content (500 records)** | **INCOMPLETE (180 / 500).** 80 more each for Name That Space, Fact or Fiction, Event Horizon and Starspell. This does **not** block Phase 2: they arrive later as extension packs, with no rebuild or reset. |

The owner's staged-content override (`docs/STAGED_CONTENT_PLAN.md`) and the Phase 1 instructions take precedence over the original handoff documents. `docs/spec/` was not modified. No questions were generated or changed, and the Starspell dictionary `guesses-v1` is unchanged (the frozen check reproduces all 7 locked outputs).

## What was built

- **Shared domain** (`supabase/functions/_shared/domain/`):
  - IST dates
  - the game engine for all five games, with typed errors
  - Starspell two-pass evaluation over the frozen dictionary
  - streaks, stats, the calendar and the Cosmic Journal (derived only; no scoring)
  - strict API contracts and the allow-listed `PlayQuestion` projection, including media attribution
- **Database:** four migrations covering:
  - the schema
  - RLS with no client grants
  - immutability triggers
  - the owner singleton
  - atomic, idempotent pack import
  - independent per-game scheduling
  - attempt merge
  - read RPCs
  - push subscriptions and reminder claims

  See `docs/ARCHITECTURE.md`.
- **Edge Functions:**
  - `game-api`, with seven actions: bootstrap, get_date, sync, activity, register_push, unregister_push, push_status. See `docs/API.md`.
  - `send-reminders`: cron secret, 19:00 IST, claims, VAPID Web Push.
- **Admin scripts:**
  - `content:import`: validates fully first; local `--db-url` or supabase-js; hosted only with `--remote --confirm`.
  - `owner:provision`: hidden password prompt; idempotent.
  - `reminders:keys`: writes to an ignored file and prints only the public key.
- **Local tooling:** a Docker-free PostgreSQL 17 harness (`db:local`, `test:db`) and Deno via npm (`check:edge`, `test:edge`).

## Migration status

| File | Contents | Applied where |
|---|---|---|
| `202612210001_schema.sql` | enums, owner, packs, questions, helpers, `import_pack`, `provision_owner`, grants | local PG17 (embedded) ✔ |
| `202612210002_schedule.sql` | `challenge_schedule`, option order, `ensure_schedule` | local PG17 ✔ |
| `202612210003_attempts.sql` | `game_attempts`, `merge_attempt`, `api_*` reads | local PG17 ✔ |
| `202612210004_reminders.sql` | push subscriptions, reminder claim and record | local PG17 ✔ |

None of them has been applied to a Docker Supabase stack or a hosted project.

## Content and scheduling

- **Bank counts:**
  - Cosmic Mystery 100 (30/45/25)
  - Name That Space 20
  - Fact or Fiction 20
  - Event Horizon 20
  - Starspell 20 (each 6/9/5)
  - Total: 180 records in pack `initial-v1`
- **Pools:** each game is independent. Cosmic Mystery gets 100 unique days. Each smaller game gets 20 unique days and then reshuffles day by day, with no question repeated on consecutive days.
- **Window:** today + 13 is committed at bootstrap (70 assignments). The archive serves launch..today. No row is ever changed.
- **Midnight IST:** "today" comes from the database clock in one transaction; there is no midnight job. Late completions are recorded with `streakEligible: false` and never restore streaks.

### Expansion procedure (80 more per smaller game)

1. Author and review batches 2–5 (`*-0021`..`*-0100`) per `docs/STAGED_CONTENT_PLAN.md`. Targets must already be in `guesses-v1`.
2. Assemble them into a new immutable pack declared in `content/content-targets.json` (for example `extension-v2`), then mark it reviewed.
3. Run `npm run content:import -- --pack extension-v2 --dry-run`.
4. **Deploy the new `public/astro` images first**, then import with `--remote --confirm`.

The result:
- New questions become eligible from each game's next unassigned day.
- Existing assignments, history, streaks, offline windows and the launch date are untouched (all tested).
- Reusing a published ID is refused with `ID_CONFLICT`; re-importing a pack is a no-op.
- No code or frontend change is needed, and counts never have to be equal.

## Test results (actual runs, 2026-12-22, Windows, Node 22.23.5)

| Command | Result |
|---|---|
| `npm run lint` | pass (0 problems) |
| `npm run typecheck` (TypeScript 7.1.2 native, strict) | pass |
| `npm test` (Vitest unit, fixtures only) | **119 / 119** passed (9 files; the 56 Stage 0 tests are still green) |
| `npm run test:db` (pgTAP 1.3.3 on PostgreSQL 17, all migrations) | **149 / 149** assertions; 4/4 files (database 56, schedule 35, merge 32, reminders 26) |
| `npm run test:integration` (real bank, real migrations, production handlers) | **29 / 29** passed (3 files) |
| `npm run test:edge` (Deno 2.9.9) | **4 / 4** passed, including booting the real `game-api/index.ts`, and web-push VAPID plus aes128gcm encryption under Deno |
| `npm run check:edge` (`deno check`, both entrypoints) | pass |
| `content:validate` / `content:media` / `content:wordlist` (initial-v1) | PASS / PASS (20 images) / frozen, 7 outputs reproduced |
| `content:import` real run into local `starstuff_dev` | `imported`, 180 records; second run `unchanged`; hosted URL without `--remote --confirm` refused |

### Coverage

- **Unequal banks:** independent cycles, exhaustion and reshuffle, the boundary swap, and the documented hash orders (pgTAP schedule; integration).
- **Future import:** an 80-per-game test-only extension in a throwaway database. Schedule, attempts, profile, activity and the bootstrap window are byte-identical afterwards. Duplicates are refused.
- **History:** preserved and immutable (pgTAP).
- **IST midnight:** boundaries tested in SQL and TypeScript.
- **All five games:**
  - correct and incorrect answers for every one of the 180 real records
  - aliases, capitalization, punctuation and one-edit typo tolerance, including near-rejected refusal
  - Starspell dictionary and repeated letters
- **Streaks:** same-day only; late play doesn't restore them.
- **Archive and calendar:** archive bounds tested, plus calendar day status.
- **Offline sync:** idempotent retry, per-item rejection, the clock-skew guard and stale base.
- **Concurrent cross-device:** finishes converge on the earlier completion, with one row.
- **Concurrent bootstrap:** 6 parallel bootstraps leave the schedule unchanged.
- **Auth and authorization:**
  - no token or a bad token gives 401
  - a non-owner gets 403
  - client roles have no table or function access
  - CORS origin enforcement
- **DB constraints:** id prefixes, payload consistency, option permutation, result shape, FKs.
- **Images:** 12 CC BY 4.0 with link and 8 NASA, with credits preserved.
- **Push and reminders:** host allow-list, limits, 404/410 cleanup, at-most-once daily claim, secret check.

## Security checks

- RLS on every table with zero policies. `anon` and `authenticated` hold no table privileges and no execute rights on any Starstuff function.
- There are no SECURITY DEFINER functions, and every function pins an empty `search_path` (all asserted in pgTAP).
- Tokens are verified via `auth.getUser` and the owner id is re-checked in SQL. The client can't supply the owner, the outcome or scores.
- The service key exists only in Edge and admin environments. No credentials are in the repository: a scan of authored files found none, and `.env*` is git-ignored except `.env.example` (placeholders only).
- Logs contain no tokens, guesses or subscriptions, and error responses carry no internal details.
- Push endpoints are allow-listed (preventing SSRF through reminders). The cron secret is compared in constant time.

## Local commands

```sh
npm ci
npm run check                       # lint + typecheck + unit + content validate/media
npm run db:setup                    # once: pinned pgTAP 1.3.3 download (sha256-verified) into .local/
npm run test:db                     # pgTAP on embedded PostgreSQL 17 (no Docker)
npm run test:integration            # real bank + handlers on embedded PostgreSQL 17
npm run check:edge && npm run test:edge
npm run db:local                    # long-running local DB "starstuff_dev" on 127.0.0.1:54339
npm run content:import -- --pack initial-v1 --db-url postgres://postgres:local-test-only@127.0.0.1:54339/starstuff_dev
# With Docker installed (not verified here):
npm run supabase:start && npm run db:reset && npm run test:db:docker && npm run functions:serve
```

`npm run owner:provision` and the default (supabase-js) import mode need a running Supabase: local Docker or hosted.

## Manual configuration (owner)

Follow `docs/DEPLOYMENT.md`:
- create the project, link it and run `db push`
- disable sign-up
- provision the owner
- deploy the functions with `verify_jwt` off
- set the secrets (`ALLOWED_ORIGINS`, VAPID, `CRON_SECRET`)
- import the pack
- optionally create the Vault and Cron job

## Limitations and deviations (honest list)

1. **No Docker on this machine.** `supabase start`, PostgREST, GoTrue (Auth), the Edge Runtime container and `supabase test db` were **not run**.
   - The real SQL was tested on PostgreSQL 17 with a test-only shim for the Supabase roles and `auth.users`.
   - The handlers were tested with a pg-backed RPC port and fake Auth.
   - The production bindings were not exercised end to end: supabase-js `rpc` through PostgREST, and `auth.getUser` against GoTrue. Neither were `owner:provision` or the supabase-js import mode.
   - The hosted project is untested: nothing was deployed.
2. **Real Web Push delivery to a browser is untested.**
   - Encryption and VAPID signing were verified under Deno.
   - The claim and record logic was verified with a fake sender.
   - The Cron and Vault SQL template follows Supabase's documentation but was not executed.
3. **`supabase/config.jsonc` instead of `config.toml`.** Supabase CLI 3.7 generates the JSONC form; the settings match the spec (sign-up off, password policy, `verify_jwt=false` per function, no seed).
4. **Version pins.**
   - `@supabase/supabase-js` is pinned to **2.120.1**, not the newest 2.121.0. Deno's 24-hour minimum-dependency-age policy blocked 2.121.0, and the policy was left on deliberately.
   - `web-push` 4.0.0 is ESM-only, so it is imported as a namespace (`import * as webpush`).
   - TypeScript 7.1.2 native does the type checking. TypeScript 6.0.3 is installed only as the JS API for typescript-eslint.
5. **Activity is a compact full history**, with a maintenance error above 10,000 attempts as the spec requires (about 27 years of daily play).
6. **An abandoned reshuffle.**
   - If an extension pack arrives in the middle of a reshuffle cycle, the new unseen questions take over and the partial reshuffle cycle is abandoned.
   - A later reshuffle restarts over the whole pool.
   - No question repeats before the new ones are used.
7. **Not a git commit.** The repository is on `main` with no commits, as before; nothing was committed or pushed.

## Next step

Phase 2 (`docs/spec/PHASE_2_FRONTEND_INTEGRATION_PROMPT.md`): the frontend against this API. It is not started.
