# Staged content plan: owner override of 2026-12-21

This document records a temporary change to the development sequence that the owner directed on 2026-12-21. **Where it conflicts with `docs/spec/`, this document takes precedence.** The original handoff documents in `docs/spec/` are deliberately unchanged. Every other product, gameplay, architecture, quality and visual-design requirement in them still applies.

## 1. What changed

| Item | Original handoff (`docs/spec/`) | Current direction |
|---|---|---|
| Initial bank | 1,000 records: 200 per game, 60/90/50 | **180 records**: Cosmic Mystery 100 (30/45/25); Name That Space, Fact or Fiction, Event Horizon and Starspell 20 each (6/9/5) |
| Eventual bank | 1,000 | **500**: 100 per game (30/45/25 each) |
| Backend start | Only after the full bank is READY | After the 180-record engineering pack passes its gates |
| Later content | Extension packs (unspecified) | After backend, frontend and gameplay testing, the owner will separately ask for 80 more records for each of the four smaller games |

Per-batch rules are unchanged: 20 records per batch, 6 Easy / 9 Medium / 5 Hard. Within each batch:

- Fact or Fiction has 10 true and 10 false statements.
- Each multiple-choice game uses each of a/b/c/d as the correct option 5 times.
- Event Horizon has exactly one calculation (Medium in batches 1–6).

## 2. Two separate readiness levels

- **Engineering readiness** (gate for Phase 1 and Phase 2): pack `initial-v1` passes `npm run content:validate -- --pack initial-v1`. That means:
  - every game file is assembled from passed batches and matches the counts the pack declares
  - images are present, hashed and credited
  - the guesses-v1 dictionary is frozen and contains every Starspell target
  - the manifest is `reviewed`
- **Full question-bank readiness**: every game reaches its eventual target in `content/content-targets.json`. It is reported separately in `content/progress.json` (`readiness.fullBank`) and in `docs/CONTENT_AUDIT.md`.

`npm run content:audit -- --pack initial-v1` computes both levels.

## 3. Requirements for Phase 1 and Phase 2

These requirements apply in addition to the original Phase 1 and Phase 2 prompts. Where they conflict, this section wins.

1. **No equal-count assumptions.** Each game has its own content pool, its own count and its own daily schedule. Do not hardcode 200, 100, 20, or "same count for every game" anywhere in import, scheduling, API, sync or UI.
   - Import validates a pack against its own `manifest.json` counts. The manifest's per-game counts equal the records actually in the pack, and they may differ by game.
2. **Pools run out independently.** A game whose pool is exhausted for a day must degrade gracefully without blocking the other games. For example, it can show "no new challenge yet; replay from the calendar" instead of an error. The exact presentation follows the Phase 2 design language.
3. **Adding content without rebuilds.** New content arrives as additional immutable packs. Importing one must not:
   - require rebuilding or redeploying the frontend or backend code
   - reset any player progress, streaks or journal
   - alter any daily assignment already made
   Only future, unassigned days draw from the newly added records. Static media for a pack is deployed before the pack is imported. That step is a file upload, not a code rebuild.
4. **Stable IDs.** IDs never get reused or renumbered. Extension records continue each game's sequence (for example `nts-0021` onwards).
5. **Dictionary.** The Starspell dictionary `guesses-v1` is frozen. Future Starspell targets must already be in it; otherwise the spec's versioned-dictionary migration applies.

## 4. How later batches continue (content process)

- `content/content-targets.json` is the single source of the batch size and quota, each game's eventual total (100), and which global batch numbers each pack contains.
  - Batch N of a game always means IDs `(N-1)*20+1 .. N*20`.
- To add the next 80 records of a game:
  1. Declare a new pack (for example `ext-YYYYMMDD-1`) in `content-targets.json` with batches `[2, 3, 4, 5]` for that game.
  2. Draft each batch under `content/drafts/<pack>/<game-stem>/`.
  3. Validate each batch with `content:validate --pack <pack> --game <game> --batch N`. It checks for duplicates against every passed batch of that game in every pack, and against the other games.
  4. Assemble the pack and validate it.
- `content/progress.json` keeps per-game checkpoints across packs (batch, pack, SHA-256, validation result) plus the remaining IDs up to the eventual target. A run that stops part-way resumes from the first unpassed batch.
- Research evidence accumulates in:
  - `content/evidence/source-ledger.jsonl` (sources)
  - `content/evidence/asset-ledger.jsonl` (images)
  - each game's `content/drafts/initial-v1/<game>/work/` folder (authoring files, source registry, topic plans)
  Later batches check new subjects against these records to avoid repeating objects, images, words or facts.
