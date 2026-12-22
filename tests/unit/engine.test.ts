// Engine rules for all five games with TEST-ONLY fixtures (tests/fixtures/records.ts).
import { describe, expect, it } from 'vitest';
import { toPlayQuestion } from '../../supabase/functions/_shared/domain/contracts.ts';
import { applyAction, getInitialState, isFinished, replay } from '../../supabase/functions/_shared/domain/engine.ts';
import type { AttemptAction, PlayQuestion } from '../../supabase/functions/_shared/domain/types.ts';
import { fof, mystery, nts, starspell, trivia } from '../fixtures/records.ts';

const DATE = '2026-12-21';
const at = (n: number) => new Date(Date.UTC(2026, 11, 21, 3, 0, n)).toISOString(); // 08:30 IST on DATE
const nextDay = '2026-12-21T19:00:00.000Z'; // 00:30 IST on 2026-12-22

const saturn = toPlayQuestion(
  mystery(1, {
    answerLabel: 'Saturn',
    canonicalAnswer: 'Saturn',
    acceptedAnswers: ['Saturn', 'planet Saturn'],
    typoTolerantAliases: ['Saturn'],
    rejectedAnswers: ['Jupiter', 'Uranus'],
  }),
);

const guess = (value: string, n: number): AttemptAction => ({ type: 'guess', value, at: at(n) });
const errCode = (fn: () => unknown): string => {
  try {
    fn();
  } catch (e) {
    return (e as { code: string }).code;
  }
  return 'NO_ERROR';
};

describe('Cosmic Mystery', () => {
  it('starts with one clue visible', () => {
    expect(getInitialState(saturn)).toMatchObject({ status: 'not_started', visibleClues: 1 });
  });
  it('accepts exact answers and aliases regardless of capitalisation and spacing', () => {
    expect(replay(saturn, [guess('  SATURN!', 1)], DATE).status).toBe('won');
    expect(replay(saturn, [guess('Planet   saturn', 1)], DATE).status).toBe('won');
  });
  it('accepts a one-edit typo of a typo-tolerant alias', () => {
    expect(replay(saturn, [guess('Satrun', 1)], DATE).status).toBe('won');
    expect(replay(saturn, [guess('Saturnn', 1)], DATE).status).toBe('won');
  });
  it('rejects explicit wrong answers and far typos', () => {
    const s = replay(saturn, [guess('Jupiter', 1), guess('Sbtuxn', 2)], DATE);
    expect(s).toMatchObject({ status: 'in_progress', visibleClues: 3 });
  });
  it('reveals clues manually without consuming guesses, up to three', () => {
    const s = replay(saturn, [{ type: 'reveal_clue', at: at(1) }, { type: 'reveal_clue', at: at(2) }], DATE);
    expect(s).toMatchObject({ visibleClues: 3, status: 'in_progress' });
    expect(errCode(() => applyAction(saturn, [{ type: 'reveal_clue', at: at(1) }, { type: 'reveal_clue', at: at(2) }], { type: 'reveal_clue', at: at(3) }, DATE))).toBe('NO_CLUES_LEFT');
  });
  it('rejects empty and duplicate guesses without consuming one', () => {
    expect(errCode(() => replay(saturn, [guess(' ... ', 1)], DATE))).toBe('EMPTY_GUESS');
    expect(errCode(() => replay(saturn, [guess('x'.repeat(121), 1)], DATE))).toBe('GUESS_TOO_LONG');
    expect(errCode(() => replay(saturn, [guess('Jupiter', 1), guess('JUPITER.', 2)], DATE))).toBe('DUPLICATE_GUESS');
  });
  it('loses after three wrong guesses and finishes with all clues', () => {
    const s = replay(saturn, [guess('Jupiter', 1), guess('Uranus', 2), guess('Neptune', 3)], DATE);
    expect(s).toMatchObject({ status: 'lost', visibleClues: 3 });
    expect(s.result).toMatchObject({ outcome: 'lost', answerLabel: 'Saturn', streakEligible: true, completionDate: DATE });
    expect(errCode(() => applyAction(saturn, [guess('Jupiter', 1), guess('Uranus', 2), guess('Neptune', 3)], guess('Saturn', 4), DATE))).toBe('ALREADY_FINISHED');
  });
  it('rejects actions of another game', () => {
    expect(errCode(() => replay(saturn, [{ type: 'answer_boolean', value: true, at: at(1) }], DATE))).toBe('WRONG_ACTION_TYPE');
  });
});

describe.each([
  ['Name That Space', toPlayQuestion(nts(1, 'c'))],
  ['Event Horizon', toPlayQuestion(trivia(1, 'c'))],
])('%s (multiple choice)', (_label, q: PlayQuestion) => {
  it('wins on the correct option and loses on any other', () => {
    expect(replay(q, [{ type: 'answer_option', optionId: 'c', at: at(1) }], DATE).status).toBe('won');
    const lost = replay(q, [{ type: 'answer_option', optionId: 'a', at: at(1) }], DATE);
    expect(lost.status).toBe('lost');
    expect(isFinished(lost)).toBe(true);
  });
  it('allows only one answer and only real options', () => {
    expect(errCode(() => replay(q, [{ type: 'answer_option', optionId: 'a', at: at(1) }, { type: 'answer_option', optionId: 'c', at: at(2) }], DATE))).toBe('ALREADY_FINISHED');
    expect(errCode(() => replay(q, [{ type: 'answer_option', optionId: 'e' as 'a', at: at(1) }], DATE))).toBe('INVALID_OPTION');
  });
});

describe('Fact or Fiction', () => {
  it('wins when the verdict matches', () => {
    expect(replay(toPlayQuestion(fof(1, false)), [{ type: 'answer_boolean', value: false, at: at(1) }], DATE).status).toBe('won');
    expect(replay(toPlayQuestion(fof(2, true)), [{ type: 'answer_boolean', value: false, at: at(1) }], DATE).status).toBe('lost');
  });
});

describe('Starspell', () => {
  const q = toPlayQuestion(starspell(1, 'comet'));
  const word = (value: string, n: number): AttemptAction => ({ type: 'submit_word', value, at: at(n) });
  it('wins on the target in any case', () => {
    expect(replay(q, [word('crane', 1), word('COMET', 2)], DATE).status).toBe('won');
  });
  it('validates letters, length, dictionary and duplicates without consuming a guess', () => {
    expect(errCode(() => replay(q, [word('co-et', 1)], DATE))).toBe('INVALID_WORD');
    expect(errCode(() => replay(q, [word('comets', 1)], DATE))).toBe('WRONG_WORD_LENGTH');
    expect(errCode(() => replay(q, [word('qzxvw', 1)], DATE))).toBe('NOT_IN_DICTIONARY');
    expect(errCode(() => replay(q, [word('crane', 1), word('Crane', 2)], DATE))).toBe('DUPLICATE_GUESS');
  });
  it('loses after six wrong guesses and evaluates repeated letters', () => {
    const words = ['crane', 'eerie', 'sound', 'light', 'plumb', 'dwarf'];
    const s = replay(q, words.map(word), DATE);
    expect(s.status).toBe('lost');
    if (s.gameId !== 'starspell') throw new Error('unexpected state');
    expect(s.guesses[1]!.marks).toEqual(['present', 'absent', 'absent', 'absent', 'absent']);
  });
});

describe('reveal answer (every game)', () => {
  const reveal = (n: number): AttemptAction => ({ type: 'reveal_answer', at: at(n) });
  const word = (value: string, n: number): AttemptAction => ({ type: 'submit_word', value, at: at(n) });
  const all: PlayQuestion[] = [saturn, toPlayQuestion(nts(7)), toPlayQuestion(fof(8, true)), toPlayQuestion(trivia(9)), toPlayQuestion(starspell(10, 'comet'))];
  it.each(all.map((q) => [q.gameId, q] as const))('%s: finishes with the revealed outcome before any guess', (_id, q) => {
    const s = replay(q, [reveal(1)], DATE);
    expect(s.status).toBe('revealed');
    expect(isFinished(s)).toBe(true);
    expect(s.result).toMatchObject({ outcome: 'revealed', completionDate: DATE, streakEligible: true, answerLabel: q.answerLabel });
  });
  it('keeps earlier guesses, shows every Mystery clue, and blocks further actions', () => {
    const s = replay(saturn, [guess('Jupiter', 1), reveal(2)], DATE);
    expect(s).toMatchObject({ status: 'revealed', visibleClues: 3 });
    if (s.gameId !== 'cosmic_mystery') throw new Error('unexpected state');
    expect(s.guesses).toEqual([{ value: 'Jupiter', correct: false }]);
    expect(errCode(() => replay(saturn, [reveal(1), guess('Saturn', 2)], DATE))).toBe('ALREADY_FINISHED');
    expect(errCode(() => replay(saturn, [reveal(1), reveal(2)], DATE))).toBe('ALREADY_FINISHED');
    const q = toPlayQuestion(starspell(11, 'comet'));
    expect(errCode(() => replay(q, [word('comet', 1), reveal(2)], DATE))).toBe('ALREADY_FINISHED');
  });
  it('a late reveal is completed but not streak-eligible', () => {
    expect(replay(saturn, [{ type: 'reveal_answer', at: nextDay }], DATE).result).toMatchObject({ outcome: 'revealed', completionDate: '2026-12-22', streakEligible: false });
  });
  it('rejects a malformed reveal action', () => {
    expect(errCode(() => replay(saturn, [{ type: 'reveal_answer', at: at(1), value: 'x' } as AttemptAction], DATE))).toBe('INVALID_ACTION');
  });
  it('applyAction appends a reveal', () => {
    const { state, actions } = applyAction(saturn, [], reveal(1), DATE);
    expect(actions).toEqual([reveal(1)]);
    expect(state.status).toBe('revealed');
  });
});

describe('replay invariants', () => {
  const q = toPlayQuestion(fof(3, true));
  it('rejects decreasing timestamps and actions before the assigned IST date', () => {
    expect(errCode(() => replay(saturn, [guess('Jupiter', 5), guess('Uranus', 4)], DATE))).toBe('ACTION_TIME_ORDER');
    expect(errCode(() => replay(q, [{ type: 'answer_boolean', value: true, at: '2026-12-20T18:29:59.999Z' }], DATE))).toBe('ACTION_BEFORE_ASSIGNMENT');
  });
  it('accepts a late completion but marks it not streak-eligible', () => {
    const s = replay(q, [{ type: 'answer_boolean', value: true, at: nextDay }], DATE);
    expect(s.result).toMatchObject({ outcome: 'won', completionDate: '2026-12-22', streakEligible: false });
  });
  it('counts 23:59 IST as the same day', () => {
    const s = replay(q, [{ type: 'answer_boolean', value: true, at: '2026-12-21T18:29:59.999Z' }], DATE);
    expect(s.result?.streakEligible).toBe(true);
  });
  it('rejects malformed actions and more than ten actions', () => {
    expect(errCode(() => replay(q, [{ type: 'answer_boolean', value: true, at: '2026-12-21' } as AttemptAction], DATE))).toBe('INVALID_ACTION');
    expect(errCode(() => replay(q, [{ type: 'answer_boolean', value: true, at: at(1), extra: 1 } as AttemptAction], DATE))).toBe('INVALID_ACTION');
    const many = Array.from({ length: 11 }, (_, i) => ({ type: 'reveal_clue', at: at(i) }) as AttemptAction);
    expect(errCode(() => replay(saturn, many, DATE))).toBe('TOO_MANY_ACTIONS');
  });
  it('is deterministic', () => {
    const actions = [guess('Jupiter', 1), guess('Satrun', 2)];
    expect(replay(saturn, actions, DATE)).toEqual(replay(saturn, actions, DATE));
  });
});
