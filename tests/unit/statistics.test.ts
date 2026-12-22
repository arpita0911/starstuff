import { describe, expect, it } from 'vitest';
import {
  buildJournal,
  computeStats,
  computeStreaks,
  dayStatus,
  dedupeActivity,
  searchJournal,
} from '../../supabase/functions/_shared/domain/statistics.ts';
import type { ActivitySummary, GameId } from '../../supabase/functions/_shared/domain/types.ts';

const row = (
  date: string,
  gameId: GameId,
  status: ActivitySummary['status'],
  opts: { late?: boolean; q?: string; at?: string } = {},
): ActivitySummary => {
  const terminal = status !== 'in_progress';
  const completedAt = opts.at ?? `${date}T10:00:00.000Z`;
  return {
    date,
    gameId,
    questionId: opts.q ?? `${gameId === 'starspell' ? 'ss' : 'fof'}-${date.slice(8)}01`,
    difficulty: 'easy',
    status,
    completionDate: terminal ? (opts.late ? '2026-12-30' : date) : null,
    streakEligible: terminal && !opts.late,
    completedAt: terminal ? completedAt : null,
    answerLabel: terminal ? `Answer ${opts.q ?? date}` : null,
    fact: terminal ? `Fact about ${opts.q ?? date}` : null,
    topic: 'solar',
  };
};

describe('streaks count consecutive correct answers on the assigned day, per game', () => {
  it('consecutive correct answers increment the streak', () => {
    const a = [row('2026-12-19', 'starspell', 'won'), row('2026-12-20', 'starspell', 'won'), row('2026-12-21', 'starspell', 'won')];
    expect(computeStreaks(a, '2026-12-21', null).starspell).toEqual({ current: 3, longest: 3 });
  });
  it('a wrong guess breaks the streak', () => {
    const a = [row('2026-12-18', 'fact_or_fiction', 'won'), row('2026-12-19', 'fact_or_fiction', 'won'), row('2026-12-20', 'fact_or_fiction', 'lost'), row('2026-12-21', 'fact_or_fiction', 'won')];
    expect(computeStreaks(a, '2026-12-21', null).fact_or_fiction).toEqual({ current: 1, longest: 2 });
  });
  it('a revealed answer breaks the streak', () => {
    const a = [row('2026-12-19', 'cosmic_mystery', 'won'), row('2026-12-20', 'cosmic_mystery', 'won'), row('2026-12-21', 'cosmic_mystery', 'revealed')];
    expect(computeStreaks(a, '2026-12-21', null).cosmic_mystery).toEqual({ current: 0, longest: 2 });
  });
  it('a missed day breaks the streak', () => {
    const a = [row('2026-12-18', 'space_trivia', 'won'), row('2026-12-19', 'space_trivia', 'won'), row('2026-12-21', 'space_trivia', 'won')];
    expect(computeStreaks(a, '2026-12-21', null).space_trivia).toEqual({ current: 1, longest: 2 });
  });
  it('an unfinished today keeps the streak through yesterday; finishing it wrong ends it', () => {
    const base = [row('2026-12-20', 'starspell', 'won'), row('2026-12-21', 'starspell', 'won')];
    expect(computeStreaks(base, '2026-12-22', null).starspell.current).toBe(2); // today not started
    expect(computeStreaks([...base, row('2026-12-22', 'starspell', 'in_progress')], '2026-12-22', null).starspell.current).toBe(2);
    expect(computeStreaks([...base, row('2026-12-22', 'starspell', 'lost')], '2026-12-22', null).starspell.current).toBe(0);
    expect(computeStreaks([...base, row('2026-12-22', 'starspell', 'won')], '2026-12-22', null).starspell.current).toBe(3);
    expect(computeStreaks(base, '2026-12-23', null).starspell).toEqual({ current: 0, longest: 2 }); // the day ended
  });
  it('a late (archive) correct answer never restores a broken streak', () => {
    const a = [row('2026-12-19', 'cosmic_mystery', 'won'), row('2026-12-20', 'cosmic_mystery', 'won', { late: true }), row('2026-12-21', 'cosmic_mystery', 'won')];
    expect(computeStreaks(a, '2026-12-21', null).cosmic_mystery).toEqual({ current: 1, longest: 1 });
  });
  it('keeps the five games independent', () => {
    const a = [
      row('2026-12-20', 'starspell', 'won'),
      row('2026-12-21', 'starspell', 'won'),
      row('2026-12-21', 'fact_or_fiction', 'lost'),
      row('2026-12-21', 'name_that_space', 'revealed'),
      row('2026-12-21', 'space_trivia', 'won'),
    ];
    const s = computeStreaks(a, '2026-12-21', null);
    expect(s).toEqual({
      cosmic_mystery: { current: 0, longest: 0 },
      name_that_space: { current: 0, longest: 0 },
      fact_or_fiction: { current: 0, longest: 0 },
      space_trivia: { current: 1, longest: 1 },
      starspell: { current: 2, longest: 2 },
    });
  });
  it('recalculates history from recorded outcomes (completion-based history no longer counts)', () => {
    // Recorded under the old rule this was a 4-day completion streak; under the correct-answer rule it is 1.
    const a = [row('2026-12-18', 'fact_or_fiction', 'won'), row('2026-12-19', 'fact_or_fiction', 'lost'), row('2026-12-20', 'fact_or_fiction', 'revealed'), row('2026-12-21', 'fact_or_fiction', 'won')];
    expect(computeStreaks(a, '2026-12-21', null).fact_or_fiction).toEqual({ current: 1, longest: 1 });
  });
});

describe('stats', () => {
  it('derives completion and accuracy with no scores, pooling overall', () => {
    const stats = computeStats(
      [row('2026-12-20', 'fact_or_fiction', 'won'), row('2026-12-21', 'fact_or_fiction', 'lost'), row('2026-12-21', 'starspell', 'won'), row('2026-12-21', 'cosmic_mystery', 'in_progress')],
      '2026-12-21',
      null,
    );
    expect(stats.games.fact_or_fiction).toMatchObject({ completed: 2, won: 1, lost: 1, accuracy: 50 });
    expect(stats.games.cosmic_mystery).toMatchObject({ completed: 0, accuracy: null });
    expect(stats.overall).toEqual({ completed: 3, won: 2, lost: 1, revealed: 0, accuracy: 67 });
    expect(JSON.stringify(stats)).not.toMatch(/score|points/i);
  });
});

describe('revealed answers', () => {
  it('count as completed but as incorrect for accuracy, and break the streak', () => {
    const rows = [
      row('2026-12-19', 'starspell', 'won'),
      row('2026-12-20', 'starspell', 'revealed'),
      row('2026-12-21', 'starspell', 'lost'),
    ];
    const stats = computeStats(rows, '2026-12-21', null);
    expect(stats.games.starspell).toMatchObject({ completed: 3, won: 1, lost: 1, revealed: 1, accuracy: 33, currentStreak: 0, longestStreak: 1 });
    expect(stats.overall).toEqual({ completed: 3, won: 1, lost: 1, revealed: 1, accuracy: 33 });
  });
  it('a late reveal is a completed (played later) day', () => {
    const rows = [row('2026-12-20', 'starspell', 'revealed', { late: true })];
    expect(dayStatus(rows, '2026-12-20').games.starspell).toBe('played_later');
  });
  it('a revealed answer is a journal discovery', () => {
    const journal = buildJournal([row('2026-12-21', 'starspell', 'revealed', { q: 'ss-0009' })]);
    expect(journal).toHaveLength(1);
    expect(journal[0]).toMatchObject({ questionId: 'ss-0009', fact: 'Fact about ss-0009' });
  });
});

describe('accuracy', () => {
  it('is correct ÷ completed per game, pooled (not averaged) for all games, and — when nothing is completed', () => {
    const rows = [
      row('2026-12-21', 'starspell', 'won'), // 1/1 = 100
      row('2026-12-18', 'fact_or_fiction', 'won'),
      row('2026-12-19', 'fact_or_fiction', 'lost'),
      row('2026-12-20', 'fact_or_fiction', 'revealed'), // 1/3 = 33
      row('2026-12-21', 'fact_or_fiction', 'in_progress'), // unfinished: ignored
    ];
    const stats = computeStats(rows, '2026-12-21', null);
    expect(stats.games.starspell.accuracy).toBe(100);
    expect(stats.games.fact_or_fiction).toMatchObject({ completed: 3, accuracy: 33 });
    expect(stats.overall).toMatchObject({ completed: 4, won: 2, accuracy: 50 }); // not (100 + 33) / 2
    expect(stats.games.cosmic_mystery.accuracy).toBeNull();
    expect(computeStats([], '2026-12-21', null).overall.accuracy).toBeNull();
  });
});

describe('dedupe and calendar', () => {
  it('prefers terminal over draft and the earlier completion between terminals', () => {
    const rows = dedupeActivity([
      row('2026-12-21', 'starspell', 'in_progress'),
      row('2026-12-21', 'starspell', 'lost', { at: '2026-12-21T12:00:00.000Z' }),
      row('2026-12-21', 'starspell', 'won', { at: '2026-12-21T09:00:00.000Z' }),
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.status).toBe('won');
  });
  it('reports per-game day status for the calendar', () => {
    const d = dayStatus([row('2026-12-21', 'starspell', 'won'), row('2026-12-21', 'fact_or_fiction', 'won', { late: true }), row('2026-12-21', 'cosmic_mystery', 'in_progress')], '2026-12-21');
    expect(d.completed).toBe(2);
    expect(d.games).toEqual({
      cosmic_mystery: 'in_progress',
      name_that_space: 'none',
      fact_or_fiction: 'played_later',
      space_trivia: 'none',
      starspell: 'completed_on_day',
    });
  });
});

describe('Cosmic Journal', () => {
  it('lists each discovered question once (even after a reshuffle repeat), newest first', () => {
    const journal = buildJournal([
      row('2026-12-01', 'starspell', 'won', { q: 'ss-0001', at: '2026-12-01T05:00:00.000Z' }),
      row('2026-12-21', 'starspell', 'won', { q: 'ss-0001', at: '2026-12-21T05:00:00.000Z' }),
      row('2026-12-10', 'fact_or_fiction', 'lost', { q: 'fof-0002', at: '2026-12-10T05:00:00.000Z' }),
      row('2026-12-11', 'fact_or_fiction', 'in_progress', { q: 'fof-0003' }),
    ]);
    expect(journal.map((e) => e.questionId)).toEqual(['fof-0002', 'ss-0001']);
    expect(journal[1]!.discoveredOn).toBe('2026-12-01');
    expect(searchJournal(journal, 'FACT ABOUT SS')).toHaveLength(1);
    expect(searchJournal(journal, '  ')).toHaveLength(2);
  });
});
