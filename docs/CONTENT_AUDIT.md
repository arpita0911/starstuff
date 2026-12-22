# Content audit

## Generated summary

<!-- AUTO-GENERATED:BEGIN (npm run content:audit) -->
Generated 2026-12-22T18:06:41.106Z for pack `ext-20261222-4`.

Pack target (content/content-targets.json) and eventual per-game target. Manifest status: `reviewed`.

| Game | Drafted records | Easy | Medium | Hard | Passed batches | In this pack | Pack file | Eventual target | Status vs eventual | Pack file SHA-256 |
|---|---:|---:|---:|---:|---:|---:|---|---:|---|---|
| cosmic_mystery | 100 | 30 | 45 | 25 | 5/5 | 0 | validated | 100 | complete | `37517e5f3dc66819…` |
| name_that_space | 100 | 30 | 45 | 25 | 5/5 | 0 | validated | 100 | complete | `37517e5f3dc66819…` |
| fact_or_fiction | 100 | 30 | 45 | 25 | 5/5 | 0 | validated | 100 | complete | `37517e5f3dc66819…` |
| space_trivia | 100 | 30 | 45 | 25 | 5/5 | 0 | validated | 100 | complete | `37517e5f3dc66819…` |
| starspell | 100 | 30 | 45 | 25 | 5/5 | 80 | validated | 100 | complete | `b5fa35852af4493d…` |

Engineering readiness (pack `ext-20261222-4`, 80 records): **READY**. Full question bank: **500/500** (complete).

Source ledger entries: 688. Asset ledger entries: 100.

### cosmic_mystery

Topics: stellar_physics 17, compact_objects 9, galaxies 12, cosmology 7, gravity 11, planetary 22, observation 10, solar 6, exploration 6.

Answer word counts: one-word 52, two-word 48, other 0.

Mechanical near-duplicate candidates (token Jaccard; for semantic review): 0.

### name_that_space

Topics: stellar_physics 24, galaxies 21, cosmology 1, gravity 1, planetary 45, observation 1, solar 7.

Mechanical near-duplicate candidates (token Jaccard; for semantic review): 1.

- fact: nts-0018 ~ nts-0091 (0.57)

### fact_or_fiction

Topics: stellar_physics 9, compact_objects 6, galaxies 4, cosmology 5, gravity 6, planetary 42, observation 12, solar 9, exploration 2, astrobiology 5.

Mechanical near-duplicate candidates (token Jaccard; for semantic review): 0.

### space_trivia

Topics: stellar_physics 7, compact_objects 7, galaxies 5, cosmology 4, gravity 9, planetary 31, observation 17, solar 9, exploration 6, astrobiology 5.

Mechanical near-duplicate candidates (token Jaccard; for semantic review): 0.

### starspell

Topics: stellar_physics 15, compact_objects 5, galaxies 7, cosmology 11, gravity 6, planetary 26, observation 20, solar 6, exploration 2, astrobiology 2.

Mechanical near-duplicate candidates (token Jaccard; for semantic review): 0.
<!-- AUTO-GENERATED:END -->

## Semantic review log (hand-written)

This section is kept by hand, separate from the generated summary above. All review here is an AI-assisted fact-check and solvability pass done by Claude Code against cached copies of the retrieved source pages (NASA Science and OpenStax *Astronomy 2e*). It is **not** an independent human or expert review, and no record should be described as expert-verified.

Review method for each batch: try to solve each record clue by clue without looking at the answer; list other answers a player could fairly give and add them as aliases or rejected answers; check every claim in the explanation, fact and clues against an anchor phrase in the cached source text (the builder fails if an anchor is missing); simplify clues that were too obscure; confirm hard records cite at least two sources.

Staged plan (owner override of 2026-12-21, see `docs/STAGED_CONTENT_PLAN.md`): the eventual target is 100 records per game (500 total). Pack `initial-v1` holds Cosmic Mystery batches 1–5 and batch 1 of each other game: **180 records**. On 2026-12-22 batches 2–5 of the other four games were added as four immutable single-game extension packs (`ext-20261222-1` Name That Space, `-2` Fact or Fiction, `-3` Event Horizon, `-4` Starspell; 80 records each). The full bank is now **complete at 500 / 500** (100 per game, 30/45/25 each), and every pack is engineering-ready.

### Cosmic Mystery — status: complete under the staged plan (100 / 100)

| Batch | IDs | Easy/Med/Hard | Reviewed | Validation | Notable fixes during review |
|---:|---|---|---|---|---|
| 1 | cm-0001..cm-0020 | 6/9/5 | 2026-12-21 | PASS, 0 errors, 0 warnings | Elliptical-galaxy "largest" claim reworded to the sourced 10^13 solar-mass figure; Zwicky 1933 anchor added. |
| 2 | cm-0021..cm-0040 | 6/9/5 | 2026-12-21 | PASS, 0/0 | SN 1987A "closest since the telescope" claim was unsupported; replaced with "most detailed information on a type II supernova". "Ripples in spacetime" alias removed because it leaked into a clue. |
| 3 | cm-0041..cm-0060 | 6/9/5 | 2026-12-21 | PASS, 0/0 | Radio-telescope fact replaced (the "clouds" anchor was about visible light) with the NRAO 100 m West Virginia fact. Unsupported qualifier removed from the Andromeda fact. Pluto and Ceres typo aliases removed (too short or too close to rejected answers). |
| 4 | cm-0061..cm-0080 | 6/9/5 | 2026-12-21 | PASS, 0/0 | Andromeda clue leaked "M31"; rewritten to "moving toward us" with OpenStax 26.5 evidence. Plan change: Heat death had no naming source, so it swapped slots with Big Crunch (cm-0078 Big Crunch, cm-0117 Heat death). |
| 5 | cm-0081..cm-0100 | 6/9/5 | 2026-12-21 | PASS, 0/0 | Meteor clue leaked the "shooting star" alias and was rewritten. Kuiper Belt fact "Arrokoth is the most distant flyby" was not in the source; replaced with the sourced New Horizons flyby date (Jan. 1, 2019). |

Cumulative: 100 records, 30 easy / 45 medium / 25 hard (on quota). Topic counts follow the deviation documented in `work/topic-plan.md`. Re-validated under the staged tooling on 2026-12-21 (PASS, including the new cross-game check). Topic-plan slots cm-0101..cm-0200 are unused reserve ideas, not commitments.

### Name That Space — status: complete (100 / 100)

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

#### Batches 2–5 (pack `ext-20261222-1`, reviewed 2026-12-22)

| Batch | IDs | Easy/Med/Hard | Validation |
|---:|---|---|---|
| 2 | nts-0021..nts-0040 | 6/9/5 | PASS 0/0; media PASS |
| 3 | nts-0041..nts-0060 | 6/9/5 | PASS 0/0; media PASS |
| 4 | nts-0061..nts-0080 | 6/9/5 | PASS 0/0; media PASS |
| 5 | nts-0081..nts-0100 | 6/9/5 | PASS 0/0; media PASS |

- **Correct positions:** a/b/c/d = 20/20/20/20 across the 80 new records (25 each over all 100).
- **Images:** 80 real NASA, Hubble, Webb, Cassini, Voyager, Galileo, SDO and other mission images (NASA Image and Video Library IDs or NASA Science asset pages). Licenses: 57 NASA media usage guidelines; 23 CC BY 4.0 with partner credit (22 ESA, 1 ESO) plus NASA guidelines. 80 WebP files, about 11.7 MB total, largest 425 KB. Every image was inspected visually for printed labels, captions, banners and watermarks.
- **Rejected candidates (examples):** a Saturn north-pole frame that did not show the hexagon and a two-panel comparison (replaced by PIA14646); a Tethys file that was a coverage map (PIA08291 used); a Hoag's Object rendition with its name printed on it (an unlabelled rendition used); a coronal-hole image with a viewer watermark and labels (e000759 used); a Trifid image with a "New Image" banner; an Eta Carinae file whose provenance could not be confirmed (PIA20294 used).
- **Content changes:** answer labels aligned with option text (nts-0065, 0093, 0100); a second source added to hard records that had one; nts-0094's options reordered to keep positions balanced; OpenStax section titles corrected from the cached page headers.
- **Accepted semantic overlap:** nts-0089 (far side of the Moon) and fof-0014 share a subject; the facts differ (similarity 0.69 after rewording).

### Fact or Fiction — status: complete (100 / 100)

| Batch | IDs | Easy/Med/Hard | True/False | Reviewed | Validation | Notable fixes during review |
|---:|---|---|---|---|---|---|
| 1 | fof-0001..fof-0020 | 6/9/5 | 10/10 (E 3/3, M 5/4, H 2/3) | 2026-12-21 | PASS 0/0 | fof-0001 was reworded from "summer because Earth is closest" to "seasons mainly because distance changes", so it is false for both hemispheres. |

- **Answer labels:** every label is a subject (for example "Seasons" or "Black hole gravity"), never "Fact" or "Fiction". Each false statement has a single false premise and a corrected statement.
- **Overlap with Cosmic Mystery:** statements were chosen to avoid recycling its facts. For example, no Venus day length, Moon drift, lookback time, or lensing as a dark-matter map. The cross-game check found no near-duplicates.
- **fof-0015** says "planet" and "surface" deliberately, because some moons may hide underground oceans.

#### Batches 2–5 (pack `ext-20261222-2`, reviewed 2026-12-22)

| Batch | IDs | Easy/Med/Hard | True/False (E, M, H) | Validation |
|---:|---|---|---|---|
| 2 | fof-0021..fof-0040 | 6/9/5 | 10/10 (3/3, 4/5, 3/2) | PASS 0/0 |
| 3 | fof-0041..fof-0060 | 6/9/5 | 10/10 (3/3, 5/4, 2/3) | PASS 0/0 |
| 4 | fof-0061..fof-0080 | 6/9/5 | 10/10 (3/3, 4/5, 3/2) | PASS 0/0 |
| 5 | fof-0081..fof-0100 | 6/9/5 | 10/10 (3/3, 5/4, 2/3) | PASS 0/0 |

- **Overall:** 50 true / 50 false across all 100. Every false statement has a corrected statement.
- **Duplicates fixed during review:** fof-0022 (Venus brightness, ~ss-0007), fof-0045 (Neptune, ~fof-0009), fof-0049 (red giant, ~fof-0017), fof-0044 (~cm-0086), fof-0069 (Vesta size, exact duplicate of ss-0014), fof-0086 (~cm-0005) were given different facts.
- **Balance fixes:** batch 2 initially had too many false Easy and Medium statements; fof-0025 and fof-0033 were rewritten as true statements.
- **Removed as unverifiable:** several attractive but unsourced details (for example a storm at the centre of Saturn's hexagon and a King Arthur naming claim).

### Event Horizon (space_trivia) — status: complete (100 / 100)

| Batch | IDs | Easy/Med/Hard | Calculation | Reviewed | Validation | Notable fixes during review |
|---:|---|---|---|---|---|---|
| 1 | et-0001..et-0020 | 6/9/5 | 1 (et-0007, Medium) | 2026-12-21 | PASS 0/0 | et-0004's fact (Sun's age) was a near-duplicate of fof-0002 and was replaced with the core-density fact. An unsourced "26,000 light-years" figure was removed from an et-0020 rationale. |

- **Correct positions:** a/b/c/d = 5/5/5/5.
- **Calculation et-0007:** all inputs are given (12 light-minutes one way). The round trip is 2 × 12 = 24 minutes, checked with a script. Each distractor maps to a plausible mistake: 12 (one way only), 6 (halved), and "under one second" (assuming radio is instant).
- **Avoiding repeated subjects:** questions deliberately avoid subjects Cosmic Mystery already answers directly, including Pluto's reclassification, the pulsar lighthouse, Venus's greenhouse effect, Webb at L2, transit dimming, meteors and Enceladus. Where a concept recurs, the angle differs: for example, dark matter from Milky Way orbit speeds versus Zwicky's clusters.

#### Batches 2–5 (pack `ext-20261222-3`, reviewed 2026-12-22)

| Batch | IDs | Easy/Med/Hard | Calculation | Validation |
|---:|---|---|---|---|
| 2 | et-0021..et-0040 | 6/9/5 | et-0033, Medium (300 ÷ 6 = 50 lb on the Moon) | PASS 0/0 |
| 3 | et-0041..et-0060 | 6/9/5 | et-0054, Medium (117 × 2 = 234 Earth days on Venus) | PASS 0/0 |
| 4 | et-0061..et-0080 | 6/9/5 | et-0079, Hard (8 × 10 = 80 min = 1 h 20 min, sunlight to Saturn) | PASS 0/0 |
| 5 | et-0081..et-0100 | 6/9/5 | et-0100, Hard ((43 − 8) × 2 = 70 min round trip to Jupiter) | PASS 0/0 |

- **Correct positions:** a/b/c/d = 20/20/20/20 across the new 80 (25 each overall).
- **Calculations:** 5 in total (et-0007, 0033, 0054 Medium; et-0079, 0100 Hard). Every input is in the prompt, arithmetic was checked, and each distractor maps to a named mistake. `content/content-targets.json` gained `calculationHardFromBatch: 4` so batches 4–5 require a Hard calculation.
- **Facts replaced as near-duplicates:** et-0023 (~cm-0024, Moon drift), et-0033 (~fof-0046, then ~nts-0021, then ~ss-0001), et-0037 (~fof-0067), et-0073 (~cm-0080), et-0085 (~cm-0053).
- **Subject overlap with Cosmic Mystery:** batch 1 avoided some subjects that Cosmic Mystery answers directly. Batches 2–5 do ask about some of them (Venus's greenhouse effect et-0025, the pulsar lighthouse et-0057, transits et-0063, meteors et-0043, Enceladus et-0052/0085) from a different angle and with different facts; the automated check found no fact duplicates.

### Starspell — status: complete (100 / 100)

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

#### Batches 2–5 (pack `ext-20261222-4`, reviewed 2026-12-22)

| Batch | IDs | Easy / Medium / Hard words | Validation |
|---:|---|---|---|
| 2 | ss-0021..ss-0040 | earth pluto crater meteor aurora planet / photon plasma neutron helium methane ecliptic protostar parsec meteorite / magnetar kilonova blazar trojan centaur | PASS 0/0 |
| 3 | ss-0041..ss-0060 | saturn jupiter sunspot telescope rings astronaut / spectrum infrared ellipse nucleus fusion density cluster binary vacuum / lepton redshift baryon opacity positron | PASS 0/0 |
| 4 | ss-0061..ss-0080 | mercury neptune universe flare season lunar / halo cosmology basalt ammonia volcano kelvin radiation zenith proton / zodiacal limb resonance blueshift meson | PASS 0/0 |
| 5 | ss-0081..ss-0100 | solar dwarf astronomy dust giant spiral / frequency electron weight bulge hydrogen gamma molecule wave transient / starburst accretion aphelion gluon sidereal | PASS 0/0 |

- **Dictionary:** all 80 words are 4–9 letters and already in frozen `guesses-v1`; the dictionary and its lock were not changed and no new version is needed. 100 unique words across the game.
- **Hard records:** each cites two distinct source documents (not two entries of the same glossary).
- **Changes during review:** "exoplanet" was swapped for "parsec" (it duplicated et-0083's subject); placeholder anchors for trojan and centaur were replaced with real sentences; facts that repeated cm-0086, cm-0080, et-0026, et-0055, ss-0047 and fof-0005 were replaced; an unsourced Andromeda blueshift fact was removed.

### Full bank status (2026-12-22)

All 500 records are written, reviewed and validated: 100 per game, 30 easy / 45 medium / 25 hard each. Packs `initial-v1` and `ext-20261222-1`..`-4` are each READY in `content/audit-summary.json`. They were imported into a throwaway embedded PostgreSQL database (separate cluster and port), then re-imported: every re-import returned `unchanged`.
