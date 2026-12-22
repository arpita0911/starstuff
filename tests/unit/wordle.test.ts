import { describe, expect, it } from 'vitest';
import { evaluateLetters, isAllowedGuess, keyboardStatus } from '../../supabase/functions/_shared/domain/wordle.ts';
import { DomainError } from '../../supabase/functions/_shared/domain/errors.ts';

describe('evaluateLetters (two-pass, repeated letters)', () => {
  it('marks exact, present and absent letters', () => {
    expect(evaluateLetters('crane', 'comet')).toEqual(['correct', 'absent', 'absent', 'absent', 'present']);
  });
  it('never marks more copies than the target contains', () => {
    // target has one "e" (index 3) and the guess has three, none at index 3: only the leftmost is present.
    expect(evaluateLetters('eerie', 'comet')).toEqual(['present', 'absent', 'absent', 'absent', 'absent']);
    expect(evaluateLetters('geese', 'eerie')).toEqual(['absent', 'correct', 'present', 'absent', 'correct']);
  });
  it('gives exact matches priority over earlier present letters', () => {
    expect(evaluateLetters('lolly', 'world')).toEqual(['absent', 'correct', 'absent', 'correct', 'absent']);
  });
  it('is case-insensitive and rejects length mismatches', () => {
    expect(evaluateLetters('COMET', 'comet')).toEqual(Array(5).fill('correct'));
    expect(() => evaluateLetters('comets', 'comet')).toThrow(DomainError);
  });
});

describe('keyboardStatus', () => {
  it('upgrades but never downgrades keys', () => {
    const kb = keyboardStatus([
      { word: 'crane', marks: evaluateLetters('crane', 'comet') },
      { word: 'ocean', marks: evaluateLetters('ocean', 'comet') },
    ]);
    expect(kb.c).toBe('correct');
    expect(kb.e).toBe('present');
    expect(kb.o).toBe('present');
    expect(kb.r).toBe('absent');
    expect(kb.z).toBe('unused');
  });
});

describe('isAllowedGuess (frozen guesses-v1)', () => {
  it('accepts dictionary words in any case and rejects non-words', () => {
    expect(isAllowedGuess('comet', 'guesses-v1')).toBe(true);
    expect(isAllowedGuess('COMET', 'guesses-v1')).toBe(true);
    expect(isAllowedGuess('qzxvw', 'guesses-v1')).toBe(false);
  });
  it('refuses unknown dictionary versions', () => {
    expect(() => isAllowedGuess('comet', 'guesses-v2')).toThrow(/unsupported dictionary/);
  });
});
