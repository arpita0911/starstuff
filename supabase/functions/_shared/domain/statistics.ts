// Derived statistics, streaks, calendar status and journal. Spec: STARSTUFF_MASTER_SPECIFICATION.md §12.
// Everything is derived from distinct (date, game) summaries; there are no stored counters and
// no points or scores. Portable and pure: `today` is always passed in.

import { GAME_ORDER } from './constants.ts';
import { dateAdd } from './dates.ts';
import type { ActivitySummary, DateKey, Difficulty, GameId } from './types.ts';

const key = (s: { date: DateKey; gameId: GameId }) => `${s.date}|${s.gameId}`;
// Completion and correctness are separate: 'won' (correct guess), 'lost' (wrong guess) and
// 'revealed' (answer revealed on request) are all completed; only 'won' is correct.
const isTerminal = (s: ActivitySummary) => s.status === 'won' || s.status === 'lost' || s.status === 'revealed';

/**
 * One summary per (date, game). A terminal summary wins over a draft; between two terminal
 * summaries the earlier completion wins (the server's merge rule), so nothing is double counted.
 */
export function dedupeActivity(activity: readonly ActivitySummary[]): ActivitySummary[] {
  const map = new Map<string, ActivitySummary>();
  for (const s of activity) {
    const k = key(s);
    const prev = map.get(k);
    if (!prev || prefer(s, prev)) map.set(k, s);
  }
  return [...map.values()].sort((a, b) =>
    a.date === b.date ? GAME_ORDER.indexOf(a.gameId) - GAME_ORDER.indexOf(b.gameId) : a.date < b.date ? -1 : 1,
  );
}

function prefer(next: ActivitySummary, prev: ActivitySummary): boolean {
  if (isTerminal(next) !== isTerminal(prev)) return isTerminal(next);
  if (isTerminal(next) && isTerminal(prev)) return (next.completedAt ?? '') < (prev.completedAt ?? '');
  return false;
}

export type Streaks = { current: number; longest: number };

/** Current and longest correct-answer streak of every game (each game is independent; there is no overall streak). */
export function computeStreaks(activity: readonly ActivitySummary[], today: DateKey, launchDate: DateKey | null): Record<GameId, Streaks> {
  const out = {} as Record<GameId, Streaks>;
  for (const g of GAME_ORDER) out[g] = gameStreaks(activity, g, today, launchDate);
  return out;
}

/**
 * Current and longest streak of one game. A streak is consecutive assigned days answered
 * correctly ON the assigned day (outcome 'won' and streakEligible). A wrong guess, a revealed
 * answer or a missed day breaks it; a late (archive) completion never restores it. While today's
 * challenge is unfinished, the streak through yesterday is kept; finishing today without a
 * correct answer ends it. Derived from recorded outcomes only, so history recalculates itself.
 */
export function gameStreaks(activity: readonly ActivitySummary[], gameId: GameId, today: DateKey, launchDate: DateKey | null): Streaks {
  const rows = dedupeActivity(activity).filter(
    (s) => s.gameId === gameId && s.date <= today && (launchDate === null || s.date >= launchDate),
  );
  const correct = new Set(rows.filter((s) => s.status === 'won' && s.streakEligible).map((s) => s.date));
  const todayRow = rows.find((s) => s.date === today);
  const todayFinished = !!todayRow && isTerminal(todayRow);
  let start: DateKey | null = null;
  if (correct.has(today)) start = today;
  else if (!todayFinished && correct.has(dateAdd(today, -1))) start = dateAdd(today, -1);
  let current = 0;
  for (let d = start; d !== null && correct.has(d); d = dateAdd(d, -1)) current++;

  let longest = 0;
  for (const d of correct) {
    if (correct.has(dateAdd(d, -1))) continue; // not the start of a run
    let run = 0;
    for (let x = d; correct.has(x); x = dateAdd(x, 1)) run++;
    longest = Math.max(longest, run);
  }
  return { current, longest };
}

export type GameStats = {
  completed: number;
  /** Correct guesses. */
  won: number;
  /** Wrong guesses. */
  lost: number;
  /** Answers revealed on request (completed, never correct). */
  revealed: number;
  /**
   * Rounded correct ÷ completed × 100 (a revealed answer counts as completed and not correct; only the
   * final outcome counts, not individual guesses), or null when nothing is completed (display "—").
   */
  accuracy: number | null;
  currentStreak: number;
  longestStreak: number;
};

export type Stats = {
  games: Record<GameId, GameStats>;
  overall: { completed: number; won: number; lost: number; revealed: number; accuracy: number | null };
};

const accuracyOf = (won: number, completed: number) => (completed === 0 ? null : Math.round((won / completed) * 100));

/** Completion and accuracy per game and overall (overall pools all games: total correct ÷ total completed, not an average). */
export function computeStats(activity: readonly ActivitySummary[], today: DateKey, launchDate: DateKey | null): Stats {
  const rows = dedupeActivity(activity).filter((s) => s.date <= today);
  const games = {} as Record<GameId, GameStats>;
  let won = 0;
  let lost = 0;
  let revealed = 0;
  for (const g of GAME_ORDER) {
    const done = rows.filter((s) => s.gameId === g && isTerminal(s));
    const w = done.filter((s) => s.status === 'won').length;
    const r = done.filter((s) => s.status === 'revealed').length;
    const streaks = gameStreaks(rows, g, today, launchDate);
    games[g] = {
      completed: done.length,
      won: w,
      lost: done.length - w - r,
      revealed: r,
      accuracy: accuracyOf(w, done.length),
      currentStreak: streaks.current,
      longestStreak: streaks.longest,
    };
    won += w;
    lost += done.length - w - r;
    revealed += r;
  }
  const completed = won + lost + revealed;
  return { games, overall: { completed, won, lost, revealed, accuracy: accuracyOf(won, completed) } };
}

export type DayGameStatus = 'none' | 'in_progress' | 'completed_on_day' | 'played_later';

/** Calendar cell data for one date: per-game status and the number of finished games. */
export function dayStatus(activity: readonly ActivitySummary[], date: DateKey): { completed: number; games: Record<GameId, DayGameStatus> } {
  const rows = dedupeActivity(activity).filter((s) => s.date === date);
  const games = {} as Record<GameId, DayGameStatus>;
  let completed = 0;
  for (const g of GAME_ORDER) {
    const s = rows.find((r) => r.gameId === g);
    if (!s) games[g] = 'none';
    else if (!isTerminal(s)) games[g] = 'in_progress';
    else {
      completed++;
      games[g] = s.streakEligible ? 'completed_on_day' : 'played_later';
    }
  }
  return { completed, games };
}

export type JournalEntry = {
  questionId: string;
  gameId: GameId;
  answerLabel: string;
  topic: string;
  difficulty: Difficulty;
  fact: string;
  /** IST date of the first terminal result for this question (first discovery). */
  discoveredOn: DateKey;
  /** Assignment date of that first terminal result (to open the challenge). */
  date: DateKey;
};

/** One entry per question ID (even after a reshuffle repeats it), newest discovery first. */
export function buildJournal(activity: readonly ActivitySummary[]): JournalEntry[] {
  const byQuestion = new Map<string, JournalEntry & { completedAt: string }>();
  for (const s of dedupeActivity(activity)) {
    if (!isTerminal(s) || !s.answerLabel || !s.fact || !s.completedAt || !s.completionDate) continue;
    const prev = byQuestion.get(s.questionId);
    if (prev && prev.completedAt <= s.completedAt) continue;
    byQuestion.set(s.questionId, {
      questionId: s.questionId,
      gameId: s.gameId,
      answerLabel: s.answerLabel,
      topic: s.topic,
      difficulty: s.difficulty,
      fact: s.fact,
      discoveredOn: s.completionDate,
      date: s.date,
      completedAt: s.completedAt,
    });
  }
  return [...byQuestion.values()]
    .sort((a, b) => (a.completedAt === b.completedAt ? a.questionId.localeCompare(b.questionId) : a.completedAt < b.completedAt ? 1 : -1))
    .map(({ completedAt: _completedAt, ...entry }) => entry);
}

/** Case-insensitive journal search over title, topic and fact. */
export function searchJournal(entries: readonly JournalEntry[], query: string, topicLabel: (topic: string) => string = (t) => t): JournalEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...entries];
  return entries.filter((e) =>
    [e.answerLabel, e.topic, topicLabel(e.topic), e.fact].some((field) => field.toLowerCase().includes(q)),
  );
}
