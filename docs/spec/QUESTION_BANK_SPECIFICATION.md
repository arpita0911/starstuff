# STARSTUFF — Question bank production and verification protocol
Revision 1.2 FINAL | Companion to STARSTUFF_MASTER_SPECIFICATION.md

This is the required Stage 0 question-bank production guide and schema contract for Claude Code. Claude Code creates and researches 1,000 distinct challenges, 200 per each game, in five sequential game runs BEFORE backend development. Read PHASE_0_QUESTION_BANK_PROMPT.md for execution and question_bank_prompts/01–05 for game-specific quotas and workflows. Do not reuse the older 20-question sample as approved content; regenerate it under this easier rubric. Production must not launch with fixtures or unverified AI output. Do not make an AI request at runtime. The bank is authored offline in the project, validated, checked into source control, and published to Supabase. Real images are stored as static files; do not depend on hotlinks. The owner can later add a new pack without rewriting the app.

## A. Counts and scope

|Game|Easy|Medium|Hard|Total|
|---|---:|---:|---:|---:|
|Cosmic Mystery|60|90|50|200|
|Name That Space|60|90|50|200|
|Fact or Fiction|60|90|50|200|
|Event Horizon / Space Trivia|60|90|50|200|
|Starspell|60|90|50|200|
|Total|300|450|250|1000|

Each record is one daily challenge, not a bundle of five smaller questions. Fact or Fiction has exactly 100 true and 100 false. Starspell has 200 unique words. Image game has 200 different identifiable real photo subjects/images; never use near-identical crops of the same object. Different subjects may be used to identify an object class or feature when an individual catalogue name would be too obscure. Every prompt+image still constitutes a distinct challenge; repeated class labels must have genuinely different photo evidence and facts. Cosmic Mystery 200 unique target concepts/objects. Across games, related topics are allowed but no near-identical questions or recycled facts; avoid adjacent repeated themes where feasible when authoring, not by modifying runtime random schedule.

Topics (fixed IDs for schema and journal, labels for display):
- stellar_physics — Stars & stellar evolution
- compact_objects — Black holes & compact objects
- galaxies — Galaxies & interstellar medium
- cosmology — Cosmology & dark universe
- gravity — Gravity & spacetime
- planetary — Planets, moons & exoplanets
- observation — Light, radiation & observing techniques
- solar — Sun & space weather
- exploration — Space exploration & instruments
- astrobiology — Habitability & astrobiology

Coverage targets for initial 1,000 (guidance, not rigid validation): stellar 160, compact 105, galaxies 110, cosmology 75, gravity 75, planetary 230, observation 115, solar 55, exploration 60, astrobiology 15. Broader, more approachable astronomy coverage, while most concepts still relate to astrophysics and practical space science. Prioritize astrophysics, then astronomy/space science. Image game emphasizes observable objects and real observational images (including scientifically processed false color with explanation). Starspell vocabulary may include scientific physics concepts genuinely connected to space, not arbitrary Earth-only words. Never use fictional astronomy, astrology, conjecture presented as fact, or meme questions.

### Revised, easier difficulty rubric (apply independently within each game)

KEEP 60 easy, 90 medium, 50 hard per game. Change the intellectual level, not the mix. Audience: a curious adult who enjoys space documentaries and common astronomy facts, not a physics student. Avoid the prior overly technical sample standard. An engaged reader should usually answer Easy immediately or after the second clue; Medium after thinking or the third clue; Hard is a satisfying stretch but the final clue must make a plausible answer attainable without looking anything up.

|Level|Calibration examples (not production records)|Do not do|
|---|---|---|
|Easy|Recognize Saturn's ring system, a comet, a supernova, Mars's iron-rich dust, the Moon's phases, ordinary stellar terms, identify visually clear planet/moon or famous nebula, common words orbit/star/moon|Juvenile yes/no trivia like “Is space big?”, absurd options, jargon such as event horizon as the first unexplained clue|
|Medium|Hot Jupiter, white dwarf, solar wind, redshift, eclipse geometry, dark matter, how a transit detects a planet, recognize galaxy morphology, familiar terms pulsar/quasar/plasma|Technical definition that requires knowing a specialist term before any clue, obscure named telescope catalogue IDs, multilayer calculations|
|Hard|Accessible concepts a space enthusiast may have encountered: magnetar, brown dwarf, gravitational lensing, tidal locking, Lagrange point, why a compact star is dense, simple light-travel or orbital reasoning. Give plain-language context and an unmistakably helpful final clue. Distinctions must be understandable from everyday science.|Baryon acoustic oscillations, Chandrasekhar limit, photon sphere, relativistic equations, advanced constants, cryptic abbreviations, invented terms, ambiguous near-identical image options. Exclude such targets from initial bank, rather than just recategorize them.|

Target question length 1–2 readable sentences, plain-English explanation with one concept and an interesting fact. For Mystery 3 concise progressively clearer clues: first understandable rather than technical, second distinguishes, third almost unmistakable with plain words (not answer verbatim). Every intended typed answer is one or two words ONLY. Keep answers such as "red giant" or "Saturn," not three-word names or forced acronyms for lengthy concepts. Longer scientifically equivalent voluntary alternative phrases can still be accepted; they are never shown as expected answer. Avoid creating answer targets whose only short form is a cryptic acronym. No algebra except simple supplied one-operation questions in ten designated trivia records. No date/diameter memorization as main difficulty; named mission/year fact can be explanation. Difficulty affects familiarity and plausible distractors, not wordiness. Review each batch against the table, downgrade/rewrite any puzzle too specialized. FOF balance by level: 30/30 Easy, 45/45 Medium, 25/25 Hard.

## B. File and record schema

content/packs/initial-v1/manifest.json:
~~~json
{
  "id":"initial-v1",
  "version":1,
  "schemaVersion":1,
  "status":"reviewed",
  "games":{
    "cosmic_mystery":{"easy":60,"medium":90,"hard":50},
    "name_that_space":{"easy":60,"medium":90,"hard":50},
    "fact_or_fiction":{"easy":60,"medium":90,"hard":50},
    "space_trivia":{"easy":60,"medium":90,"hard":50},
    "starspell":{"easy":60,"medium":90,"hard":50}
  },
  "dictionaryVersion":"guesses-v1"
}
~~~
Exactly five JSON arrays in same directory: cosmic-mystery.json, name-that-space.json, fact-or-fiction.json, space-trivia.json, starspell.json. IDs cm-0001..cm-0200, nts-0001..nts-0200, fof-0001..fof-0200, et-0001..et-0200, ss-0001..ss-0200. Later packs continue sequence with no reused IDs; use stable four or more digit numbers, pack id extension-YYYYMMDD-N. Content version 1 for each immutable record (corrections new ID). Strict Zod discriminated union by gameId.

Shared types:
~~~ts
type Topic = 'stellar_physics'|'compact_objects'|'galaxies'|'cosmology'|'gravity'|
  'planetary'|'observation'|'solar'|'exploration'|'astrobiology';
type Evidence = {
  title:string; publisher:string; url:string; accessedOn:string;
  section:string; supportedClaims:string[];
};
type Common = {
  id:string; version:1; gameId:GameId; difficulty:Difficulty; topic:Topic;
  answerLabel:string; // human scientific label/subject for journal, not UI giveaway
  explanation:string; // 40..500 characters, original 1–3 sentences
  fact:string; // 20..280 characters, original additional insight
  review:{status:'reviewed';reviewedOn:string;difficultyRationale:string;
    sources:Evidence[];notes:string};
};
type Choice = {id:'a'|'b'|'c'|'d';text:string};
type CosmicMystery = Common & {
  gameId:'cosmic_mystery'; clues:[string,string,string];
  canonicalAnswer:string; acceptedAnswers:string[];
  typoTolerantAliases:string[]; rejectedAnswers:string[];
};
type NameThatSpace = Common & {
  gameId:'name_that_space'; prompt:string; options:[Choice,Choice,Choice,Choice];
  correctOptionId:OptionId; distractorRationales:Record<OptionId,string>;
  image:{path:string;alt:string;revealedAlt:string;width:number;height:number;
    credit:string;sourcePage:string;license:string;licenseUrl:string;
    sha256:string;bytes:number;modifications:string};
};
type FactOrFiction = Common & {
  gameId:'fact_or_fiction'; statement:string; isTrue:boolean;
  correctedStatement:string|null;
};
type SpaceTrivia = Common & {
  gameId:'space_trivia'; prompt:string; options:[Choice,Choice,Choice,Choice];
  correctOptionId:OptionId; distractorRationales:Record<OptionId,string>;
  calculation:boolean;
};
type Starspell = Common & {
  gameId:'starspell'; word:string; dictionaryVersion:'guesses-v1';
};
~~~
Evidence at least 1 accessible authoritative source, 2 if hard/nuanced or claim not fully supported by one; support question premises, correct answer, explanation, fact and relevant qualifications. Each evidence title, publisher, actual URL (HTTPS), date accessed YYYY-MM-DD, specific section, supportedClaims array of original paraphrases, not copied passages. Review.notes describes verification, ambiguity checks. All content in English, NFC; no markup, unsafe HTML, external runtime URLs except internal evidence/credit rights. No source or review fields sent to UI. For NameThatSpace public PlayQuestion image projection contains only path, alt, revealedAlt, width, height, credit (and legally required credit link only if necessary, after reveal; prefer compatible assets). Remove distractorRationales and calculation? Keep calculation boolean only if useful for explanation; not necessary for engine. Fact is always kept. Common answerLabel matches canonicalAnswer (mystery), correct option text (choice), target word conventional capitalization (Starspell); for Fact or Fiction use meaningful scientific subject, not generic “Fact” or “Fiction”. UI reveals actual true/false separately from answerLabel.

Schema limits: Mystery canonicalAnswer and answerLabel must match and normalize to 1–2 whitespace-delimited ordinary words; hyphenation/punctuation cannot hide extra words; target recognizable without memorizing an acronym. Prefer clue 20–120 characters, allowed 10..220 chars each, exactly three, no duplicates; acceptedAnswers nonempty include canonical normalized; explicit alias strings <=120; typoTolerantAliases subset; rejectedAnswers at least 2 scientifically adjacent wrong concepts (or empty only with documented review reason for an unambiguous identifier). No overlaps normalized. Prompt/statement 10..320 chars; options 1..120 chars with unique normalized contents and exact four IDs; distractorRationales keys all four, correct rationale explains correctness, other three distinguish wrong answers. CorrectedStatement nonempty for false, null for true. Starspell lower-case /^[a-z]{4,9}$/, no duplicate target (plural variant of existing target discouraged), target in dictionary. AnswerLabel <=120; topic enum; notes <=600; source URL may not be generic home page when a specific page exists. Avoid answer leaked verbatim by clue/prompt/photo alt. No unknown fields. JSON UTF-8. Use stable recursively sorted keys, compact serialization, SHA-256 for DB content_hash; manifest totals and actual counts match.

## C. Quality standards for each game

### Cosmic Mystery
Three clues must be scientifically correct, progressively narrow answer space, not tautologies. Required/displayed answer exactly 1 or 2 words. Do not require a three-word phrase, catalogue ID or multiword scientific term compressed into its initials. Allow natural longer equivalent aliases solely for player convenience. Use everyday astronomy concepts, named solar system bodies, familiar stars/galaxies/nebulae and accessible phenomena. First clue gives a meaningful but broad property; second distinguishes from near-neighbors; third almost uniquely identifies. Include curated synonyms e.g. "Andromeda Galaxy", "Andromeda", "M31", "Messier 31" when context uniquely identifies galaxy; "black hole", "blackhole", "black holes" if asked class. Do not accept "black" or unrelated concepts. Aliases may not be answer fragments, overbroad classes or merely related. Typo-tolerant aliases only where one-edit wouldn't turn one valid distinct concept into another. Provide rejected near-neighbors and test both. Never use "Sun"/"star" interchangeably for target Sun without unique qualifiers. Case-sensitive scientific naming ambiguity: avoid such prompts, rather than violate requested forgiving matching.

### Multiple-choice (both)
One uniquely best scientifically correct answer under explicit assumptions. Distractors are not filler: same category, scale, taxonomy, process, instrument class or close misconception. Examples (not production rows):
- Planetary motion: axial tilt (correct for Earth’s seasons), changing Earth–Sun distance, daily rotation, lunar phases; ask the main reason for the seasonal temperature and daylight changes.
- A galaxy image: use similarly shaped plausible galaxies with distinct observable cues; not galaxy vs Saturn vs astronaut vs comet unless image itself is scientifically ambiguous.
- Spectral shift cause: compare physically plausible mechanisms, not unrelated processes.
Keep grammar parallel, similar lengths, units consistent, options mutually exclusive. Lower difficulty: at Easy one relevant close competitor plus other related but clearly distinguishable choices; Medium two plausible competitors; Hard three plausible but distinguishable choices, never minuscule technical distinctions or obscure trivia. Use mostly familiar answer names; visible class or feature identification for uncommon images. Numerical distractors reflect genuine calculation mistakes under supplied constants. No “all/none of the above,” joke answers, obvious broad vs narrow categories, unsupported absolute wording. Check that a credible informed player could consider at least two options; explain privately why each wrong one fails. Balance correct IDs (initial bank exactly 50 each a/b/c/d for both MCQ games) before runtime deterministic shuffle. Don't use length/answer formatting as giveaway.

### Fact or Fiction
Statements one testable proposition, qualifiers where necessary; false statements plausible misconceptions, not arbitrary word changes. Avoid mixing true/false clauses; no uncertain future prediction phrased as fact. Distinguish “observed evidence suggests” from proven. Avoid obvious “always/never” false cues. Explanation corrects false statement directly.

### Starspell
Actual single word of 4–9 English letters relating to astronomy/astrophysics/space science, e.g. orbit, moon, comet, Saturn, plasma, Hubble, quasar. Use well-known single-word proper names of planets, moons, constellations, missions or telescopes if relevant (case-insensitive and included in local dictionary). Use legitimate terms, not arbitrary joined words, invented spelling, forced abbreviations, obscure names or personal names not readily recognizable as a space target or filler. Scientific names ordinarily used as standalone English words allowed if clear. Mix length and difficulty; target length distribution ~30 four-letter, 50 five-letter, 45 six-letter, 32 seven-letter, 25 eight-letter, 18 nine-letter (not a rigid gate; exact 200 required). No obscure filler merely to hit length quotas. Fact and explanation add actual astronomy knowledge, not a dictionary definition only. Valid guesses are general words, not solely astronomy targets; use self-contained SCOWL/ESDB approved English wordlist release (https://wordlist.aspell.net/ and upstream https://github.com/en-wl/wordlist), check actual redistribution terms, pin version, retain full license and attribution. Build guesses-4..9.txt (lowercase one per line, sorted unique, no profanity/slurs where feasible, exclude non-letter entries). Merge required scientifically valid target words and common science terms. prepare-wordlist generates wordlist.generated.ts deterministically, includes all targets, no remote word API; record release/checksum. Freeze guesses-v1 for the initial release; extension packs must use target words already present in that dictionary. If a later target truly requires additions, introduce a new version with a documented backward-compatible engine/DB/API migration, deploy shared dictionary to backend and frontend before publishing; retain old dictionary semantics for historical replays. Do not silently modify a published dictionary. If upstream cannot be verified use a clearly licensed alternative only with documented reason, not a scraped closed-list.

## D. Sources and image pipeline

Author original questions rather than copying textbook quizzes or APOD captions. Start with:
- NASA Science https://science.nasa.gov/
- NASA Imagine the Universe https://imagine.gsfc.nasa.gov/
- NASA Exoplanet Archive https://exoplanetarchive.ipac.caltech.edu/
- OpenStax Astronomy 2e https://openstax.org/books/astronomy-2e/pages/1-introduction (check current license; facts in new wording, not copied exercises)
- ESA science https://www.esa.int/Science_Exploration/Space_Science
- University observatories, NOIRLab, mission instrument science pages, peer-reviewed review papers when needed.

Verify the precise claim, not just URL domain. Use stable established facts, dated references/qualifiers for mutable claims. For calculations independently compute answer and test alternate assumptions. No raw long quotations from sources. No retrieval -> draft only, not reviewed. AI-assisted checks are not human expert review; audit states precisely what checked and any remaining risk. Do not label “expert-verified” unless actually reviewed by an expert.

Name That Space: obtain actual observational mission/telescope photos or scientifically processed observation data, not artistic renders, generic starfield or inaccurate generated image. Prefer official NASA-origin imagery with clear reuse rights; check https://www.nasa.gov/nasa-brand-center/images-and-media/ and asset-specific notice. NASA websites may contain third-party material, don't assume all media public domain. ESA/Hubble media often CC BY 4.0 with specific credit terms (https://esahubble.org/copyright/). Select assets compatible with neutral pre-answer display and required credits after answer; if terms require identifying credit alongside pre-answer image and would reveal the answer, choose another asset. Respect any mandatory link/attribution in result/credits even though no educational source links are shown. No logo/brand endorsement, restricted people or third-party imagery. NASA/APOD is not automatically reusable; check per image. No copying reference artwork or characters.
- Verify image actually depicts target, use official page's description/observation data, record license and full credit.
- Download permitted asset bytes; convert to WebP (sharp CLI/script; preserve appearance, no generative reconstruction), max 1200px long edge, target 150–450KB, max 1MiB; no cropping scientifically relevant features, no watermark removal. Record resize/format conversion in modifications, retain original credit.
- Path /astro/nts-0001-<first8sha256>.webp, opaque non-answer filenames, one unique hash/asset. Width/height real integers, SHA-256 bytes, file presence, decoding. Strip incidental EXIF metadata that would reveal answer or personal info, not mandatory credit.
- Neutral alt describes visual features without proper target name; revealedAlt identifies object after answer. Image challenge must be fair even if similarly shaped distractors; distinguish visual features or provide neutral context (e.g. instrument or galaxy morphology) without answer leakage. No random illustrations.
- Entries in content/licenses/media-credits.json record id, path, full credit, sourcePage, license, licenseUrl, modifications. Add optional credits sheet in settings, but avoid pre-answer spoilers. Keep internal evidence in repo, not UI/API.

## E. Production process and release gate

1. Establish manifests and exact counts; build schema/tooling before bulk content.
2. Draft in batches of exactly 20 per game. Track remaining quotas and IDs in docs/CONTENT_AUDIT.md. Save intermediate drafts to content/drafts, not published paths.
3. For each batch fetch trustworthy pages, check premises, answer, explanation, fact, distractors, ambiguities and aliases/readability. Correct or reject. Source records contain real URLs, accessed date, section and claims; do not fabricate links or “verified” labels. Original prose.
4. Obtain and verify images separately; check rights, decodability, target and neutral alt. Build wordlist; validate every target. Add exact counts; review global near-duplicates across games and repeated facts.
5. Validator rejects missing/empty/unknown fields, bad ID/topic/difficulty, wrong counts, not-reviewed or no evidence, invalid option IDs/duplicate options/missing rationales, overlap aliases/rejections, Starspell duplicates/invalid dictionary, boolean imbalance, missing image/credit/hash/metadata/size; detect normalized duplicate stems/answers/facts and flag near-duplicate similarity for review. Flag wrong length imbalance or source unreachable during online audit, not fake success. Produce machine-readable summary + human audit. Source HTTP 200 alone not evidence of correctness; semantic audit separate.
6. Run strict validate, check-media and unit tests; import verified entire equal-count pack atomically via service-only RPC. Refuse drafts and conflicts, exact-hash reruns idempotent. Ensure pack referenced images present in public/astro before any deployment serving that pack. Extension workflow deploy static media first, import only after URLs available; never edit assigned rows. If a published question is wrong, create reviewed replacement pack entry with new ID and document; past history remains immutable.
7. Claude Code creates all actual content in Stage 0, game-by-game, completing one game before starting the next. Validate game file and checkpoint. Final Stage 0 release gate waits for all 1,000 reviewed challenges and 200 permitted images; only then begin backend. If verification is incomplete preserve reviewed batches and explicitly list outstanding IDs; resume the same game. Do not substitute fake sources or assets.

## F. Reusable internal drafting instruction

For the next unfilled ID batch: act as an astrophysics educator for an interested adult, no relevant degree. Follow game-specific schema and difficulty quota. Gather authoritative evidence before drafting. Write original concise questions, plausible distractors/aliases, 1–3 sentence explanation, one new fact, and private evidence with exact page/section and actual verification date. Ensure correct answer is unique; for false statements repair misconception, for calculations show units/working, for images verify object and reuse rights, for target words check local dictionary. Review each entry against source and near-neighbor concepts; only then mark reviewed. Return valid JSON arrays and audit counts. Never invent a source or conflate evidence retrieval with expert review. Stop if evidence unavailable and leave draft for review.

## G. Exact Stage 0 execution contract

Read PHASE_0_QUESTION_BANK_PROMPT.md and the current game prompt in question_bank_prompts/. Ten batches of 20 per game (6 Easy, 9 Medium, 5 Hard). Finish one game, validate its 200-record file, then proceed to the next game. Fact/Fiction 10 true/10 false per batch; odd batches Medium true5/false4, Hard true2/false3, even batches reverse. Easy true3/false3 each. For each MCQ batch, exactly five correct option IDs a, b, c, d. All five games must be complete before manifest reviewed and backend start.

Input and staging:
- content/drafts/initial-v1/<game-file-stem>/batch-01.json through batch-10.json: exact reviewed subsets. Draft/incomplete data can remain in a separate work/ subfolder; never confuse it with passed batches.
- content/progress.json: game status, batch ranges/counts, validation hash, remaining IDs, last check, no fabricated evidence.
- content/evidence/source-ledger.jsonl: one record per consulted authoritative source section with actual URL, title, publisher, accessedOn, supported claim IDs and original paraphrased notes. Deduplicate repeated URL/section; each production record embeds its own references using schema.
- content/evidence/asset-ledger.jsonl: original image retrieval + credit/license/target metadata, download URL, original byte hash, processed path/hash. Keep original files in ignored content/incoming-media/ as needed; commit permitted optimized files and source/rights ledger.
- npm run content:validate -- --pack initial-v1 --game cosmic_mystery --batch 1 validates exact batch size, ID range, quota, schema, review, uniqueness and duplicates with previously reviewed batches. Without --batch validate assembled 200 for chosen game. Without --game require five 200 arrays, ready manifest, image and dictionary gates.
- npm run content:assemble -- --pack initial-v1 --game cosmic_mystery reads ten passed batch arrays in numeric ID order; checks 200; writes final array atomically; never marks whole manifest reviewed early.
- npm run content:prepare-media -- --pack initial-v1 --batch 1 --input content/incoming-media handles current Name That Space batch; uses already curated photo evidence and mechanically generates hashes/dimensions/paths. Never invents rights/credits. npm run content:media -- --pack initial-v1 --batch 1 verifies the 20 images; omit batch for all 200.
- npm run content:wordlist -- --pack initial-v1 builds frozen guesses-v1 after Starspell targets available. npm run content:audit -- --pack initial-v1 updates machine-readable progress and docs/CONTENT_AUDIT.md summary, separate from actual semantic review.
- Stage 0 builds and tests these tools without a Supabase project or web app. Phase 1 extends the same repo with import-pack; npm run content:import -- --pack initial-v1 only after backend is ready. Production deployment consumes actual approved local files. No runtime web fetching/AI.
- After final Starspell batch assemble all; confirm 1,000 and 200 assets, mark manifest reviewed, run complete strict validate/media/dictionary/audit. Write docs/QUESTION_BANK_HANDOFF.md READY with exact counts, hashes, tests, source/rights and remaining limitations. Only then start backend.

The game-specific prompts specify research order and examples. Preserve actual retrieved data and use true science and rights review, not automated “HTTP succeeded = verified.” User need not generate or gather the bank manually. If web/network/usage limits block, report the specific remaining tasks and resume same game with the saved checkpoint; never make up sources or substitute generated pictures.
