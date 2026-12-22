# Question bank handoff

**Engineering readiness: READY (staged pack `initial-v1`, 180 records).**
**Full-bank readiness: INCOMPLETE (180 / 500).**

This handoff follows the owner's staged-content override of 2026-12-21, recorded in [STAGED_CONTENT_PLAN.md](STAGED_CONTENT_PLAN.md). Where the original Stage 0 specification in `docs/spec/` conflicts with that override, the override wins: the original requires five complete 200-record games before backend work. The original specification files are unchanged.

Phase 1 (backend) may start against `initial-v1`. It must follow the requirements in `STAGED_CONTENT_PLAN.md`:
- unequal per-game pools, with no hardcoded equal counts
- per-game schedules that handle running out of questions gracefully
- immutable extension packs imported without a rebuild or progress reset, and without changing past daily assignments
- the frozen `guesses-v1` dictionary

The next step is `docs/spec/PHASE_1_BACKEND_PROMPT.md`, read together with `STAGED_CONTENT_PLAN.md`.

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
- **The full bank is incomplete.** These IDs are not written:
  - nts-0021..0100 (with their 80 images)
  - fof-0021..0100
  - et-0021..0100
  - ss-0021..0100

  They are to be added later as immutable extension packs, following `STAGED_CONTENT_PLAN.md`.
- **Some images are small.** 8 of the 20 images encode below the 150 KB target size, mostly because they have dark backgrounds. The target is not a gate.
- **Profanity filtering relies on upstream.** Only SCOWL's own taboo lists were used, so some rare offensive words may remain.
- **Source availability was not re-checked online.** Source pages were not re-fetched at handoff time; the evidence is the dated cache taken during research.
