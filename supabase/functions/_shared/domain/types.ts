// Shared Starstuff content types. Portable: no Node, Deno or DOM APIs.
// Source of truth: docs/spec/QUESTION_BANK_SPECIFICATION.md §B and STARSTUFF_MASTER_SPECIFICATION.md §7.
// Phase 1 extends this module with gameplay contracts; keep content types stable.

export const GAME_IDS = [
  'cosmic_mystery',
  'name_that_space',
  'fact_or_fiction',
  'space_trivia',
  'starspell',
] as const;
export type GameId = (typeof GAME_IDS)[number];

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const TOPICS = [
  'stellar_physics',
  'compact_objects',
  'galaxies',
  'cosmology',
  'gravity',
  'planetary',
  'observation',
  'solar',
  'exploration',
  'astrobiology',
] as const;
export type Topic = (typeof TOPICS)[number];

export const TOPIC_LABELS: Record<Topic, string> = {
  stellar_physics: 'Stars & stellar evolution',
  compact_objects: 'Black holes & compact objects',
  galaxies: 'Galaxies & interstellar medium',
  cosmology: 'Cosmology & dark universe',
  gravity: 'Gravity & spacetime',
  planetary: 'Planets, moons & exoplanets',
  observation: 'Light, radiation & observing techniques',
  solar: 'Sun & space weather',
  exploration: 'Space exploration & instruments',
  astrobiology: 'Habitability & astrobiology',
};

export const GAME_LABELS: Record<GameId, string> = {
  cosmic_mystery: 'Cosmic Mystery',
  name_that_space: 'Name That Space',
  fact_or_fiction: 'Fact or Fiction',
  space_trivia: 'Event Horizon',
  starspell: 'Starspell',
};

/** File stem of each game's pack array (content/packs/<pack>/<stem>.json). */
export const GAME_FILE_STEMS: Record<GameId, string> = {
  cosmic_mystery: 'cosmic-mystery',
  name_that_space: 'name-that-space',
  fact_or_fiction: 'fact-or-fiction',
  space_trivia: 'space-trivia',
  starspell: 'starspell',
};

/** Record ID prefix of each game. */
export const GAME_ID_PREFIXES: Record<GameId, string> = {
  cosmic_mystery: 'cm',
  name_that_space: 'nts',
  fact_or_fiction: 'fof',
  space_trivia: 'et',
  starspell: 'ss',
};

export const OPTION_IDS = ['a', 'b', 'c', 'd'] as const;
export type OptionId = (typeof OPTION_IDS)[number];

export type DifficultyQuota = { easy: number; medium: number; hard: number };

export type Evidence = {
  title: string;
  publisher: string;
  url: string;
  accessedOn: string;
  section: string;
  supportedClaims: string[];
};

export type Review = {
  status: 'reviewed';
  reviewedOn: string;
  difficultyRationale: string;
  sources: Evidence[];
  notes: string;
};

export type Common = {
  id: string;
  version: 1;
  gameId: GameId;
  difficulty: Difficulty;
  topic: Topic;
  /** Human scientific label/subject for the journal; not shown before the result. */
  answerLabel: string;
  explanation: string;
  fact: string;
  review: Review;
};

export type Choice = { id: OptionId; text: string };

export type CosmicMystery = Common & {
  gameId: 'cosmic_mystery';
  clues: [string, string, string];
  canonicalAnswer: string;
  acceptedAnswers: string[];
  typoTolerantAliases: string[];
  rejectedAnswers: string[];
};

export type ContentImage = {
  path: string;
  alt: string;
  revealedAlt: string;
  width: number;
  height: number;
  credit: string;
  sourcePage: string;
  license: string;
  licenseUrl: string;
  sha256: string;
  bytes: number;
  modifications: string;
};

export type NameThatSpace = Common & {
  gameId: 'name_that_space';
  prompt: string;
  options: [Choice, Choice, Choice, Choice];
  correctOptionId: OptionId;
  distractorRationales: Record<OptionId, string>;
  image: ContentImage;
};

export type FactOrFiction = Common & {
  gameId: 'fact_or_fiction';
  statement: string;
  isTrue: boolean;
  correctedStatement: string | null;
};

export type SpaceTrivia = Common & {
  gameId: 'space_trivia';
  prompt: string;
  options: [Choice, Choice, Choice, Choice];
  correctOptionId: OptionId;
  distractorRationales: Record<OptionId, string>;
  calculation: boolean;
};

export type Starspell = Common & {
  gameId: 'starspell';
  word: string;
  dictionaryVersion: 'guesses-v1';
};

export type ContentRecord = CosmicMystery | NameThatSpace | FactOrFiction | SpaceTrivia | Starspell;

export type PackManifest = {
  id: string;
  version: number;
  schemaVersion: 1;
  status: 'draft' | 'reviewed';
  games: Record<GameId, DifficultyQuota>;
  dictionaryVersion: 'guesses-v1';
};

// ---------------------------------------------------------------------------
// Gameplay contracts (Phase 1). Spec: STARSTUFF_MASTER_SPECIFICATION.md §7.
// ---------------------------------------------------------------------------

/** Calendar date YYYY-MM-DD (IST calendar for play dates). */
export type DateKey = string;
/** UTC ISO 8601 instant with milliseconds, ending in Z. */
export type IsoInstant = string;

export type AttemptAction =
  | { type: 'reveal_clue'; at: IsoInstant }
  | { type: 'guess'; value: string; at: IsoInstant }
  | { type: 'answer_option'; optionId: OptionId; at: IsoInstant }
  | { type: 'answer_boolean'; value: boolean; at: IsoInstant }
  | { type: 'submit_word'; value: string; at: IsoInstant }
  /** Ends the game without a correct guess (every game). Terminal; counts as completed, never as correct. */
  | { type: 'reveal_answer'; at: IsoInstant };

/** Terminal outcome: a correct guess, a wrong guess, or an answer revealed on request. */
export type Outcome = 'won' | 'lost' | 'revealed';

export type Result = {
  outcome: Outcome;
  completedAt: IsoInstant;
  completionDate: DateKey;
  streakEligible: boolean;
  answerLabel: string;
};

export type AttemptSnapshot = {
  date: DateKey;
  gameId: GameId;
  questionId: string;
  baseRevision: number;
  mutationId: string;
  actions: AttemptAction[];
};

export type CanonicalAttempt = {
  date: DateKey;
  gameId: GameId;
  questionId: string;
  revision: number;
  lastMutationId: string;
  actions: AttemptAction[];
  result: Result | null;
  updatedAt: IsoInstant;
};

/**
 * Media attribution shipped with every Name That Space question.
 * `credit`, `license` and `licenseUrl` are spoiler-checked and may be shown at any time;
 * `sourceUrl` (present when the licence asks for a link to the material, e.g. CC BY 4.0)
 * can name the subject, so show it only after the result or in the credits sheet.
 */
export type MediaAttribution = {
  credit: string;
  license: string;
  licenseUrl: string;
  licenseKind: 'cc-by-4.0' | 'nasa-media-guidelines';
  /** True when the licence requires the credit to be displayed with the work (CC BY 4.0). */
  displayRequired: boolean;
  modifications: string;
  sourceUrl: string | null;
};

export type PlayImage = {
  path: string;
  alt: string;
  revealedAlt: string;
  width: number;
  height: number;
  sha256: string;
  bytes: number;
  attribution: MediaAttribution;
};

type PlayCommon = {
  id: string;
  difficulty: Difficulty;
  topic: Topic;
  answerLabel: string;
  explanation: string;
  fact: string;
};

export type PlayCosmicMystery = PlayCommon & {
  gameId: 'cosmic_mystery';
  clues: [string, string, string];
  canonicalAnswer: string;
  acceptedAnswers: string[];
  typoTolerantAliases: string[];
  rejectedAnswers: string[];
};
export type PlayNameThatSpace = PlayCommon & {
  gameId: 'name_that_space';
  prompt: string;
  options: [Choice, Choice, Choice, Choice];
  correctOptionId: OptionId;
  image: PlayImage;
};
export type PlayFactOrFiction = PlayCommon & {
  gameId: 'fact_or_fiction';
  statement: string;
  isTrue: boolean;
  correctedStatement: string | null;
};
export type PlaySpaceTrivia = PlayCommon & {
  gameId: 'space_trivia';
  prompt: string;
  options: [Choice, Choice, Choice, Choice];
  correctOptionId: OptionId;
  calculation: boolean;
};
export type PlayStarspell = PlayCommon & {
  gameId: 'starspell';
  word: string;
  dictionaryVersion: 'guesses-v1';
};

/** Sanitized question sent to the client (no evidence, sources or review data). */
export type PlayQuestion = PlayCosmicMystery | PlayNameThatSpace | PlayFactOrFiction | PlaySpaceTrivia | PlayStarspell;

export type Assignment = {
  date: DateKey;
  gameId: GameId;
  questionId: string;
  optionOrder: OptionId[] | null;
  question: PlayQuestion;
  attempt: CanonicalAttempt | null;
};

export type ActivitySummary = {
  date: DateKey;
  gameId: GameId;
  questionId: string;
  difficulty: Difficulty;
  status: 'in_progress' | Outcome;
  completionDate: DateKey | null;
  streakEligible: boolean;
  completedAt: IsoInstant | null;
  answerLabel: string | null;
  fact: string | null;
  topic: string;
};

export type LetterMark = 'correct' | 'present' | 'absent';
export type KeyStatus = LetterMark | 'unused';
