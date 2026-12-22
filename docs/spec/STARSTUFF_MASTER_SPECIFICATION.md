# STARSTUFF — Canonical product and engineering specification

Revision 1.2 FINAL | 21 December 2026 | Claude Code implementation, three stages: five sequential bank runs, then backend and frontend

Read this with QUESTION_BANK_SPECIFICATION.md and the applicable phase prompt. The latest user decisions in these documents supersede the old Cosmic Daily context. The Stage 0 and two engineering phase prompts specify tasks; this specification fixes common behavior and interfaces.

## 1. Product scope

Starstuff is an original, private, English-only, single-user daily space arcade for a 22–23-year-old enthusiast with an interest in astronomy and astrophysics but no degree in the subject. Adult and sophisticated, not childish or professionally specialized. Five independent games refresh together at 00:00 Asia/Kolkata (IST). Exactly one challenge per game per date; 200 challenges per game, 1,000 total, with 200 calendar days of unique content. Missed dates consume their slot and remain playable. All five games available every day; no game rotation.

Required: single-user login, same progress on Android/iPhone/desktop, offline after initial online login and content download, each game's own current/longest streak, calendar, simple stats, cosmic journal, daily difficulty tags, answer/explanation/fact, optional notifications, installable PWA. No timer; any terminal result counts as completion, incorrect included. Archived completions never restore streaks. Randomized mixed difficulty: 60 Easy, 90 Medium, 50 Hard per initial bank, i.e. 30/45/25%.

Excluded: points, numerical game scores, score totals/averages, achievements, collectible badges, social, multiplayer, leaderboards, ads, paywalls, analytics trackers, live AI, educational source links in the UI, data export/backup, haptics, native apps, unnecessary features. Keep necessary media credits only (after solving or in credits), not a source feature. Do not copy the reference app or its artwork. Claude Code creates the entire reviewed question bank FIRST, one game at a time, then develops the backend and frontend in two separate engineering phases. All earlier sample difficulty calibrations are superseded; do not automatically import the earlier 20 Cosmic Mystery records. The game labels are unchanged, but all levels are easier.

## 2. Architecture and choices

| Layer | Required choice |
|---|---|
|Runtime|Node 22 LTS, npm, TypeScript strict, ESM; commit lockfile|
|UI|React 19, Vite, React Router DOM, plain CSS, lucide-react, self-hosted DM Sans via @fontsource-variable/dm-sans|
|PWA|vite-plugin-pwa injectManifest, Workbox, local original app icons, HTTPS|
|Local persistence|IndexedDB via idb; Supabase session namespaced localStorage; no secrets in client content|
|Cloud backend|Supabase Auth (email/password; one manually created owner), Postgres, Edge Functions (Deno TypeScript), service-only SQL RPC, RLS|
|Shared game logic|Pure TypeScript + Zod schemas imported by browser and Edge Functions; never duplicate game evaluation|
|Hosting|Cloudflare Pages static, no Pages Functions or separate server|
|Testing|Vitest, Playwright, local Supabase CLI + Docker, SQL pgTAP tests, ESLint, tsc and deno check|
|Reminders|Standard Web Push VAPID, Supabase Cron -> protected send-reminders Edge Function|

Use compatible stable package versions, lock exact installed versions, document commands. No Redux, Prisma, GraphQL, Tailwind, paid API, Firebase, second DB, web socket server or paid auth service. Use npm scripts and local pinned CLI dependency. If a version or provider feature is incompatible, verify official docs and document the minimal fix rather than inventing an API.

~~~mermaid
flowchart TB
 U[Owner: Android/iPhone/desktop] --> P[React installable PWA]
 P <--> I[(IndexedDB: downloads, progress, outbox)]
 P --> S[Service worker: app shell + push]
 P --> CDN[Cloudflare Pages static app and real images]
 P --> AUTH[Supabase Auth: owner email/password]
 P --> API[game-api Edge Function]
 P --> G[Shared deterministic TS engine]
 API --> G
 API --> DB[(Postgres: owner, questions, schedule, attempts)]
 C[Claude Code Stage 0: researched and validated content] --> DB
 C --> CDN
 CRON[Supabase Cron 13:30 UTC] --> REM[send-reminders Edge Function]
 REM --> DB
 REM --> PUSH[Browser Web Push services]
 PUSH --> S
~~~

First online login -> authenticate owner -> launch date and schedule -> download today + next 13 days and images -> offline play using shared engine -> durable local actions + outbox -> canonical server sync. Second device fetches the same schedule/results. Streaks/stats/journal derived from attempts, not mutable counters. Daily rollover needs no cron; only reminders need cron.

**Expected cost:** zero regular hosting cost for this single owner within current free tiers. As verified 2026-12-21, Cloudflare Pages static requests are free; Free plan allows 20,000 files, max 25 MiB each. Supabase Free includes 500 MB DB and 500,000 Edge Function invocations; limits may change, project may pause after about a week of inactivity. Previously downloaded content remains usable if the installed/cached app shell and local storage are intact and the cloud is unavailable, but sync/reminders wait. Domain optional (use pages.dev), Claude Code usage and any voluntary paid upgrade may cost. No paid runtime AI. Push delivery best effort; iOS Home Screen web apps support Web Push from iOS 16.4; check device capability. Browser eviction can erase unsynced local data; never promise permanent offline storage. Synced progress restored via login. No payment/service upgrade without owner approval.

Official docs for implementers:
- https://supabase.com/pricing
- https://supabase.com/kb/faqs/platform/free-project-pausing
- https://supabase.com/docs/guides/functions/pricing
- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/guides/auth/general-configuration
- https://supabase.com/docs/guides/functions/schedule-functions
- https://developers.cloudflare.com/pages/platform/limits/
- https://developers.cloudflare.com/pages/functions/pricing/
- https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/

## 3. Repository layout (root starstuff/)

Mandatory named core files; additional small test/helpers permitted if documented. Stage 0 builds content-only tooling and reviewed bank before any backend/frontend. Phase 1 extends that repository with backend, domain and import; Phase 2 adds UI/PWA. Do not replace database/contracts in Phase 2. Copy all supplied Markdown instructions, including question_bank_prompts/, to docs/spec/.

~~~text
starstuff/
  .env.example
  .gitignore
  .editorconfig
  .nvmrc
  package.json
  package-lock.json
  tsconfig.json
  eslint.config.js
  vitest.config.ts
  vite.config.ts                     # Phase 2
  playwright.config.ts               # Phase 2
  index.html                         # Phase 2
  CLAUDE.md
  README.md
  docs/
    spec/                            # all supplied handoff docs and nested game prompts
    ARCHITECTURE.md
    API.md
    CONTENT_AUDIT.md
    QUESTION_BANK_HANDOFF.md         # Stage 0 actual readiness
    DEPLOYMENT.md
    PHASE_1_HANDOFF.md
    PHASE_2_REPORT.md                # Phase 2
  content/
    packs/
      initial-v1/
        manifest.json
        cosmic-mystery.json
        name-that-space.json
        fact-or-fiction.json
        space-trivia.json
        starspell.json
    progress.json                    # Stage 0 per-game/batch checkpoints
    drafts/                          # content/drafts/initial-v1/<game-file-stem>/batch-01.json etc.
    incoming-media/                   # sourced original media, not public
    evidence/                        # source-ledger.jsonl and asset-ledger.jsonl
    licenses/
      media-credits.json
      wordlist-license.txt
    wordlists/
      guesses-4.txt                 # likewise guesses-5 ... guesses-9.txt
  public/
    astro/                          # immutable, optimized real photo assets
    icons/                          # Phase 2
    _redirects                      # Phase 2
    _headers                        # Phase 2
  scripts/
    validate-content.ts
    assemble-game.ts
    content-audit.ts
    import-pack.ts
    prepare-wordlist.ts
    provision-owner.ts
    check-media.ts
    prepare-media.ts
    generate-pwa-icons.ts           # Phase 2
    generate-vapid-keys.ts
  supabase/
    config.toml
    migrations/
      202612210001_schema.sql
      202612210002_schedule.sql
      202612210003_attempts.sql
      202612210004_reminders.sql
    functions/
      deno.json
      _shared/
        domain/
          types.ts
          schemas.ts
          constants.ts
          dates.ts
          normalize.ts
          wordlist.generated.ts
          wordle.ts
          engine.ts
          statistics.ts
          contracts.ts
          errors.ts
        auth.ts
        database.ts
        http.ts
      game-api/
        index.ts
        handlers.ts
      send-reminders/
        index.ts
        deliver.ts
    tests/
      database.test.sql
      schedule.test.sql
      merge.test.sql
  tests/
    fixtures/                       # explicit test-only data
    unit/
      dates.test.ts
      normalization.test.ts
      engine.test.ts
      wordle.test.ts
      statistics.test.ts
      schemas.test.ts
      content.test.ts
    integration/
      api.test.ts
      reminders.test.ts
    e2e/                            # Phase 2
      daily.spec.ts
      games.spec.ts
      offline-sync.spec.ts
      accessibility.spec.ts
      calendar.spec.ts
  src/                              # Phase 2
    main.tsx
    App.tsx
    router.tsx
    env.d.ts
    styles/
      tokens.css
      base.css
      layout.css
      components.css
      games.css
      motion.css
    components/
      AppShell.tsx
      Starfield.tsx
      BottomNav.tsx
      GameCard.tsx
      DifficultyTag.tsx
      ProgressDots.tsx
      ResultPanel.tsx
      StatusBanner.tsx
      Skeleton.tsx
      EmptyState.tsx
      Dialog.tsx
      IconButton.tsx
      StreakCalendar.tsx
    pages/
      LoginPage.tsx
      TodayPage.tsx
      GamePage.tsx
      CalendarPage.tsx
      JournalPage.tsx
      StatsPage.tsx
      SettingsPage.tsx
      NotFoundPage.tsx
    games/
      CosmicMystery.tsx
      NameThatSpace.tsx
      FactOrFiction.tsx
      SpaceTrivia.tsx
      Starspell.tsx
      LetterBoard.tsx
      LetterKeyboard.tsx
      OptionList.tsx
    state/
      AppProvider.tsx
      useApp.ts
      useGame.ts
    lib/
      supabase.ts
      api.ts
      db.ts
      offline.ts
      sync.ts
      auth.ts
      media.ts
      notifications.ts
      install.ts
      clock.ts
    sw.ts
~~~

Domain: plain TypeScript with no DOM/Node/Deno-only dependencies. Export named functions. Relative .ts local imports and allowImportingTsExtensions/noEmit. Frontend alias @domain -> supabase/functions/_shared/domain; @ -> src; consistent tsconfig/Vite aliases. Deno uses import map for same installed Zod version. Generated dictionary module usable in both engines.

## 4. Terminology and dates

Fixed order:
- cosmic_mystery — Cosmic Mystery
- name_that_space — Name That Space
- fact_or_fiction — Fact or Fiction
- space_trivia — Event Horizon (subtitle Space Trivia)
- starspell — Starspell

Difficulty enum easy|medium|hard. Use the LOWERED rubric in QUESTION_BANK_SPECIFICATION.md: familiar everyday astronomy and accessible conceptual science; Hard means challenging for a casual space enthusiast, not a technical specialist. Third Mystery clue must be clear. Display human labels on every card, game and result. Each initial bank shuffled independently without replacement; no need to force a balanced difficulty per day. Additional packs equal count per game, proportions as close as integer count permits. Immutable IDs, verified content only, no live generation.

DateKey = YYYY-MM-DD, validated real date; IsoInstant = UTC ISO 8601 milliseconds ending Z. dateInIst via Intl.DateTimeFormat Asia/Kolkata with formatToParts. Use UTC integer arithmetic for date-only operations, never local getters from UTC-parsed YYYY-MM-DD. IST midnight = 18:30 UTC preceding date. Server clock is authoritative online; frontend uses last server time offset when offline, otherwise trusted device clock. Recalculate after foreground/date changes. launchDate set once on first successful authenticated bootstrap using server IST date.

## 5. Five exact games

Every terminal win/loss completes that date. Zero time limits; no skip/give-up. Back preserves progress. Show read-only result after finish, no resetting same date. No points or numerical scores in any game, database, API, result panel or statistics. Only win/loss, accuracy, completion, guesses/clues where needed and streaks. Explanation 1–3 sentences and novel fact after every terminal result, win or loss.

### Cosmic Mystery
Clue 1 initially shown; three short clues total, ordered broad to specific. Canonical/displayed answer must be one or two ordinary English words or familiar proper-name words (e.g. Saturn, red giant); no three-word required answer, no obscure catalogue code as required response, no acronym used merely to evade this cap. Explicit accepted aliases may include a longer naturally equivalent phrase if the player voluntarily types it; they are never required or displayed as the intended answer. Free-text max 120 chars; three guesses max. Reveal next clue manually (no guess cost) until third. Wrong valid guess consumes one and automatically reveals next clue if available. Third wrong ends loss. Correct guess ends win. Empty/punctuation-only or duplicate normalized guess rejected without consuming. Display all clues + canonical answer at result. Use §6 matching.

### Name That Space
One real identifiable photo and neutral prompt; four plausible, related options. Identify a familiar named subject, or ask for a visibly distinguishing astronomical object type/feature in an unfamiliar photo; do not expect memorization of obscure catalogue identifiers. User selects then explicitly submits once. Accessible zoom dialog, photo required to load before enabling submit. No answer in filename, title, alt, caption, or initial credit; alt before answer describes visual features neutrally without object name. After completion show correct option, identification, visual cue, explanation, fact and required minimal credit. Do not use generated/fake photos.

### Fact or Fiction
One qualified scientific statement, “Fact” and “Fiction” select then Submit. Result must explain why and correct the misconception for false. Exactly 100 true /100 false in initial bank; no systematic length or giveaway wording.

### Event Horizon (Space Trivia)
One MCQ, four relevant similar-length options, select then Submit one answer. Exactly 10 simple one-step calculation challenges in first 200 trivia (6 medium, 4 hard), all units/constants given, no algebra beyond one simple operation, no calculator component required. Result explains logic/working. No silly distractors, all/none of above, trick wording or ambiguous multiple winners.

### Starspell
A single common space-related word or familiar single-token name (planet/moon/mission/instrument) of 4–9 ASCII letters; six valid guesses, exact word length, no initial clue. Easy and medium favor familiar words; Hard still recognized by casual enthusiasts. No invented joined words or obscure catalogue codes. Onscreen QWERTY AND physical keyboard, Enter / Backspace. Input case-insensitive letter placement exact. General dictionary of valid English guesses with relevant scientific terms and all 200 solutions. Invalid length/unknown/repeated guess rejected with clear feedback, no guess consumed. Two-pass feedback: exact-position matches first, reserve remaining target character counts; unmatched positions left-to-right present if count >0 then decrement, else absent. Keyboard precedence correct > present > absent > unused; never downgrade. Provide accessible text feedback as well as color. Six misses end in a loss. Show target, explanation, fact and final grid. No synonyms in this game.

### Option display
Stable option IDs a,b,c,d. For each MCQ assignment persist option_order generated once using SHA-256 hex ascending of "starstuff-options-v1|YYYY-MM-DD|gameId|questionId|optionId"; tie-break optionId. Client renders persisted order, sends option ID, never index. Fact/Fiction stays Fact then Fiction. No reshuffle on reload or second device. Offline downloads necessarily contain answers; personal noncompetitive app, not an anti-cheat system.

## 6. Forgiving typed answers (Cosmic Mystery)

Implement deterministic normalizeAnswer: Unicode NFKC, trim/lowercase English, NFKD remove diacritics, Unicode whitespace -> ordinary space, dash variants/underscore -> space, curly apostrophe -> apostrophe, collapse spaces. Preserve meaningful digits, plus/minus, decimal points, Greek nomenclature and asterisks; only remove ordinary terminal sentence punctuation where unambiguous. Do not strip all symbols. Exact canonical/curated aliases first. Explicit synonyms, plurals, abbreviations, alternative catalogue IDs, spacing/punctuation variants as scientifically valid. Never apply universal stemming or substring match.

Conservative fuzzy match only for explicit typoTolerantAliases subset (ordinary ASCII letters/spaces, no digits/symbols, >=6 letters, same token count <=4 (only for explicitly curated aliases; expected answer still 1–2 words)). Restricted Damerau-Levenshtein whole-string distance <=1, including adjacent transposition; never two edits. Reject exact rejectedAnswers first after exact accepted matching, also reject if within one edit of a rejected scientific near-neighbor. Tie -> rejection. Exact-only for identifiers, chemical/symbolic names, case-dependent science; don't generate questions relying on case distinctions when user wants case-insensitivity. Empty or >120 chars invalid; wrong meaningful guess consumes.

Examples: Black Hole/blackhole/black holes via aliases; Andromeda Galaxy/M31/Messier 31; white dwarf/white dwarf star; solar flare/solar flares. Not neutron star for white dwarf, nova for supernova, universe for observable universe. No LLM or paid API. Every record provides careful near-neighbor exclusions. Starspell exact letter matching remains separate.

## 7. Shared types and replay

~~~ts
type GameId = 'cosmic_mystery'|'name_that_space'|'fact_or_fiction'|'space_trivia'|'starspell';
type Difficulty = 'easy'|'medium'|'hard';
type DateKey = string; // YYYY-MM-DD
type IsoInstant = string; // ISO UTC
type OptionId = 'a'|'b'|'c'|'d';
type AttemptAction =
  | {type:'reveal_clue';at:IsoInstant}
  | {type:'guess';value:string;at:IsoInstant}
  | {type:'answer_option';optionId:OptionId;at:IsoInstant}
  | {type:'answer_boolean';value:boolean;at:IsoInstant}
  | {type:'submit_word';value:string;at:IsoInstant};
type Result = {outcome:'won'|'lost';completedAt:IsoInstant;
  completionDate:DateKey;streakEligible:boolean;answerLabel:string};
type AttemptSnapshot = {date:DateKey;gameId:GameId;questionId:string;
  baseRevision:number;mutationId:string;actions:AttemptAction[]};
type CanonicalAttempt = {date:DateKey;gameId:GameId;questionId:string;revision:number;
  lastMutationId:string;actions:AttemptAction[];result:Result|null;updatedAt:IsoInstant};
type Assignment = {date:DateKey;gameId:GameId;questionId:string;optionOrder:OptionId[]|null;
  question:PlayQuestion;attempt:CanonicalAttempt|null};
type ActivitySummary = {date:DateKey;gameId:GameId;questionId:string;difficulty:Difficulty;
  status:'in_progress'|'won'|'lost';completionDate:DateKey|null;
  streakEligible:boolean;completedAt:IsoInstant|null;answerLabel:string|null;fact:string|null;topic:string};
~~~

PlayQuestion is explicit sanitized projection of reviewed question schema in content guide: omit evidence/sources/licenses except required media credit; keep answer and engine aliases/near-neighbors/dictionary metadata for offline. API camelCase, SQL snake_case. Zod strict validate all boundary shapes, actual dates, max lengths, no unknown props.

Domain exports: getInitialState(question), replay(question,actions,assignmentDate), applyAction(question,actions,newAction,assignmentDate), dateInIst(instant), dateAdd(date,delta), dateDiff(a,b) = days from a to b, normalizeAnswer, matchesAnswer, evaluateLetters, keyboardStatus, computeStreaks(activity,today,launchDate), computeStats(activity,today,launchDate). No Date.now inside pure engine. Errors are typed DomainError with code/message; invalid actions never mutate or consume. GameState discriminated by gameId: base status not_started|in_progress|won|lost and result; mystery adds visibleClues, guesses {value,correct}[], choice adds submittedOptionId, fact submittedBoolean, Starspell guesses {word,marks:('correct'|'present'|'absent')[]}[] and keyboard map. Unsubmitted text/option selection is local UI draft, no actions sent. Zero-action draft not started on second device.

Replay enforces per-type limits, nondecreasing action time, IST action date >= assignment date, no action after terminal, nonempty action history when syncing, maximum 10 actions API safety cap. API additionally rejects timestamps >serverNow+5 minutes (and action dates after server today; a few seconds skew crossing midnight should wait/retry). Terminal completionDate = IST date of terminal action; streakEligible iff equals assigned date. Offline timestamps trusted in a private hobby app, no tamper-proof claim.

## 8. Postgres schema/security

Public schema with RLS enabled on all app tables, revoke privileges from anon/authenticated/PUBLIC; grant service_role only necessary access. No permissive direct client policies. SQL RPCs service-role only; fixed/qualified search_path, no unsafe dynamic SQL/security-definer unless essential. Auth via Supabase; service/secret key used only in backend env and owner CLI, never frontend. Single provisioned owner checked in every endpoint.

Tables:
- owner_profile: singleton boolean PK DEFAULT true CHECK(singleton), owner_id uuid unique not null FK auth.users id ON DELETE RESTRICT, launch_date date nullable until first bootstrap, created_at timestamptz. Admin owner provision only.
- content_packs: id text PK, version int>0, manifest jsonb, published_at timestamptz. Approved packs only.
- questions: id text PK; pack_id FK, game game_id enum, difficulty difficulty enum, topic text, payload jsonb, content_hash text SHA-256 canonical serialization, created_at. Unique(id,game), CHECK payload metadata matches columns. Published immutable, correction requires new ID, no retroactive reassignment. Index game/pack_id.
- challenge_schedule: owner_id FK owner_profile(owner_id), play_date date, game, question_id, option_order text[] nullable non-MCQ, cycle_number int>0, created_at. PK(owner_id,play_date,game), unique plus question_id; composite FK question (id,game); enforce four distinct a,b,c,d for MCQ else null. Index(owner_id,game,question_id). Immutable committed slots.
- game_attempts: owner_id,play_date,game,question_id,revision int>0,last_mutation_id uuid,actions jsonb array,result jsonb nullable,updated_at timestamptz. PK(owner_id,play_date,game); composite FK to assigned date/game/question. No score fields or mutable streak counters. Index(owner_id,play_date desc).
- push_subscriptions: id uuid PK, owner_id FK, device_id uuid, endpoint text unique, p256dh text, auth_key text, created_at,updated_at; unique(owner_id,device_id), max 10 owner subscriptions. HTTPS known validated browser push host families only (FCM fcm.googleapis.com; Apple web.push.apple.com or subdomains; Mozilla updates.push.services.mozilla.com / push.services.mozilla.com family; other providers only if official docs validate); no redirect, private/internal URL or arbitrary host. Validate base64url keys and lengths, no secret raw logging. Delete old device endpoint on replace.
- reminder_deliveries: subscription_id FK ON DELETE CASCADE, play_date, status pending|sent|failed, attempted_at,status_code nullable, PK(subscription_id,play_date); prune >90 days.

Use transaction RPC import_pack for atomic verified batch, no silent edits. Content files and DB hashes compare; pack import with exact same IDs/hashes idempotent, conflicting existing IDs fail. SQL schema migration includes grants, constraints, enum checks, FK, indexes. All timestamps default now() where appropriate. Do not grant table read even to authenticated browser roles.

## 9. Scheduling algorithm

ensure_schedule(p_owner_id uuid,p_through date): service-only SQL transaction, owner advisory lock and profile row lock. Initialize launchDate from database IST only at first successful bootstrap with a valid complete bank; rollback launchDate if CONTENT_NOT_READY. A missing bank is an expected prelaunch error, not a reason to generate production substitutes. Stage 0 must already be READY before backend implementation starts. through <=today+13 and >=launchDate. On initial cycle insert all 200 dates for each game, sorted separately by SHA-256("starstuff-schedule-v1|ownerId|cycleNumber|gameId|questionId"), tie by question ID. Pair rank n across games to consecutive dates from launch date. Persist option order (§5). If schedule end < requested date append cycles:
- find verified never-assigned questions per game. If equal nonzero unseen counts, append all unseen independently hash-shuffled.
- if no unseen, append all verified bank in fresh deterministic cycle. If first equals immediately previous date's last question for same game and N>1, swap first with second to avoid boundary repeat.
- unequal counts or no valid bank -> CONTENT_NOT_READY, rollback, never insert partial days.
- append only after existing end; all future committed assignments immutable. If new pack published before exhaustion it supplies unseen questions at next cycle creation. Because rolling download may generate next cycle 13 days early, later pack waits for next boundary; transparent documented policy. No repeats within initial 200. Cap runaway scheduling after long inactivity to 20 cycles/request and report maintenance if exceeded.
Assert five rows per inserted date, test concurrency, no duplicates, boundaries, pack expansion. No midnight job. Date changes while playing preserve old game as archive.

## 10. API (single Edge Function)

POST /functions/v1/game-api, via supabase.functions.invoke('game-api',{body:{action,payload}}). Configure verify_jwt=false only when function explicitly validates every Bearer token via supabase.auth.getUser(token) and verifies user ID == provisioned owner. No trusting decoded JWT or client owner IDs. Service key server only. CORS allow exact configured production + localhost origins; OPTIONS supported, allow authenticated non-browser requests; reject disallowed origins. POST JSON max64KiB, Cache-Control:no-store, Vary:Origin. Never log credentials, guesses or subscriptions. No stack traces. Envelope success {ok:true,data:...}, error {ok:false,error:{code,message,retryable}}. HTTP 400 INVALID_REQUEST/INVALID_ACTION/DATE_NOT_AVAILABLE; 401 UNAUTHENTICATED; 403 NOT_OWNER; 409 CONTENT_NOT_READY; 500 INTERNAL; 503 TEMPORARILY_UNAVAILABLE. Transport failure separate. No public gameplay route.

Actions and precise return data:
- bootstrap {} -> initialize profile + ensure through today+13, {ownerId,launchDate,today,serverNow,windowStart:today,windowEnd:today+13,assignments:Assignment[70],activity:ActivitySummary[]}. Activity includes all attempt summaries incl drafts, no future, ordered by date asc and fixed game order. Full compact activity acceptable for initial 1,000; at >10,000 attempts return explicit maintenance warning/error rather than silent truncation, retain DB.
- get_date {date} -> launchDate..today only, ensure date and return {date,today,serverNow,assignments:Assignment[5]}. No before-launch/future routes. Future records only in prefetch window.
- sync {snapshots:AttemptSnapshot[]} -> 1..50 unique date/game keys. Validate every item (assignment/date/question/time/replay). Atomic merge per item, invalid item rejected without blocking others. Return {serverNow,today,results:[{date,gameId,mutationId,status:'applied'|'unchanged'|'remote_current'|'rejected',attempt:CanonicalAttempt|null,error?:{code,message}}],activity:ActivitySummary[]}. Auth failure applies entire request.
- activity {} -> {today,serverNow,activity:ActivitySummary[]}.
- register_push {deviceId,subscription:{endpoint,keys:{p256dh,auth}}} -> {enabled:true}; validate keys/URL/device limit, upsert.
- unregister_push {deviceId} -> {enabled:false}; idempotent delete.
- push_status {deviceId} -> {enabled:boolean}. No endpoint echo.

Explicit projection in backend removes source/evidence; shared offline engine fields retained. Validate option order; use opaque media path. Use serverNow to calibrate client clock. Owner account provisioned through admin script or local test fixture, no self-service signup/reset (admin dashboard password reset).

## 11. Merge and offline semantics

Atomic service-only SQL merge_attempt(p_owner_id,p_play_date,p_game,p_question_id,p_base_revision,p_mutation_id,p_actions,p_result): backend calculates result; lock owner/date/game key with advisory lock so concurrent inserts safe; check matching schedule not future. No row: baseRevision=0 -> revision1. Existing: equal mutationId or identical actions -> unchanged. If existing terminal and incoming draft, retain terminal (remote_current). If both are terminal, retain the result with earlier actual validated completedAt, regardless of network arrival order; if equal, choose lexicographically smaller SHA-256 of canonical JSON action array as a deterministic tie-breaker. This is only an internal deduplication rule for the rare concurrent offline play, not a user-facing feature; a synced finished date is still read-only and cannot be deliberately replayed. If incoming terminal and existing draft, accept even stale base revision. If both drafts, accept only when baseRevision current and existing actions are a prefix of incoming; otherwise remote_current. No history stitching or conflict wizard. Accept increments revision, stores actions/result/server updatedAt. Missing row with nonzero revision -> rejected. Return canonical row. All results independently replayed; no numerical score fields or client-provided outcome.
Local DB starstuff-v1 schema version1 using idb stores:
- meta key; trusted owner, launchDate, time offset/window bounds, last sync/device UUID
- assignments key [ownerId,date,gameId], Assignment + downloadedAt; index owner/date
- attempts key [ownerId,date,gameId], local actions/result + baseRevision, pending, remote snapshot
- outbox key [ownerId,date,gameId], latest snapshot, mutationId, queuedAt, retry count
- activity key [ownerId,date,gameId], canonical summary, overlay pending local attempts
- media key assetPath, Blob/bytes/lastAccess
- drafts key [ownerId,date,gameId], unsubmitted text/option/current row
- preferences key [ownerId,key], push state/pending unregister
All submitted interactions persist attempts + actions + outbox + local activity in one transaction before UI success; input drafts debounce <=150ms and flush on blur/navigation. Do not send keystrokes. Coalesce each game/date; one sync loop per tab, Web Locks when available, BroadcastChannel or focus refresh. Protect against in-flight newer writes: clear only matching mutationId; if newer actions extend accepted canonical rebase revision, retry; deduplicate or reconcile internally according to the merge policy, update local completion/accuracy exactly once, and use only a generic “Progress synced” status if needed. No conflict screen or choice between attempts. Never silently lose other pending games. Retry network failures after 2,5,15,30,60s max with jitter while online/active, 401 retain until reauth. Rejected items preserve diagnostic locally + explicit failure; no false synced state or infinite invalid retry.

Bootstrap downloads today's +13 following dates, images fetched same-origin, max3 concurrent, current day priority. All 70 assignments stored; mark image readiness; “Available offline through X” means contiguous fully ready dates including images, and an active service worker with an available cached shell; before the first shell is confirmed, show “Preparing offline access”. Missing image blocks only that game with retry, never substitute. Keep recent 30 past dates + rolling window and any unsynced records; archive requested online on demand and cached. Media blobs pruned only when no retained assignment refers. Compact activity retained for all history. Service worker caches shell/fonts/icons, NOT API/auth responses. Offline cached previously downloaded dates playable; absent date explicitly needs connection. No future play via UI, despite prefetched payload. Clock trusted, no strict anti-cheat.
First login online. Supabase session localStorage namespaced starstuff-auth-v1, persistSession/autoRefresh. Offline cached owner may play after token expiry; sync only upon authenticated reconnect. Online reauth preserves owner-isolated outbox; never open second user's data. Logout device-local; attempt sync first, if pending offer cancel or explicit discard confirmation, otherwise purge private IDB records + auth session; shell/public assets remain. If offline local signout can't revoke remote token, clear local credentials and UI anyway. No backup/export. Browser storage can be evicted.

## 12. Derived stats/calendar/journal

Use distinct date+game canonical summaries plus pending local overlay, never double count. For each game completed=terminal won+lost incl archive; accuracy=wins/completed rounded %; no denominator -> display —. Never calculate points, score totals or averages. Overall aggregate from all games (not average percentages). Current streak: eligible dates where completed on scheduled IST date; start at today if eligible else yesterday if eligible else zero, count backwards consecutive. Today incomplete doesn't break yesterday's streak until next midnight. Longest consecutive eligible run. Archive completion no eligibility regardless of outcome. Calendar today ring, future/prelaunch disabled. All-games cell 0 empty/1–4 partial + count/5 complete; archive results count completion not streak. Single-game cell eligible completion solid check, late completion outlined check (“Played later”), draft dot. Month/day details five statuses. Journal unlock on any terminal result, one entry per immutable question ID even after reshuffle; answer label, topic, fact, first discovery completion date; newest discovery first, search title/topic/fact. Facts hidden until result. No mutable unlock table.

## 13. Reminders

Default off, opt-in per device in Settings. Fixed daily **7:00 PM IST (13:30 UTC)**, only if server's five games for today not all terminal. Actual Web Push, never pretend setTimeout can deliver closed-app reminders. Permission only via user click. Check HTTPS/SW/PushManager/Notification; iOS Home Screen requirement guidance; denied/unsupported honest status.
Generate VAPID P-256 keys with web-push CLI script once; public VITE_VAPID_PUBLIC_KEY, private Edge secret, VAPID_SUBJECT mailto: owner-provided contact. Supabase Cron expression 30 13 * * * via pg_net to send-reminders, Vault stores random high-entropy x-cron-secret; no credential in repo. Function verify_jwt=false and verifies secret constant-time before any data access, no browser CORS. Only run when IST hour 19 to tolerate brief delay. If all five completed skip. Per subscription/date unique delivery claim before send, skip prior claim, at-most-one best effort; failure may miss reminder rather than spam. Web Push payload {title:'Starstuff',body:'The universe is waiting. Your daily games are ready.',url:'/today',tag:'starstuff-daily-YYYY-MM-DD'}. Deno npm:web-push, VAPID, encrypted payload; verify actual runtime compatibility. 404/410 delete subscription, other failures sanitized failed status. Prune delivery claims older 90 days. SW showNotification, click focus same-origin tab/open /today; allowlist URL. No notification if disabled, register success only after server confirms; unregister offline queue first reconnect and browser unsubscribe. Server may send if offline finish unsynced; delivery best effort.

## 14. Release gates

Stage 0: run the five game prompts in order, building shared content tooling and the complete 1,000-record reviewed bank, 200 permitted optimized photos and licensed local dictionary. Verify all gates in QUESTION_BANK_SPECIFICATION.md and record READY in docs/QUESTION_BANK_HANDOFF.md before backend. Phase 1: extend the same repo with auth, schema, schedule, game engine, sync, reminder backend, real-bank import, tests and handoff. Phase 2: original visual design, all routes/PWA, local persistence/sync/reminders, tests and deployment steps. No production placeholders. Actual deploy only with owner credentials and approval. Report actual tests and limitations; no fake sources/assets/passes/integrations.
