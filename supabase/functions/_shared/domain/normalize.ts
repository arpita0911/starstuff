// Deterministic answer normalization and forgiving Cosmic Mystery matching.
// Spec: STARSTUFF_MASTER_SPECIFICATION.md §6. Portable: no Node/Deno/DOM APIs.

export const MAX_GUESS_LENGTH = 120;

const DASHES = /[\u002D\u2010\u2011\u2012\u2013\u2014\u2015\u2212\uFE58\uFE63\uFF0D_]/g;
const APOSTROPHES = /[\u2018\u2019\u201B\u2032\u02BC\uFF07`\u00B4]/g;
const DOUBLE_QUOTES = /[\u201C\u201D\u201F\u2033\uFF02]/g;
const WHITESPACE = /[\s\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]+/gu;
const COMBINING_MARKS = /\p{M}+/gu;
const TERMINAL_PUNCTUATION = /[.!?,;:]+$/;
const SURROUNDING_QUOTES = /^["']+|["']+$/g;
const NUMERIC_ONLY = /^[+-]?(?=[0-9.]*\d)[0-9.]+$/;

/**
 * Normalize a typed answer: NFKC, lower-case, strip diacritics, unify whitespace,
 * dashes/underscores -> space, curly apostrophes -> ', collapse spaces, and drop
 * unambiguous terminal sentence punctuation. Digits, + and -, decimal points
 * inside tokens, Greek letters and asterisks are preserved.
 */
export function normalizeAnswer(raw: string): string {
  let s = raw.normalize('NFKC').toLowerCase();
  s = s.normalize('NFKD').replace(COMBINING_MARKS, '').normalize('NFC');
  s = s.replace(APOSTROPHES, "'").replace(DOUBLE_QUOTES, '"');
  // A minus/plus sign directly before a digit is meaningful; other dashes separate words.
  s = s.replace(/[\u2212\u2012\u2013](?=\d)/g, '-');
  s = s.replace(/(^|\s)-(?=\d)/g, '$1\u0000');
  // eslint-disable-next-line no-control-regex -- NUL is an internal placeholder protecting a leading minus sign.
  s = s.replace(DASHES, ' ').replace(/\u0000/g, '-');
  s = s.replace(WHITESPACE, ' ').trim();
  if (!NUMERIC_ONLY.test(s)) {
    s = s.replace(TERMINAL_PUNCTUATION, '').trim();
  }
  s = s.replace(SURROUNDING_QUOTES, '').trim();
  return s.replace(/ {2,}/g, ' ');
}

/** True when the normalized form contains at least one letter or digit. */
export function isMeaningful(normalized: string): boolean {
  return /[\p{L}\p{N}]/u.test(normalized);
}

/**
 * Words of a normalized answer for the 1–2 word cap. Hyphens are already spaces;
 * slashes, periods between letters, ampersands and plus signs between words also
 * split, so punctuation cannot hide extra words.
 */
export function answerWords(raw: string): string[] {
  return normalizeAnswer(raw)
    .split(/[\s/&+]+|(?<=\p{L})\.(?=\p{L})/u)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}*]+$/gu, ''))
    .filter((w) => w.length > 0);
}

/** Restricted Damerau-Levenshtein (optimal string alignment) distance. */
export function osaDistance(a: string, b: string): number {
  const al = a.length;
  const bl = b.length;
  if (a === b) return 0;
  if (al === 0) return bl;
  if (bl === 0) return al;
  const d: number[][] = Array.from({ length: al + 1 }, () => new Array<number>(bl + 1).fill(0));
  for (let i = 0; i <= al; i++) d[i]![0] = i;
  for (let j = 0; j <= bl; j++) d[0]![j] = j;
  for (let i = 1; i <= al; i++) {
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, d[i - 2]![j - 2]! + 1);
      }
      d[i]![j] = v;
    }
  }
  return d[al]![bl]!;
}

/**
 * Whether a normalized alias may take part in one-edit fuzzy matching:
 * ASCII letters and spaces only, at least 6 letters, at most 4 tokens.
 */
export function isFuzzyEligible(normalized: string): boolean {
  if (!/^[a-z]+( [a-z]+)*$/.test(normalized)) return false;
  if (normalized.replace(/ /g, '').length < 6) return false;
  return normalized.split(' ').length <= 4;
}

export type MysteryAnswerKey = {
  acceptedAnswers: readonly string[];
  typoTolerantAliases: readonly string[];
  rejectedAnswers: readonly string[];
};

export type MatchResult =
  | { kind: 'invalid'; reason: 'empty' | 'too_long' }
  | { kind: 'correct'; via: 'exact' | 'typo' }
  | { kind: 'incorrect'; via: 'rejected' | 'near_rejected' | 'no_match' };

/**
 * Forgiving but conservative matching for Cosmic Mystery guesses.
 * Order: exact accepted -> exact rejected -> one-edit near rejected -> one-edit
 * typo-tolerant alias (same token count). Ties resolve to rejection.
 */
export function matchesAnswer(key: MysteryAnswerKey, rawGuess: string): MatchResult {
  if (rawGuess.length > MAX_GUESS_LENGTH) return { kind: 'invalid', reason: 'too_long' };
  const guess = normalizeAnswer(rawGuess);
  if (!isMeaningful(guess)) return { kind: 'invalid', reason: 'empty' };

  const accepted = new Set(key.acceptedAnswers.map(normalizeAnswer));
  if (accepted.has(guess)) return { kind: 'correct', via: 'exact' };

  const rejected = key.rejectedAnswers.map(normalizeAnswer);
  if (rejected.includes(guess)) return { kind: 'incorrect', via: 'rejected' };

  if (!isFuzzyEligible(guess)) return { kind: 'incorrect', via: 'no_match' };
  const tokens = guess.split(' ').length;

  for (const r of rejected) {
    if (isFuzzyEligible(r) && osaDistance(guess, r) <= 1) {
      return { kind: 'incorrect', via: 'near_rejected' };
    }
  }
  for (const alias of key.typoTolerantAliases.map(normalizeAnswer)) {
    if (!isFuzzyEligible(alias)) continue;
    if (alias.split(' ').length !== tokens) continue;
    if (osaDistance(guess, alias) <= 1) return { kind: 'correct', via: 'typo' };
  }
  return { kind: 'incorrect', via: 'no_match' };
}
