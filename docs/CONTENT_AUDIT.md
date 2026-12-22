# Content audit

## Generated summary

<!-- AUTO-GENERATED:BEGIN (npm run content:audit) -->
Generated 2026-12-21T15:44:17.798Z for pack `initial-v1`.

Pack target (content/content-targets.json) and eventual per-game target. Manifest status: `reviewed`.

| Game | Drafted records | Easy | Medium | Hard | Passed batches | In this pack | Pack file | Eventual target | Status vs eventual | Pack file SHA-256 |
|---|---:|---:|---:|---:|---:|---:|---|---:|---|---|
| cosmic_mystery | 100 | 30 | 45 | 25 | 5/5 | 100 | validated | 100 | complete | `a846d237938398ac…` |
| name_that_space | 20 | 6 | 9 | 5 | 1/5 | 20 | validated | 100 | in_progress | `fad4937b98ecc865…` |
| fact_or_fiction | 20 | 6 | 9 | 5 | 1/5 | 20 | validated | 100 | in_progress | `76082282056805f0…` |
| space_trivia | 20 | 6 | 9 | 5 | 1/5 | 20 | validated | 100 | in_progress | `a4d61aefcdae8e57…` |
| starspell | 20 | 6 | 9 | 5 | 1/5 | 20 | validated | 100 | in_progress | `b3b3257ff3fbba9d…` |

Engineering readiness (pack `initial-v1`, 180 records): **READY**. Full question bank: **180/500** (incomplete).

Source ledger entries: 278. Asset ledger entries: 20.

### cosmic_mystery

Topics: stellar_physics 17, compact_objects 9, galaxies 12, cosmology 7, gravity 11, planetary 22, observation 10, solar 6, exploration 6.

Answer word counts: one-word 52, two-word 48, other 0.

Mechanical near-duplicate candidates (token Jaccard; for semantic review): 0.

### name_that_space

Topics: stellar_physics 5, galaxies 6, gravity 1, planetary 6, solar 2.

Mechanical near-duplicate candidates (token Jaccard; for semantic review): 0.

### fact_or_fiction

Topics: stellar_physics 2, compact_objects 2, gravity 2, planetary 9, observation 2, solar 2, astrobiology 1.

Mechanical near-duplicate candidates (token Jaccard; for semantic review): 0.

### space_trivia

Topics: stellar_physics 1, compact_objects 1, galaxies 1, cosmology 1, gravity 3, planetary 4, observation 4, solar 2, exploration 2, astrobiology 1.

Mechanical near-duplicate candidates (token Jaccard; for semantic review): 0.

### starspell

Topics: stellar_physics 4, compact_objects 1, galaxies 2, gravity 2, planetary 5, observation 3, solar 2, exploration 1.

Mechanical near-duplicate candidates (token Jaccard; for semantic review): 0.
<!-- AUTO-GENERATED:END -->

## Semantic review log (hand-written)

This section is kept by hand, separate from the generated summary above. All review here is an AI-assisted fact-check and solvability pass done by Claude Code against cached copies of the retrieved source pages (NASA Science and OpenStax *Astronomy 2e*). It is **not** an independent human or expert review, and no record should be described as expert-verified.

Review method for each batch: try to solve each record clue by clue without looking at the answer; list other answers a player could fairly give and add them as aliases or rejected answers; check every claim in the explanation, fact and clues against an anchor phrase in the cached source text (the builder fails if an anchor is missing); simplify clues that were too obscure; confirm hard records cite at least two sources.

Staged plan (owner override of 2026-12-21, see `docs/STAGED_CONTENT_PLAN.md`): the eventual target is 100 records per game (500 total). Pack `initial-v1` holds Cosmic Mystery batches 1–5 and batch 1 of each other game: **180 records**. It is engineering-ready; the full bank is not complete.

### Cosmic Mystery — status: complete under the staged plan (100 / 100)

| Batch | IDs | Easy/Med/Hard | Reviewed | Validation | Notable fixes during review |
|---:|---|---|---|---|---|
| 1 | cm-0001..cm-0020 | 6/9/5 | 2026-12-21 | PASS, 0 errors, 0 warnings | Elliptical-galaxy "largest" claim reworded to the sourced 10^13 solar-mass figure; Zwicky 1933 anchor added. |
| 2 | cm-0021..cm-0040 | 6/9/5 | 2026-12-21 | PASS, 0/0 | SN 1987A "closest since the telescope" claim was unsupported; replaced with "most detailed information on a type II supernova". "Ripples in spacetime" alias removed because it leaked into a clue. |
| 3 | cm-0041..cm-0060 | 6/9/5 | 2026-12-21 | PASS, 0/0 | Radio-telescope fact replaced (the "clouds" anchor was about visible light) with the NRAO 100 m West Virginia fact. Unsupported qualifier removed from the Andromeda fact. Pluto and Ceres typo aliases removed (too short or too close to rejected answers). |
| 4 | cm-0061..cm-0080 | 6/9/5 | 2026-12-21 | PASS, 0/0 | Andromeda clue leaked "M31"; rewritten to "moving toward us" with OpenStax 26.5 evidence. Plan change: Heat death had no naming source, so it swapped slots with Big Crunch (cm-0078 Big Crunch, cm-0117 Heat death). |
| 5 | cm-0081..cm-0100 | 6/9/5 | 2026-12-21 | PASS, 0/0 | Meteor clue leaked the "shooting star" alias and was rewritten. Kuiper Belt fact "Arrokoth is the most distant flyby" was not in the source; replaced with the sourced New Horizons flyby date (Jan. 1, 2019). |

Cumulative: 100 records, 30 easy / 45 medium / 25 hard (on quota). Topic counts follow the deviation documented in `work/topic-plan.md`. Re-validated under the staged tooling on 2026-12-21 (PASS, including the new cross-game check). Topic-plan slots cm-0101..cm-0200 are unused reserve ideas, not commitments.

### Name That Space — batch 1 of 5 (20 / 100)

| Batch | IDs | Easy/Med/Hard | Reviewed | Validation | Notable fixes during review |
|---:|---|---|---|---|---|
| 1 | nts-0001..nts-0020 | 6/9/5 | 2026-12-21 | PASS 0/0; media PASS 20/20 | See notes below. |

- **Correct positions:** a/b/c/d = 5/5/5/5.
- **Image sources:** every image is a real photograph or spacecraft or telescope image. 13 come from the NASA Image and Video Library, each with its NASA ID recorded; this includes the Webb images carina_nebula and webb_first_deep_field. 7 are the lead image of a NASA Hubble Messier catalog page. There are no AI or illustrative images and no watermark removal.
- **Rights:**
  - NASA-only images follow the NASA media usage guidelines (generally not subject to U.S. copyright).
  - Images with an ESA or CSA partner credit are additionally marked CC BY 4.0, and the full credit is shown with the image.
  - Credits were checked so they do not reveal the answer before the player responds.
- **Processing:** files are re-encoded to WebP at 1200 px or less on the long edge, with the EXIF stripped. There is no cropping beyond resizing and no edits to content. Hashes are recorded in `content/evidence/asset-ledger.jsonl` and `content/licenses/media-credits.json`.
- **Rejected candidates:**
  - The 1995 Pillars of Creation scan had a printed caption naming the nebula; replaced with the M16 Messier page image.
  - Mars PIA01249 was only 335 px, and one GSFC Mars version had labelled features; the unlabelled e000332 image was used instead.
  - The Orion Nebula credit names the "Orion Treasury Project", which would leak the answer; the subject was replaced with the Webb Carina image.
- **Content changes:**
  - nts-0013 (Io) originally used the lava-fountain fact, a near-duplicate of cm-0027. Its fact was changed to Galileo's 1610 discovery.
  - Two weak evidence anchors were replaced with specific passages (the M1 object type, and the OpenStax dark-nebula passage for the Horsehead).
- **Known limitation:** 8 of the 20 images (17–100 KB) encode below the 150 KB target even at quality 92. They are mostly images with large dark backgrounds: nts-0001, 0002, 0003, 0006, 0008, 0010, 0012 and 0020. That band is a target, not a gate; every file is 450 KB or less and decodes correctly.

### Fact or Fiction — batch 1 of 5 (20 / 100)

| Batch | IDs | Easy/Med/Hard | True/False | Reviewed | Validation | Notable fixes during review |
|---:|---|---|---|---|---|---|
| 1 | fof-0001..fof-0020 | 6/9/5 | 10/10 (E 3/3, M 5/4, H 2/3) | 2026-12-21 | PASS 0/0 | fof-0001 was reworded from "summer because Earth is closest" to "seasons mainly because distance changes", so it is false for both hemispheres. |

- **Answer labels:** every label is a subject (for example "Seasons" or "Black hole gravity"), never "Fact" or "Fiction". Each false statement has a single false premise and a corrected statement.
- **Overlap with Cosmic Mystery:** statements were chosen to avoid recycling its facts. For example, no Venus day length, Moon drift, lookback time, or lensing as a dark-matter map. The cross-game check found no near-duplicates.
- **fof-0015** says "planet" and "surface" deliberately, because some moons may hide underground oceans.

### Event Horizon (space_trivia) — batch 1 of 5 (20 / 100)

| Batch | IDs | Easy/Med/Hard | Calculation | Reviewed | Validation | Notable fixes during review |
|---:|---|---|---|---|---|---|
| 1 | et-0001..et-0020 | 6/9/5 | 1 (et-0007, Medium) | 2026-12-21 | PASS 0/0 | et-0004's fact (Sun's age) was a near-duplicate of fof-0002 and was replaced with the core-density fact. An unsourced "26,000 light-years" figure was removed from an et-0020 rationale. |

- **Correct positions:** a/b/c/d = 5/5/5/5.
- **Calculation et-0007:** all inputs are given (12 light-minutes one way). The round trip is 2 × 12 = 24 minutes, checked with a script. Each distractor maps to a plausible mistake: 12 (one way only), 6 (halved), and "under one second" (assuming radio is instant).
- **Avoiding repeated subjects:** questions deliberately avoid subjects Cosmic Mystery already answers directly, including Pluto's reclassification, the pulsar lighthouse, Venus's greenhouse effect, Webb at L2, transit dimming, meteors and Enceladus. Where a concept recurs, the angle differs: for example, dark matter from Milky Way orbit speeds versus Zwicky's clusters.

### Starspell — batch 1 of 5 (20 / 100)

| Batch | IDs | Easy/Med/Hard | Lengths 4/5/6/7/8/9 | Reviewed | Validation | Notable fixes during review |
|---:|---|---|---|---|---|---|
| 1 | ss-0001..ss-0020 | 6/9/5 | 4/3/6/3/3/1 | 2026-12-21 | PASS 0/0 (frozen dictionary) | "Flare" was dropped because its only good fact repeated cm-0087; "Corona" replaced it. Two unsourced phrases were removed: SN 1987A as "closest in centuries", and quasars "billions of light-years" away. |

- **Dictionary guesses-v1** (frozen):
  - **Source:** SCOWL 2020.12.07. The archive SHA-256 is pinned, and its MD5 matches the value SourceForge publishes.
  - **Selection:** the english, american, british and british_z categories, sub-categories words and upper, sizes up to 60. Upstream profane and offensive lists are removed.
  - **Additions:** 20 astronomy terms in `content/wordlists/science-extras.txt`, such as hubble, kuiper and redshift, so later targets stay inside guesses-v1.
  - **Counts:** 56,449 words of 4–9 letters.
  - **Lock:** `content/wordlists/guesses-v1.lock.json` stores the hash of every output file and of `wordlist.generated.ts`. `npm run content:wordlist` refuses to change them.
  - **License:** full text in `content/licenses/wordlist-license.txt`; the pin is in `content/licenses/wordlist-source.json`.
- **Overlap:** facts for words that are also Cosmic Mystery answers (Mars, Venus, Moon, Comet, Pulsar, Quasar, Nova, Supernova, Gravity, Orbit, Nebula) were chosen to differ from the Cosmic Mystery facts.

### Remaining work for the full bank (not part of this session)

These IDs are not yet written:
- nts-0021..nts-0100 (80 images still to be acquired)
- fof-0021..fof-0100 (even batches use a mirrored true/false pattern: Medium 4T/5F, Hard 3T/2F)
- et-0021..et-0100 (calculation Medium in batches 2–5)
- ss-0021..ss-0100 (targets must already be in guesses-v1)

Continue with `--pack <extension pack>` as described in `docs/STAGED_CONTENT_PLAN.md`.
