// Gameplay constants shared by the browser, Edge Functions and scripts. Portable.
// Spec: STARSTUFF_MASTER_SPECIFICATION.md §4–§7, §10, §13; staged plan docs/STAGED_CONTENT_PLAN.md.
// Deliberately absent: any per-game question count. Pools are independent and data-driven.

import { GAME_IDS, type GameId } from './types.ts';

/** Fixed display/processing order of the five games. */
export const GAME_ORDER: readonly GameId[] = GAME_IDS;

export const GAME_TITLES: Record<GameId, { title: string; subtitle: string | null }> = {
  cosmic_mystery: { title: 'Cosmic Mystery', subtitle: null },
  name_that_space: { title: 'Name That Space', subtitle: null },
  fact_or_fiction: { title: 'Fact or Fiction', subtitle: null },
  space_trivia: { title: 'Event Horizon', subtitle: 'Space Trivia' },
  starspell: { title: 'Starspell', subtitle: null },
};

export const DIFFICULTY_LABELS = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

/** Games whose assignments carry a persisted option order. */
export const MCQ_GAMES: readonly GameId[] = ['name_that_space', 'space_trivia'];

export const TIME_ZONE = 'Asia/Kolkata';
/** IST is UTC+05:30 with no daylight saving; midnight IST = 18:30 UTC of the previous day. */
export const IST_OFFSET_MINUTES = 330;

/** Days after today included in the rolling offline window (today + 13 = 14 dates). */
export const PREFETCH_DAYS = 13;

export const LIMITS = {
  maxActions: 10,
  mysteryClues: 3,
  mysteryGuesses: 3,
  starspellGuesses: 6,
  maxGuessLength: 120,
  syncMaxItems: 50,
  maxBodyBytes: 64 * 1024,
  futureSkewMs: 5 * 60 * 1000,
  maxPushSubscriptions: 10,
  maxActivityRows: 10_000,
} as const;

export const SCHEDULE_HASH_PREFIX = 'starstuff-schedule-v1';
export const OPTION_HASH_PREFIX = 'starstuff-options-v1';

export const REMINDER = {
  istHour: 19,
  title: 'Starstuff',
  body: 'The universe is waiting. Your daily games are ready.',
  url: '/today',
  tagPrefix: 'starstuff-daily-',
} as const;
