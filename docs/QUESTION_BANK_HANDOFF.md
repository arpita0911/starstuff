# Question bank handoff

**Engineering readiness: READY (`initial-v1`, 180 records, plus extension packs `ext-20261222-1`..`-4`, 80 records each).**
**Full-bank readiness: COMPLETE (500 / 500; 100 per game, 30/45/25 each).**

The 2026-12-22 extension packs are described in [Extension packs (2026-12-22)](#extension-packs-2026-12-22) below; the sections after it describe `initial-v1` as originally handed off.

This handoff follows the owner's staged-content override of 2026-12-21, recorded in [STAGED_CONTENT_PLAN.md](STAGED_CONTENT_PLAN.md). Where the original Stage 0 specification in `docs/spec/` conflicts with that override, the override wins: the original requires five complete 200-record games before backend work. The original specification files are unchanged.

Phase 1 (backend) may start against `initial-v1`. It must follow the requirements in `STAGED_CONTENT_PLAN.md`:
- unequal per-game pools, with no hardcoded equal counts
- per-game schedules that handle running out of questions gracefully
- immutable extension packs imported without a rebuild or progress reset, and without changing past daily assignments
- the frozen `guesses-v1` dictionary

The next step is `docs/spec/PHASE_1_BACKEND_PROMPT.md`, read together with `STAGED_CONTENT_PLAN.md`.

## Extension packs (2026-12-22)

Four immutable, single-game extension packs complete the bank. Each manifest is `reviewed`, uses `dictionaryVersion: guesses-v1`, and declares zero records for the other four games (their files are `[]`).

| Pack | Game | IDs | Records | Easy/Med/Hard | Balance |
|---|---|---|---:|---|---|
| `ext-20261222-1` | Name That Space | nts-0021..nts-0100 | 80 | 24/36/20 | positions a/b/c/d 20 each; 80 images |
| `ext-20261222-2` | Fact or Fiction | fof-0021..fof-0100 | 80 | 24/36/20 | 40 true / 40 false (50/50 over the game) |
| `ext-20261222-3` | Event Horizon | et-0021..et-0100 | 80 | 24/36/20 | positions 20 each; 4 calculations (2 Medium, 2 Hard) |
| `ext-20261222-4` | Starspell | ss-0021..ss-0100 | 80 | 24/36/20 | 80 new unique words, all in frozen guesses-v1 |

Per game after all packs: 100 records, 30/45/25. Event Horizon has 5 calculations in total (et-0007, et-0033, et-0054 Medium; et-0079, et-0100 Hard). `content/content-targets.json` declares the four packs (batches 2–5) and `calculationHardFromBatch: 4`.

**Media:** 80 new WebP files `public/astro/nts-0021-*.webp` … `nts-0100-*.webp`, about 11.7 MB in total, largest 425 KB, 1,200 px or less on the long edge, EXIF stripped. Licenses: 57 NASA media usage guidelines; 23 CC BY 4.0 with partner credit (22 ESA, 1 ESO) shown with the image. Credits, ledger hashes and source URLs are in `content/licenses/media-credits.json` and `content/evidence/asset-ledger.jsonl` (100 entries).

**Dictionary:** unchanged. `guesses-v1` and its lock were not modified; no new dictionary version is needed.

### Importing the extension packs

1. **Deploy the static images first.** The 80 new `public/astro/nts-*.webp` files must be live on the hosted frontend before `ext-20261222-1` is imported, because a new question can be scheduled for the next unassigned day immediately after import.
2. Import in order, after `initial-v1`:
   ```
   npm run content:import -- --pack ext-20261222-1
   npm run content:import -- --pack ext-20261222-2
   npm run content:import -- --pack ext-20261222-3
   npm run content:import -- --pack ext-20261222-4
   ```
   Add `--dry-run` first to see what would change. A non-localhost target needs `--remote --confirm`; do this only when you have decided to update the hosted database. Re-importing an identical pack is a no-op (`unchanged`).
3. No rebuild, migration or progress reset is needed; existing daily assignments are not changed.

### Verification run (2026-12-22)

| Command | Result |
|---|---|
| `npm run content:validate -- --pack <ext pack> --game <g> --batch <n>` (16 batches) | PASS, 0 errors, 0 warnings, each checked against all previously passed records in every game |
| `npm run content:validate -- --pack ext-20261222-1` … `-4` | PASS (all five game files, media, dictionary) |
| `npm run content:media -- --pack ext-20261222-1 --batch 2..5` | PASS |
| `npm run content:audit -- --pack ext-20261222-1` … `-4` | each pack READY; full bank 500/500 |
| `npm run check` (lint, typecheck, `npm test`, initial-v1 validate and media) | PASS; 154 tests |
| `npm run test:db` | 4/4 pgTAP files, 155 assertions |
| `npm run test:integration` | 32 tests passed |
| `npm run check:edge`, `npm run test:edge` | PASS; 4 Deno tests |
| Isolated import (separate embedded cluster on its own port and data directory, throwaway database) | all five packs `imported` (180 + 4 × 80 = 500 questions); re-import of all five `unchanged`; counts identical; database dropped afterwards |

SHA-256 of the extension pack files (empty `[]` game files are all `37517e5f…b570`):

```
addf3ed1f227a206e4ba4d9b617bcaa368136e66847ffb727a19f280b6448510  content/packs/ext-20261222-1/manifest.json
ba72562087304cb6ffffc80c941e9ab2694551e4eaad816c2eca35162ef55733  content/packs/ext-20261222-1/name-that-space.json
f1cd2faccc0d2e8c7090195466e738cb31b6e7bd326b8a29f309156ba559a31e  content/packs/ext-20261222-2/manifest.json
7739f9dad830d8bd0c843862582ccb895e81711a507ea2aceb39a5d243af6f42  content/packs/ext-20261222-2/fact-or-fiction.json
ce7cd127307a129e74b59268e78cb0f5b666c1baa91edf72da5fc6a9936c00c0  content/packs/ext-20261222-3/manifest.json
e5656c035b3aa67d4ebaaac9569915d8422e43b9678f43dac76dcce9ff9d8d8a  content/packs/ext-20261222-3/space-trivia.json
531fca2f0b2a275d98ebb26e9bb3911617b429b49e640dc4f2c930b1073c2986  content/packs/ext-20261222-4/manifest.json
b5fa35852af4493d0beefdd7a3fd712fdcc0ca3b0aa9140c68fe64bce0287867  content/packs/ext-20261222-4/starspell.json
b9418bc2b83e56e8b3bcc5932aa143ea82d444384e8272a6c6df410aedddc8c1  content/evidence/asset-ledger.jsonl
27821cc52ed953c4d38b8c3d7c20e1163ac0db0d7289c97414fc723f1bda8a27  content/licenses/media-credits.json
89e6668bc5e7e05ef3c8c89c1e98d8ec3df1f11998badc52885e795e0ade68e5  content/content-targets.json
```

The source ledger now has 688 section entries across 284 distinct pages.

## Contents of `initial-v1`

Status is `reviewed` in `content/packs/initial-v1/manifest.json`.

| Game | gameId | File | Records | Easy/Med/Hard | Batches | Eventual target |
|---|---|---|---:|---|---|---:|
| Cosmic Mystery | cosmic_mystery | cosmic-mystery.json | 100 | 30/45/25 | 1–5 | 100 (complete) |
| Name That Space | name_that_space | name-that-space.json | 20 | 6/9/5 | 1 | 100 |
| Fact or Fiction | fact_or_fiction | fact-or-fiction.json | 20 | 6/9/5 | 1 | 100 |
| Event Horizon | space_trivia | space-trivia.json | 20 | 6/9/5 | 1 | 100 |
| Starspell | starspell | starspell.json | 20 | 6/9/5 | 1 | 100 |
| **Total** | | | **180** | 54/81/45 | | 500 |

Balance gates enforced for each batch:
- **Fact or Fiction:** 10 true and 10 false. Batch 1 splits them Easy 3/3, Medium 5/4, Hard 2/3.
- **Name That Space and Event Horizon:** each answer position a/b/c/d is correct 5 times.
- **Event Horizon:** exactly one calculation record, et-0007, Medium.
- **Cosmic Mystery:** every answer is one or two words.

## Media

- 20 WebP images in `public/astro/` (3,053,400 bytes total; 17–392 KB each). Every image is 1,200 px or less on its long edge and has its SHA-256 recorded.
- Rights and credits: `content/licenses/media-credits.json`. Source and processing ledger: `content/evidence/asset-ledger.jsonl`.
- Licenses:
  - 8 images use the NASA media usage guidelines.
  - 12 have ESA or CSA partner credits and are CC BY 4.0. Their credit must be shown with the image.
- The originals are not committed. They are kept in the git-ignored folder `content/incoming-media/` and can be downloaded again from the URLs in the ledger.

## Dictionary (`guesses-v1`, frozen)

- **Source:** SCOWL release 2020.12.07, from wordlist.aspell.net (upstream tag rel-2020.12.07, commit 5ef55f9).
  - Archive SHA-256 `5587667c…fb859cc`. Its MD5 matches the value SourceForge publishes.
  - Selection, extraction commands and the derived-list SHA-256 are in `content/licenses/wordlist-source.json`.
  - The full license is in `content/licenses/wordlist-license.txt`.
- **Selection:** the english, american, british and british_z categories; sub-categories words and upper; sizes up to 60. Upstream profane and offensive lists are removed.
- **Additions:** 20 astronomy terms in `content/wordlists/science-extras.txt`, plus every reviewed target.
- **Size:** 56,449 words in `content/wordlists/guesses-4.txt` … `guesses-9.txt`:

  | Letters | 4 | 5 | 6 | 7 | 8 | 9 |
  |---|---:|---:|---:|---:|---:|---:|
  | Words | 2,902 | 5,739 | 9,180 | 12,631 | 13,539 | 12,458 |

- **Generated module:** `supabase/functions/_shared/domain/wordlist.generated.ts`, which exports `isDictionaryWord` and `DICTIONARY_VERSION`.
- **Freeze:** `content/wordlists/guesses-v1.lock.json` pins every output. `npm run content:wordlist` only verifies a rebuild and refuses to change a locked output. Future Starspell targets must already be in guesses-v1; otherwise the specification's new-version migration applies.
- **Runtime:** no network access is needed.

## Verification run (2026-12-21)

| Command | Result |
|---|---|
| `npm run content:validate -- --pack initial-v1 --mark-reviewed` | PASS for all five games, media and dictionary. 0 errors, 0 warnings. Manifest marked reviewed. |
| `npm run content:validate -- --pack initial-v1 --game <g> --batch 1` (four new games) | PASS, 0/0. Cross-game near-duplicate check: one candidate (et-0004 vs fof-0002), resolved by replacing et-0004's fact. |
| `npm run content:media -- --pack initial-v1` | PASS, 20 records, 0 errors |
| `npm run content:wordlist -- --pack initial-v1` | Frozen. The rebuild reproduces all 7 locked outputs. |
| `npm run content:audit -- --pack initial-v1` | `content/audit-summary.json`, `content/progress.json` and `docs/CONTENT_AUDIT.md` updated |
| `npm test` | 56 tests passed |
| `npm run typecheck` | clean |

## SHA-256 of the final files

```
a846d237938398ac04acffbd0b291d4e008a7133f85763a79e01c80090e8f7c7  content/packs/initial-v1/cosmic-mystery.json
fad4937b98ecc865b4ad0e193a514891b2014cab138bd9158754317c080f3871  content/packs/initial-v1/name-that-space.json
76082282056805f04ededc34dd7c3dad90bdfc8d30b8d9a986ea33abae61b0c9  content/packs/initial-v1/fact-or-fiction.json
a4d61aefcdae8e572c9b3fbeb9da411e9aa2311024108bce6cdeaab102a3a469  content/packs/initial-v1/space-trivia.json
b3b3257ff3fbba9d8d614b96f5632d1abd32997a767488e51c93f2223a92246f  content/packs/initial-v1/starspell.json
f2f9d4a316681509b660992e077689af0f39ea60564da752c631cd72956be173  content/packs/initial-v1/manifest.json
57985576e375c134723952047f1ff028bd48810b0c0c247dbd1cd02b449e01c1  content/evidence/asset-ledger.jsonl
77c360eb3aa3ef5facc32173605d4ef958a99abd85caf6b4a001bb1cd639764f  content/licenses/media-credits.json
cc9cbd93bcad9978bf0a70f88088d9729f51239799564c3db543c6ee3da75560  content/wordlists/guesses-v1.lock.json
65be377e0c5adbc418240b8cdefe599ba74662249284f6d5515861dd3e1d0513  supabase/functions/_shared/domain/wordlist.generated.ts
67cda8596484eed49d090eafdedc6a09eb4357faf3d8630daaede90a20e2b084  content/content-targets.json
```

Per-batch hashes and validation timestamps are in `content/progress.json`.

## Sources

The evidence ledger `content/evidence/source-ledger.jsonl` has 278 section entries across 140 distinct pages:
- NASA Science pages (solar system, Universe, Imagine the Universe and the exoplanet glossary)
- NASA mission pages and the NASA Image and Video Library
- OpenStax *Astronomy 2e*
- WMAP

Every claim is tied to a quoted anchor phrase that the builder verifies against the cached page text. The cache is git-ignored.

## Limitations (please read)

- **Fact checking is AI-assisted.** It was a review by Claude Code against the retrieved pages. It is not an independent or expert human review, and no record should be presented as expert-verified.
- **The full bank is complete** (500 / 500) as of 2026-12-22. The extension packs are not deployed or imported into any hosted database; only the isolated local import test was run.
- **Cross-game subject overlap is allowed, fact overlap is not.** The same answer can appear in different games (for example Saturn in Cosmic Mystery, Name That Space and Starspell), as in `initial-v1`. Facts were checked across all games and near-duplicates were rewritten. Some new Event Horizon questions touch subjects that Cosmic Mystery also answers (see `CONTENT_AUDIT.md`).
- **Some images are small.** 8 of the 20 images encode below the 150 KB target size, mostly because they have dark backgrounds. The target is not a gate.
- **Profanity filtering relies on upstream.** Only SCOWL's own taboo lists were used, so some rare offensive words may remain.
- **Source availability was not re-checked online.** Source pages were not re-fetched at handoff time; the evidence is the dated cache taken during research.
