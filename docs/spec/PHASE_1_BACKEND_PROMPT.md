# CLAUDE CODE — PHASE 1: STARSTUFF backend, domain, local content import and verification (v1.2 FINAL)

## How to use this prompt
Use the SAME starstuff repository in which Stage 0 completed all five games. Read docs/QUESTION_BANK_HANDOFF.md and verify READY, actual 1,000 reviewed records and 200 images, dictionary and tooling before starting; run the complete content validation. If Stage 0 is incomplete, stop and resume the relevant game prompt rather than develop backend with a missing bank. All handoff docs reside in docs/spec/. Only execute Phase 1 now.

## Role and objective

You are an experienced full-stack TypeScript/Supabase engineer. Implement the COMPLETE backend: shared game engine, single-owner auth, daily schedule, atomic sync, offline content contracts, optional push, database and import for the actual 1,000 Stage 0 reviewed challenges and 200 real images, tests and deployment instructions. The bank already exists; do not regenerate, discard or independently recurate it. Extend existing content tooling and source-checked data. No scoring system. Difficulty and 1–2 word Mystery targets from v1.2 are authoritative. Build real code, not a tutorial. Do not build frontend except test harness; Phase 2 imports your shared domain.


Read docs/spec/STARSTUFF_MASTER_SPECIFICATION.md and docs/spec/QUESTION_BANK_SPECIFICATION.md in full before making files. If the documents are in root, copy them (unchanged) into docs/spec/. The v1.2 handoff specifications and current phase prompt are authoritative. Phase 2 prompt describes the downstream UI contract; read it for integration awareness but do not implement UI. The old Cosmic Daily context is superseded. Do not infer extra features or ask about technical decisions already made. If a genuine blocker cannot be resolved safely, preserve work, explicitly state blocker and only ask for essential credentials/permission (never request secrets in chat when local env can be used). Do not create paid services. Do not touch unrelated files or overwrite existing work. Read current repository instructions and git status first. Keep design simple and stable.

## P1.0 — setup and plan

1. Inspect directory and existing Git files, avoid destructive reset. If empty create initial Git repo, but do not push or deploy without owner instruction.
2. Add exact tree from master for Phase 1, .nvmrc 22, .editorconfig UTF-8/LF/2 spaces, .gitignore node_modules, dist, coverage, .env*, except .env.example, Supabase local temp, logs, Playwright artifacts. Ensure no secrets.
3. Extend the Stage 0 existing npm ESM project and lockfile (tsx, Zod, TS, sharp, tests); add @supabase/supabase-js, Vitest if not already installed, ESLint + TS ESLint, Supabase CLI dev dependency, web-push for VAPID generator. Do not overwrite package scripts or schema and media tools. Lock compatible exact installed versions. Root typecheck for domain/scripts/tests, Edge functions checked separately by Deno (deno.json same pinned Zod and supabase-js npm import mapping). No unnecessary frontend dependencies yet. Use Node 22 and Docker local Supabase. If Deno not installed document installation; do not mark Deno checks passed until actual check. Verify official docs referenced in master before coding provider-specific API calls.
4. Add CLAUDE.md with project purpose, source-of-truth docs, fixed game IDs/rules, no extra features, shared domain, no secrets, immutable content/schedule, strict tests, small function conventions, three-stage boundary. Add README setup and working status.
5. Before implementation write short docs/ARCHITECTURE.md from master, data flow, boundaries, Mermaid diagram, and docs/API.md with canonical API request/response and error examples. Docs must match actual code; update after any implementation correction.

## P1.1 — tooling contracts

Create .env.example with only placeholders, grouping server/admin, local function, and future browser public config:
- SUPABASE_URL (local default http://127.0.0.1:54321, hosted actual URL when owner configures)
- SUPABASE_ANON_KEY (local/public Auth key; use actual supported publishable key in hosted config)
- SUPABASE_SERVICE_ROLE_KEY (admin/server only)
- ALLOWED_ORIGINS (http://localhost:5173,http://127.0.0.1:5173 plus deployed exact origin; no wildcard)
- VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (server only except public)
- CRON_SECRET (high-entropy random secret)
- VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_VAPID_PUBLIC_KEY (Phase 2 browser; never include service key/private key/cron secret in VITE variables)
- TEST_OWNER_EMAIL, TEST_OWNER_PASSWORD for local integration only; no defaults reused in deployed account.
Use .env.local for local scripts, .env.functions.local for local function env; never commit. Supabase hosted Edge env provides SUPABASE_URL and appropriate server credentials; confirm current supported names. Explicitly document mapping legacy anon vs publishable keys. Never hardcode anyone's email/password or public production hostname. Test-only clients target localhost unless explicit dev test override, never production.

Ensure package scripts:
- npm ci
- npm run lint
- npm run typecheck
- npm test (Vitest unit, fixtures only)
- npm run check:edge (deno check both Edge entrypoints)
- npm run supabase:start / supabase:stop
- npm run db:reset (local ONLY, clearly destructive to local dev)
- npm run functions:serve (local)
- npm run test:db (supabase test db)
- npm run test:integration (only local stack)
- npm run owner:provision -- --email EMAIL (prompt for password securely interactively)
- npm run content:wordlist -- --pack initial-v1 (verify/reproduce the frozen Stage 0 list without changing it)
- npm run content:audit -- --pack initial-v1
- npm run content:assemble -- --pack initial-v1 --game cosmic_mystery (preserve Stage 0 tool)
- npm run content:validate -- --pack initial-v1
- npm run content:prepare-media -- --pack initial-v1 --batch 1 --input content/incoming-media (only when reviewing new original images, never overwrite published assets)
- npm run content:media -- --pack initial-v1
- npm run content:import -- --pack initial-v1
- npm run reminders:keys
- npm run check (lint + typecheck + unit + complete content validate/media; integration and SQL run separately)
Use tsx scripts with env validation, clear nonzero exit codes. Do not implicitly use production. Local admin scripts read .env.local or process env. Hosted import requires explicit --remote and a confirmation/--confirm flag; never silently select hosted project. Ensure script names and flags actually work; don't document imaginary commands.

## P1.2 — pure domain first

Implement all types and Zod validators from both specs, constants for game order/title/topic/difficulty/limits/time zone, dates.ts with real-date validation and timezone conversion, normalize.ts with explicit alias and conservative one-edit logic, wordle.ts duplicate-letter two-pass evaluator, engine.ts pure replay/applyAction including exact outcome/attempt/clue rules and typed errors, statistics.ts complete/accuracy/current+longest streak/journal derivation (journal helper with dedupe). contracts.ts discriminated API action/payload/response schemas. Renderers will never reimplement rules. Include tests BEFORE backend so frontend use is reliable.

Test matrix:
- IST midnight at 18:30 UTC, dates before/after, month/year/leap boundaries, never use device local day.
- Mystery: initial clue, manual reveal limits, auto reveal on wrong, valid synonyms/case/punctuation/plurals/catalogs, small typo, ambiguity and wrong neighbor rejection, empty/repeated no consumption, correct terminal outcome, terminal no further action.
- MCQ option IDs stable, explicit submit, once only; true/false correct/incorrect; invalid ID and wrong game action rejected.
- Starspell: dictionary invalid doesn't consume, correct length, all 4–9 sizes, exact word, six guesses, win/loss outcomes, transposition not accepted as win, repeated letters (target APPLE vs guess ALLEE etc), keyboard precedence never downgrades, repeated guesses.
- Statistics: today's incomplete streak preservation, yesterday gap, lost result counts, archived date doesn't restore eligible streak, first day, longest and current differ, duplicates not double counted, wrong outcomes count accuracy, zero denominator null, repeated question journal dedupe.
- strict schema invalid types, unknown fields, invalid date/timestamp, too many actions, no post-terminal action, out-of-order time.

## P1.3 — database and security

Run supabase init locally if not already; config.toml disable public signup; local auth settings allow password login. Write four ordered migrations matching master. Create enums, singleton owner, immutable reviewed packs/questions, schedule, attempts, push subscriptions, reminder claims. RLS enabled, explicit service-only grants; no direct browser reads even for authenticated roles. Define SQL RPCs:
- import_pack(p_manifest jsonb,p_records jsonb), service-only, each record {id,game,difficulty,topic,content_hash,payload}, atomic validate equal count per game and consistent manifest/schema basics; exact already-imported manifest+hash idempotent; conflict fails transaction. Validate all content rigorously in CLI before RPC.
- ensure_schedule(p_owner_id uuid,p_through date), service-only, owner lock, launchDate server IST, immutable cycles, deterministic SHA-256 sort and option order per master, return counts/end date; use pgcrypto digest with correct qualified extension schema. Do not use random() or date-hash modulo that repeats questions.
- merge_attempt(...) exact fields and policy in master, canonical row and merge status. Use advisory lock for absent rows and SQL constraints, verify scheduled question/date. Server does engine validation before RPC.
- push upsert/delete/status and reminder claim operations implemented atomically via SQL where needed for cap/dedup; service-only.
- No cron secret in migration. DEPLOYMENT.md provides owner-run instructions for Vault + cron.

provision-owner.ts: accept --email, prompt password without echo (or securely supplied env for localhost tests only), use admin Auth createUser with email confirmed, then singleton owner insert referencing created ID. Idempotent when same owner exists, do not reset password automatically. Refuse a different existing owner. If partial failure report exact step without leaking credentials and reconcile on rerun using matching verified auth user; don't create duplicates. Production owner manually confirms creation. No public signup, no arbitrary extra owners. Document admin password reset path.

SQL tests: constraints/privilege denial as anon/authenticated, invalid foreign key/cross-game assignment, exactly five/day, first 200 list unique per game, independently deterministic option orders, no retroactive pack rewrite, extension new unseen precedes repeats, fallback repeat only after cycle, concurrent ensure and merge (integration if SQL concurrency harness not practical), duplicate mutation no revision bump, competing draft/terminal behavior, network arrival order independent earliest actual completion timestamp and one completion count, unauthorized direct function execution. Test fixture content can be synthetic only in local test DB/fixtures, never deployed/imported through production scripts. Separate test namespace/fixtures and clean up local tests. Never fake source-review data in production.

## P1.4 — API and shared integration

Implement _shared/http.ts CORS/envelope/auth header/body max, auth.ts strict getUser(token) + owner check, database.ts service-role client. Implement game-api/index.ts dispatches typed action only; handlers.ts functions for all seven actions in master. Validate IDs and date boundaries, never trust owner/request outcome; no scoring fields. Bootstrap returns 70 assignments including answers for offline, sanitized explicit public schemas with no source fields; current/archived attempts; compact historical activity. get_date only launch..today. sync verifies all snapshots with actual scheduled DB question and pure replay incl time checks, then atomic merge. Return per-item status, don't reject entire valid batch for one invalid item. Build activity server projection with question metadata + fact/answerLabel only on terminal. Return stable serverNow/date across response; if IST midnight crossed during request, recalculate/retry safely so payload isn't internally inconsistent.

Edge functions config verify_jwt=false only with explicit server auth check as specified; production CORS exact origins. No route for registration, content writes or arbitrary SQL. Add unit/integration tests for absent/invalid token, valid nonowner, owner, anon RLS direct read blocked, get_date future/before launch, same schedule across sessions, bad question ID, invalid/timestamp future action, wrong game, forged outcome unsupported, duplicate request, concurrent offline completion deduped by actual completion time, result read-only, activity correctness and source-field removal. Integration tests must hit local Supabase + served Edge function, not only mocks; unit mocks OK for errors. For remote credentials unavailable, don't claim hosted verification; test locally and provide exact setup commands.

## P1.5 — import completed Stage 0 bank

Do not spend this backend session generating questions or browsing for 200 images. Validate and preserve Stage 0 five arrays, manifest, evidence, optimized media, dictionary, audit and checksums. Retain the existing strict content schemas/normalization helpers, add the game-engine schemas without duplication. Use shared answer validation; reject intended Mystery answers longer than two words during content validation, not while player is typing a voluntary longer equivalent alias. Preserve lower difficulty. Ensure all stage0 commands still pass and output actual 200 per game.
- Add import-pack.ts and service-only atomic import_pack RPC from master. Reads complete validated real pack (must reject fixture/draft/invalid/unreviewed IDs and hashes); hashes stable sorted records; initial import atomic. Same pack no-op, conflicting IDs fail. No database import in Stage 0; perform local import now and verify real counts/assignments.
- Keep deterministic local tests with fixture data isolated where needed to exercise engine and errors, but local real-bank smoke test must use actual reviewed bank.
- Document placing extension packs, validating and importing without rewriting past schedule. Static assets deployed before future pack import.
- If any Stage 0 bank/asset/dictionary check fails, do not substitute placeholders or pretend ready. Fix technical validator bugs; for content gaps return to proper Stage 0 checkpoint and resolve before continuing.
 
## P1.6 — reminders backend

Implement generate-vapid-keys.ts via vetted web-push, never print private key to shared logs (write to ignored local secret file or display only in private interactive terminal with warning, no commit). Implement send-reminders protected by constant-time cron secret comparison, server IST hour check, skip completed overall day, validated endpoints, VAPID encrypted text payload, claim uniqueness, cleanup, exceptions and sanitized logs. Deno npm:web-push import, check runtime compatibility; if unsupported, consult official docs for maintained standards-compatible library, document/test minimal replacement; never hand-roll crypto or simulate delivered notifications. Mock Web Push in integration tests for success, duplicate no-op, all finished/no send, inactive endpoint remove, invalid secret, wrong hour, failure. Real device only after deployment with opt-in; report untested actual delivery if no device. Provide Cron setup SQL template for Vault secrets and pg_net call in docs/DEPLOYMENT.md, no plaintext values.

## P1.7 — local validation and deployment handoff

Run npm ci (if existing lock), lint/typecheck/unit, Deno check, local supabase start, migration reset only local and authorized, test db, functions serve, integration, test content validators, run validate/media/import on actual Stage 0 reviewed bank, inspect real counts; inspect real activity/bootstrap/sync response shapes. Fix all failures. Test bootstrap on second login, 200-day schedule, online sync and stale conflict with actual calls. Verify no secret keys in git, no unsolicited production deployment.

docs/DEPLOYMENT.md must describe concrete steps: free Supabase project creation (owner), CLI login/link/db push, deploy both Edge Functions with correct auth config, set ALLOWED_ORIGINS/VAPID/CRON secrets using supported secret mechanisms, disable public signup, provision owner, validate and import pack (ensure static media deployed before import for later extension; initial import before frontend deployment safe only since app not live), create optional cron, check logs and actual notification. Phase 2 will supply Pages setup. Never include actual credentials. Provider pausing, quota, offline limitation and media credits documented. Provide secure environment template and local dev commands that work.

Create docs/PHASE_1_HANDOFF.md (actual results, not copied plan) with:
- engineering status READY or INCOMPLETE, Stage 0 content READY with hashes/counts (mandatory); git diff/file tree, dependency versions, exact commands/test totals and failures/unrun reasons;
- actual API schemas/interfaces and paths; date, terminal outcome rules, deduplication/sync policy and immutable schema/migrations;
- content hashes and actual imported reviewed counts, asset and dictionary counts, test fixture counts separately, evidence/rights audit and extension instructions;
- local setup with credentials placeholders, how owner creates/rotates password, bootstrap and sync known payload examples;
- notifications availability/real device testing status; deployment prerequisites;
- clear list of unresolved issues and next work; readiness checklist for Phase 2.

Final response for this Claude Code session: concise completed work, all tests performed (not claims), separate engineering/test fixture and actual Stage 0 production bank counts, any blockers/limitations, exact how to run local backend, and path to docs/PHASE_1_HANDOFF.md. Do not implement Phase 2 or claim it is ready if any mandatory engineering or real-bank gate is incomplete. Do not ask owner to choose architecture; the documents already specify it.
