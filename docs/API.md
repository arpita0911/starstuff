# Starstuff API (game-api)

`POST {SUPABASE_URL}/functions/v1/game-api` with `Authorization: Bearer <owner access token>` and a JSON body `{ "action": ..., "payload": ... }`. The Phase 2 client calls it through `supabase.functions.invoke('game-api', { body })`.

The authoritative schemas are the Zod definitions in `supabase/functions/_shared/domain/contracts.ts`. Every request and response is validated against them; objects are strict and unknown fields are rejected.

## Envelope and errors

```json
{ "ok": true, "data": { } }
{ "ok": false, "error": { "code": "DATE_NOT_AVAILABLE", "message": "date is before launch or in the future", "retryable": false } }
```

| HTTP | code | When |
|---:|---|---|
| 400 | `INVALID_REQUEST` | Bad JSON, wrong Content-Type, body over 64 KiB, schema violation, duplicate sync key, unsupported push endpoint |
| 400 | `INVALID_ACTION` | Malformed snapshot (sync items are rejected individually, see below) |
| 400 | `DATE_NOT_AVAILABLE` | `get_date` outside launch..today |
| 401 | `UNAUTHENTICATED` | Missing, invalid or expired token |
| 403 | `NOT_OWNER` | A valid user who is not the provisioned owner |
| 409 | `CONTENT_NOT_READY` | A game has no reviewed content at launch |
| 500 | `INTERNAL` | Unexpected (retryable; no details) |
| 503 | `TEMPORARILY_UNAVAILABLE` | Auth service unreachable, or a maintenance limit (retryable) |

Other statuses:
- 403 with `INVALID_REQUEST`: the request came from a disallowed browser `Origin`.
- 405: the method was not POST.
- `OPTIONS` returns 204 with CORS headers for allowed origins.
- Requests without an `Origin` header (non-browser clients) are allowed.

Responses carry `Cache-Control: no-store` and `Vary: Origin`.

## Types

```ts
type Assignment = {
  date: 'YYYY-MM-DD'; gameId: GameId; questionId: string;
  optionOrder: ['a'|'b'|'c'|'d', ...] | null;  // MCQ games only: display order
  question: PlayQuestion;                     // includes the answer, for offline play
  attempt: CanonicalAttempt | null;
};
type CanonicalAttempt = {
  date; gameId; questionId; revision: number; lastMutationId: uuid;
  actions: AttemptAction[];                   // 1..10
  result: { outcome: 'won'|'lost'|'revealed'; completedAt; completionDate; streakEligible: boolean; answerLabel } | null;
  updatedAt: ISO;
};
type ActivitySummary = {
  date; gameId; questionId; difficulty; topic;
  status: 'in_progress'|'won'|'lost'|'revealed';
  completionDate: 'YYYY-MM-DD'|null; streakEligible: boolean; completedAt: ISO|null;
  answerLabel: string|null; fact: string|null;  // only once finished
};
type AttemptAction =
  | { type: 'reveal_clue'; at }                    // Cosmic Mystery
  | { type: 'guess'; value: string; at }           // Cosmic Mystery, ≤120 chars
  | { type: 'answer_option'; optionId; at }        // Name That Space, Event Horizon
  | { type: 'answer_boolean'; value: boolean; at } // Fact or Fiction
  | { type: 'submit_word'; value: string; at }     // Starspell
  | { type: 'reveal_answer'; at };                 // every game: give up and see the answer (added 2026-12-22)
```

All `at` values are UTC ISO strings with milliseconds (`2026-12-21T05:00:00.000Z`).

`PlayQuestion` is an allow-listed projection of the reviewed record, with no evidence, review data or distractor rationales.

Name That Space adds `image: { path, alt, revealedAlt, width, height, sha256, bytes, attribution }`. Attribution has this shape:

```json
{ "credit": "NASA, ESA, CSA, STScI", "license": "CC BY 4.0 (ESA partner credit) with NASA media usage guidelines",
  "licenseUrl": "https://creativecommons.org/licenses/by/4.0/", "licenseKind": "cc-by-4.0",
  "displayRequired": true, "modifications": "…", "sourceUrl": "https://…" }
```

Show `credit` and the licence with every image. Where `displayRequired` is true, also link `sourceUrl`, after the result, because the URL can reveal the answer.

## Actions

### `bootstrap` `{}`
The first call sets the launch date. The call ensures the schedule through today + 13 and returns this:
```json
{ "ownerId": "…", "launchDate": "2026-12-12", "today": "2026-12-22", "serverNow": "2026-12-22T05:00:00.123Z",
  "windowStart": "2026-12-22", "windowEnd": "2027-01-04", "assignments": [ /* 70 */ ], "activity": [ /* all attempts ≤ today */ ] }
```
Use `serverNow` to calibrate the client clock. If there are more than 10,000 attempts, the call returns `TEMPORARILY_UNAVAILABLE` (maintenance) rather than truncating.

### `get_date` `{ "date": "YYYY-MM-DD" }`
Launch..today only. Returns `{ date, today, serverNow, assignments: [5] }`.

### `sync` `{ "snapshots": AttemptSnapshot[] }` (1–50, unique date/game)
```json
{ "snapshots": [ { "date": "2026-12-22", "gameId": "fact_or_fiction", "questionId": "fof-0007",
  "baseRevision": 0, "mutationId": "6f1c…", "actions": [ { "type": "answer_boolean", "value": true, "at": "2026-12-22T05:00:00.000Z" } ] } ] }
```
Response:
```json
{ "serverNow": "…", "today": "2026-12-22",
  "results": [ { "date": "2026-12-22", "gameId": "fact_or_fiction", "mutationId": "6f1c…", "status": "applied", "attempt": { "revision": 1, "result": { "outcome": "won", "streakEligible": true, … } } } ],
  "activity": [ … ] }
```

| status | Meaning | Client action |
|---|---|---|
| `applied` | The snapshot is now canonical | Store `attempt` and clear that outbox entry |
| `unchanged` | Already applied (same mutation or same actions) | Same as applied |
| `remote_current` | The server kept its version (finished elsewhere, or the draft was stale) | Adopt `attempt`; rebase any newer local actions |
| `rejected` | Not stored; see `error.code` | `TEMPORARILY_UNAVAILABLE`: retry later. `STALE_BASE`: refetch and rebase. Anything else (`INVALID_ACTION`, `DATE_NOT_AVAILABLE`): keep a local diagnostic and don't retry forever. |

The outcome is never sent by the client: it is recomputed from the actions. A late completion (an archive day) is recorded with `streakEligible: false`.

`reveal_answer` (added 2026-12-22, migration `202612220005_reveal_answer.sql`) ends an unfinished game with outcome `revealed`. It is accepted after any number of earlier moves. It must be the last action: anything after it is `INVALID_ACTION` (`ALREADY_FINISHED`), and a reveal on a finished game is rejected the same way. A revealed game is completed (it unlocks the journal fact and shows the explanation) but it is never a correct answer. `streakEligible` still only says whether it finished on its own IST day; streaks are built from on-day `won` results only, and accuracy is `won ÷ (won + lost + revealed)`. Both are derived in `statistics.ts` and are not stored. Duplicate reveal snapshots return `unchanged`, and the merge rule (earliest terminal completion wins) is unchanged.

### `activity` `{}`
Returns `{ today, serverNow, activity }`.

### `register_push` `{ deviceId, subscription: { endpoint, keys: { p256dh, auth } } }`, `unregister_push` `{ deviceId }`, `push_status` `{ deviceId }`
Each returns `{ "enabled": boolean }`.
- The endpoint must be an HTTPS URL of a known browser push service.
- There are at most 10 devices.
- Registering an existing device replaces its subscription.

## send-reminders (not a client API)

- `POST /functions/v1/send-reminders` with header `x-cron-secret: <CRON_SECRET>`. It has no CORS.
- It acts only during 19:00–19:59 IST, unless all of today's games are finished.
- It claims one delivery per subscription per day, then sends this payload:
  `{"title":"Starstuff","body":"The universe is waiting. Your daily games are ready.","url":"/today","tag":"starstuff-daily-YYYY-MM-DD"}`.
- A 404 or 410 from the push service deletes the subscription.
- It returns `{ ok, data: { playDate, skipped, sent, failed, removed } }`.
