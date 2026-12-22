# Phase 2 refinement report: mobile UI, Reveal answer, streaks, Stats and Journal

Date: 2026-12-22. Scope: the owner's mobile UI/UX refinement brief, plus the follow-up brief on Statistics, streak rules, the reveal message, the Journal carousel and accuracy. The follow-up takes precedence where the two conflict.

No questions, images or dictionary entries were added or changed: the bank is still `initial-v1` (180 records) and `guesses-v1` is still frozen. Files under `docs/spec/` were not changed. Nothing was deployed, pushed or committed.

## Summary

| Area | Result |
|---|---|
| Mobile type scale, spacing and touch targets | Done (tokens in `src/styles/tokens.css`). |
| Dashboard redesign | Done. |
| Visual personality and motion | Done, all of it off under reduced motion. |
| Reveal answer in all five games | Done: engine, contracts, backend, sync, UI and offline. |
| Status terms | Done: Not played, In progress, Correct guess, Wrong guess, Answer revealed. |
| Streak rule (correct answers only) | Done. History is recalculated from recorded outcomes, and no attempt was modified. |
| Accuracy (correct ÷ completed, pooled) | Done. |
| Statistics page | Rebuilt. |
| Cosmic Journal carousel and date filter | Rebuilt. |
| Settings and Login copy cleanup | Done. The manifest, service worker and installability are kept. |
| New E2E coverage, including IST rollover and the SW update | Done; all passing. |
| Hosted, device and Web Push verification | **Still pending**, as before. |

## UI changes

**Type and layout.** The type scale is mobile-first:

| Role | Size |
|---|---|
| Page heading | 24px (26px at 700px and wider) |
| Section heading | 18px |
| Game title | 16px |
| Question text | 17px |
| Body | 15px |
| Secondary | 13px |
| Tags and nav labels | 11.5px |
| Inputs | 16px (prevents iOS zoom) |

Paddings are smaller. Controls are 44–46px tall. The nav is 58px.

**Today.**
- Header: the "Today" title and date, plus a compact ring showing "N/5" with tick marks.
- Cards: Cosmic Mystery is a full-width feature card, and the other four games sit in a two-column grid.
- Each card has its own original SVG illustration (constellation, ringed planet, sun and crescent, black hole, letter tiles), an accent colour, difficulty, streak and a status chip with an icon.
- When everything is done, the closing line is "New games tomorrow."

**Motion** (`src/styles/motion.css`), all disabled under `prefers-reduced-motion`:
- Background: a slow star twinkle, a drifting nebula and an orbit line.
- Navigation and cards: page transitions, a staggered card entrance and card press feedback.
- Progress: the ring animation.
- Answers: a correct-answer glow and a gentle nudge on wrong answers.
- Cosmic Mystery: a clue reveal animation.
- Starspell: a tile pop, a row nudge for invalid words, key press feedback and the revealed-answer row.
- Results and dialogs: a staggered result panel and the dialog entrance.

**Results.** The heading uses the status term: Correct guess, Wrong guess or Answer revealed. The subtitle follows the outcome:

| Outcome | Subtitle |
|---|---|
| Correct guess | "Nicely done. Your streak continues." |
| Wrong guess or Answer revealed | "Challenge completed. The streak starts again tomorrow." |
| Archive (late) play | "Played later · doesn’t count toward the streak" |

**Calendar.** Today's games are no longer repeated under the calendar, because the home screen already shows them. With no day chosen, the page says "Pick a past day to see or replay its games." Tapping today's cell opens Today, and tapping a past day shows that day's five games. Day rows show the game art, a status chip and the Play / Continue / View action. The day marks no longer overlap the day numbers.

**Stats.**
- A compact selector offers All games plus the five games, as two rows of three so all six are always visible (long names wrap onto two lines on narrow phones).
- A circular accuracy display uses an animated arc, a star at the arc's end and an orbit ellipse.
- Four outcome tiles show Correct guesses, Wrong guesses, Revealed answers and Completed.
- A single game also shows Current and Longest streak, with the note "Consecutive days answered correctly". There is no overall streak.
- With nothing completed, accuracy shows "—" and the page says "No completed challenges yet."

**Cosmic Journal.**
- **One card at a time.** Each card has:
  - Topic art, the topic, the subject and the fact.
  - "The answer explained", loaded lazily from the device.
  - "Discovered <date> · <game>" and a "View challenge" link.
  - One of four card variants.
- **Navigation:** swipe (horizontal pointer drags only, `touch-action: pan-y`, so vertical scrolling is unaffected), previous and next arrows, and the ← / → keys. An "N of M" indicator is announced politely to screen readers. Newest discoveries come first. There is no auto-advance and no dots.
- **Rendering:** only the current card and its neighbours are rendered.
- **Date filter:** a calendar icon opens "Browse by date". The month grid marks days with discoveries, future days are disabled, and the filter uses the IST discovery date. It shows "Discovered <date>" with "Show all", has an empty state ("No discoveries on this date"), and works offline because it uses local data.
- **Facts stay hidden** until a challenge is completed.

**Settings.** The install instructions and the About section are removed. The manifest, service worker and browser install capability are unchanged; `beforeinstallprompt` is simply no longer intercepted. On narrow screens the account row wraps so the email stays on one line.

**Login.** "First sign-in requires internet" is removed. When offline, the error is "You’re offline. Connect to the internet to sign in."

**Copy.** Gameplay screens no longer mention time zones. Settings keeps "Daily at 7 PM IST" for the reminder, where the time zone matters.

## Reveal answer

**UX.**
- Each game has a quiet "Reveal answer" button:
  - Cosmic Mystery: under the guess actions.
  - Name That Space, Fact or Fiction and Event Horizon: under Submit.
  - Starspell: in the header row, in compact form.
- It opens the dialog "Reveal the answer?" with the text "Reveal the answer and discover the space fact? This will complete the challenge, but your streak will be broken." and two buttons, **Keep playing** and **Reveal answer**.
- **Cancel** (the button, ×, or Escape) changes nothing.
- **Confirm:**
  - Records a `reveal_answer` action, which finishes the game.
  - Shows the answer and explanation. Starspell shows the word in a dashed answer row; Cosmic Mystery shows all clues.
  - Unlocks the journal fact.
  - Marks the challenge completed but not correct.
  - Blocks any further input.

**Engine** (`supabase/functions/_shared/domain/engine.ts`).
- There is a new action `{ type: 'reveal_answer', at }` and a new outcome `revealed`.
- Replay accepts a reveal after any number of earlier moves, but it must be the last action. Anything after it, or a reveal on a finished game, is `INVALID_ACTION` (`ALREADY_FINISHED`).
- As before, the client never sends outcomes; the server recomputes them.

**Contracts and backend.**
- `contracts.ts` accepts the action (a strict object with exactly `type` and `at`).
- `OUTCOMES = ['won','lost','revealed']` drives the result and activity schemas.
- The only schema change is migration `202612220005_reveal_answer.sql`. It drops and re-adds the `game_attempts_result_check` constraint to allow `revealed`. No data is touched and no applied migration was edited.
- The merge rule (earliest terminal completion wins) and idempotency (duplicate mutation or identical actions return `unchanged`) are unchanged and tested with reveals.

**Offline and sync.** A reveal is an ordinary action in the outbox, so it works offline and syncs like any other move. The E2E suite covers this: it reveals offline and then checks the server stores `revealed`.

## Streaks and accuracy (`statistics.ts`)

**Streak rules:**
- A streak counts consecutive IST days whose challenge was **answered correctly on that day** (`won` with `streakEligible`).
- A wrong guess, a revealed answer or a missed day breaks it.
- An unfinished today keeps yesterday's streak until today ends or is completed without a correct answer.
- An archive completion never restores a streak.
- A correct answer made offline on its day stays eligible when it syncs later, because eligibility comes from the trusted completion date, not the sync time.
- Games are independent.

**Completed vs correct.** A completed challenge is `won`, `lost` or `revealed`; all three unlock the journal and show the explanation.

**Accuracy** is `won ÷ completed`. A reveal counts as completed but not correct. "All games" pools the totals rather than averaging the five games. "—" is shown when nothing is completed.

**Existing history.** Streaks and stats are not stored. Existing history is therefore re-read under the new rule without modifying any attempt, and the unit tests cover this.

## Dev and test tooling (not shipped)

- `scripts/dev/local-stack.ts`:
  - Records applied migrations in `starstuff_dev.applied_migrations`.
  - On start, applies any newer migration to an existing `starstuff_dev` database, so local progress survives the upgrade.
  - A database from before this tracking is assumed to have migrations up to `202612210004`.
- Optional environment variables let the test suites run beside a running dev stack, on their own port and data directory:

  | Variable | Used by |
  |---|---|
  | `STARSTUFF_PG_DATA_DIR` | `local-db.ts` |
  | `STARSTUFF_E2E_API_PORT` | `playwright.config.ts`, `tests/e2e/helpers.ts` |

  They work together with the existing `STARSTUFF_TEST_PG_PORT`.
- E2E screenshots now go to `docs/screenshots/refinement/`. The earlier set stays in `docs/screenshots/phase-2/`.

## Tests (executed on this machine, 2026-12-22)

The test databases ran on an isolated embedded PostgreSQL cluster, with `STARSTUFF_TEST_PG_PORT=54349 STARSTUFF_PG_DATA_DIR=.local/pg-data-alt` and E2E on `STARSTUFF_E2E_API_PORT=54331`, because the owner's own dev stack was running on the default ports.

| Gate | Result |
|---|---|
| `npm run check` (lint, typecheck of 4 projects, unit and web tests, content validation and media) | Pass. Unit and web: 154 tests in 11 files. Content: 5 games, 0 errors. |
| `npm run test:db` (pgTAP) | Pass: 4 files, 155 assertions. |
| `npm run test:integration` | Pass: 32 tests. |
| `npm run check:edge` and `npm run test:edge` | Pass: 4 tests. |
| `npx playwright test` (Chromium mobile and WebKit iPhone) | 45 passed, 1 skipped (keyboard tabbing on WebKit, by design). |

New or changed coverage:

- **Unit** (`engine.test.ts`, `statistics.test.ts`, `contracts.test.ts`):
  - Reveal in all five games: Cosmic Mystery clues, a reveal after a finished game, a late reveal, a malformed reveal.
  - The streak rules: consecutive days; broken by a wrong guess, a reveal or a missed day; unfinished today keeps the streak; late play doesn't restore it; games are independent; history is recalculated.
  - Pooled accuracy, and `null` with nothing completed.
  - The contract shape.
- **pgTAP** (`merge.test.sql`):
  - A revealed result is stored.
  - A duplicate reveal returns `unchanged`, and a later win returns `remote_current`.
  - The activity status is `revealed`, and an earlier win still prevails.
- **Integration** (`api.test.ts`):
  - A reveal after a wrong guess is idempotent, completed on the day, and gives a streak of 0.
  - Any action after a reveal is rejected, and a malformed reveal returns 400.
  - An archive reveal is not streak-eligible.
- **E2E** (`tests/e2e/refinement.spec.ts`, new):
  - **Reveal:**
    - Reveal in each of the five games; the server stores `revealed`, and the result survives a reload.
    - Reveal cancel, by button and by Escape.
    - Starspell reveal after a guess.
  - **Statuses, streaks and accuracy:**
    - The status terms on Today and Calendar.
    - Streaks after a correct guess, a wrong guess, a reveal and an unfinished game.
    - An archive correct answer is labelled "Played later".
    - Accuracy with reveals (pooled 50%; 0%, 100% and "—" per game).
    - Stats game selection; no overall streak.
  - **Offline:** an offline correct answer and an offline reveal, a deliberate delay, then sync. Both are stored, and the correct answer stays streak-eligible.
  - **Journal:**
    - Newest first; only neighbouring cards rendered.
    - Arrows, keyboard, swipe both ways, and a vertical drag that doesn't change the card.
    - The date filter, its empty state and "Show all".
    - Offline browsing and filtering.
    - No facts from unfinished challenges.
  - **IST midnight rollover:** with Playwright's clock moved to the next IST midnight while offline, Today shows the new date and five unplayed games. Yesterday's correct answer keeps the streak while today is unfinished.
  - **Service-worker update:** a changed `sw.js` produces "Update ready."; Update reloads into the new worker, and none is left waiting.
  - **Existing specs** were updated for the new terms, the progress ring, the journal carousel and Stats.

## Screenshots

All of these are in `docs/screenshots/refinement/` and were reviewed:

- **E2E captures** (mobile 390×844 unless the name gives a width), regenerated by `npm run test:e2e`:
  - Today: `today`, `today-statuses`, `today-{320,360,375,390,430,768,1440}`.
  - Every game, plus results: `result-*-{correct,incorrect,revealed}`.
  - Reveal dialog: `reveal-confirm`.
  - Journal: `journal`, `journal-card`, `journal-filtered`, `journal-filter-empty`, `journal-empty`.
  - Stats: `stats`, `stats-all`, `stats-game`.
  - Other: `calendar`, `settings`, login, offline and error states, `update-ready`.
- **Width captures** in `widths/`: Today, Calendar, Journal, Stats (all and single game) and Settings at 320, 375, 414, 430, 768 and 1440, plus a desktop revealed result.
- **Date picker:** `journal-date-picker`.

Issues found in review and fixed:

- The art overlapped the percentage in single-game Stats.
- The email wrapped mid-word in Settings at 320px.
- Calendar marks overlapped the day numbers.
- The Journal topic art was cropped on wide cards. It now scales to fit, and the art area grows slightly with width.
- An animated gradient text sheen was replaced with a glow.

## Known limitations

- **Unchanged from Phase 2:**
  - Auth is emulated locally.
  - Nothing is deployed.
  - There has been no testing on real iPhone or Android devices.
  - Web Push delivery is unverified.
  - Browser storage can be evicted.
- **The rollover test** moves the browser clock, not the server's. It runs offline so the real-time server cannot pull the day back. Multi-day server-side streak histories are covered by unit tests, because the backend only records on-day results in real time.
- **The SW update test** runs in Chromium only, and simulates a new release by changing the served `sw.js`.
- **Hosted step:** apply migration `202612220005_reveal_answer.sql` with `supabase db push` before deploying this frontend. An older backend rejects `reveal_answer`.
