import { describe, expect, it } from 'vitest';
import {
  answerWords,
  isFuzzyEligible,
  matchesAnswer,
  normalizeAnswer,
  osaDistance,
} from '../../supabase/functions/_shared/domain/normalize.ts';

describe('normalizeAnswer', () => {
  it('lower-cases, trims and collapses whitespace', () => {
    expect(normalizeAnswer('  Black\u00A0\tHole  ')).toBe('black hole');
  });
  it('treats dash variants and underscores as spaces', () => {
    expect(normalizeAnswer('Hale–Bopp')).toBe('hale bopp');
    expect(normalizeAnswer('hot-jupiter')).toBe('hot jupiter');
    expect(normalizeAnswer('red_giant')).toBe('red giant');
  });
  it('strips diacritics and applies NFKC', () => {
    expect(normalizeAnswer('Ｃｅｒｅｓ')).toBe('ceres');
    expect(normalizeAnswer('Oort clóud')).toBe('oort cloud');
  });
  it('unifies curly apostrophes', () => {
    expect(normalizeAnswer('Barnard\u2019s Star')).toBe("barnard's star");
  });
  it('removes unambiguous terminal punctuation but keeps digits, decimals, signs, Greek and asterisks', () => {
    expect(normalizeAnswer('Saturn!')).toBe('saturn');
    expect(normalizeAnswer('M31.')).toBe('m31');
    expect(normalizeAnswer('1.5')).toBe('1.5');
    expect(normalizeAnswer('-3')).toBe('-3');
    expect(normalizeAnswer('α Centauri')).toBe('α centauri');
    expect(normalizeAnswer('Sgr A*')).toBe('sgr a*');
  });
  it('produces empty for punctuation-only input', () => {
    expect(normalizeAnswer(' ... ')).toBe('');
  });
});

describe('answerWords', () => {
  it('counts hyphenated or slashed words separately', () => {
    expect(answerWords('Hale-Bopp')).toHaveLength(2);
    expect(answerWords('red/giant/star')).toHaveLength(3);
    expect(answerWords('Saturn')).toHaveLength(1);
    expect(answerWords('Shoemaker-Levy 9')).toHaveLength(3);
  });
});

describe('osaDistance', () => {
  it('handles substitutions, insertions and adjacent transpositions as one edit', () => {
    expect(osaDistance('pulsar', 'pulsar')).toBe(0);
    expect(osaDistance('pulsar', 'pulser')).toBe(1);
    expect(osaDistance('saturn', 'satrun')).toBe(1);
    expect(osaDistance('saturn', 'saturnn')).toBe(1);
    expect(osaDistance('pulsar', 'quasar')).toBe(2);
  });
});

describe('isFuzzyEligible', () => {
  it('requires ascii letters, >=6 letters and <=4 tokens', () => {
    expect(isFuzzyEligible('saturn')).toBe(true);
    expect(isFuzzyEligible('mars')).toBe(false);
    expect(isFuzzyEligible('m31')).toBe(false);
    expect(isFuzzyEligible('red giant')).toBe(true);
    expect(isFuzzyEligible('a b c d e')).toBe(false);
  });
});

describe('matchesAnswer', () => {
  const key = {
    acceptedAnswers: ['Andromeda', 'Andromeda Galaxy', 'M31', 'Messier 31'],
    typoTolerantAliases: ['Andromeda', 'Andromeda Galaxy'],
    rejectedAnswers: ['Milky Way', 'Triangulum'],
  };
  it('accepts canonical answer and curated aliases case-insensitively', () => {
    expect(matchesAnswer(key, 'andromeda')).toEqual({ kind: 'correct', via: 'exact' });
    expect(matchesAnswer(key, 'M31')).toEqual({ kind: 'correct', via: 'exact' });
    expect(matchesAnswer(key, 'messier-31')).toEqual({ kind: 'correct', via: 'exact' });
  });
  it('accepts one-edit typos of typo-tolerant aliases only', () => {
    expect(matchesAnswer(key, 'Andromdea')).toEqual({ kind: 'correct', via: 'typo' });
    expect(matchesAnswer(key, 'Andromeda Galaxi')).toEqual({ kind: 'correct', via: 'typo' });
    expect(matchesAnswer(key, 'Andrmdea')).toEqual({ kind: 'incorrect', via: 'no_match' });
    expect(matchesAnswer(key, 'M32')).toEqual({ kind: 'incorrect', via: 'no_match' });
  });
  it('rejects curated near-neighbours and their one-edit variants', () => {
    expect(matchesAnswer(key, 'Milky Way')).toEqual({ kind: 'incorrect', via: 'rejected' });
    expect(matchesAnswer(key, 'Triangulm')).toEqual({ kind: 'incorrect', via: 'near_rejected' });
  });
  it('never matches substrings or fragments', () => {
    expect(matchesAnswer(key, 'Andro')).toEqual({ kind: 'incorrect', via: 'no_match' });
    expect(matchesAnswer(key, 'galaxy')).toEqual({ kind: 'incorrect', via: 'no_match' });
  });
  it('flags empty and overlong guesses as invalid (not consumed)', () => {
    expect(matchesAnswer(key, '  ?! ')).toEqual({ kind: 'invalid', reason: 'empty' });
    expect(matchesAnswer(key, 'x'.repeat(121))).toEqual({ kind: 'invalid', reason: 'too_long' });
  });
  it('prefers rejection on a tie between a typo alias and a rejected neighbour', () => {
    const tie = { acceptedAnswers: ['pulsar'], typoTolerantAliases: ['pulsar'], rejectedAnswers: ['pulsars x', 'pulsbr'] };
    // "pulsbr" is rejected exactly; "pulsar" one edit from both would be rejected first.
    expect(matchesAnswer(tie, 'pulsbr')).toEqual({ kind: 'incorrect', via: 'rejected' });
    expect(matchesAnswer(tie, 'pulsbar')).toEqual({ kind: 'incorrect', via: 'near_rejected' });
  });
});
