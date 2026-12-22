// Starspell letter evaluation and guess validation. Spec: STARSTUFF_MASTER_SPECIFICATION.md §5.
// Two-pass evaluation: exact positions first, then remaining target letter counts left to right.

import { DomainError } from './errors.ts';
import { DICTIONARY_VERSION, isDictionaryWord } from './wordlist.generated.ts';
import type { KeyStatus, LetterMark } from './types.ts';

/** Marks for each position of `guess` against `target` (both lower-case, same length). */
export function evaluateLetters(guess: string, target: string): LetterMark[] {
  const g = guess.toLowerCase();
  const t = target.toLowerCase();
  if (g.length !== t.length) throw new DomainError('WRONG_WORD_LENGTH', 'guess and target lengths differ');
  const marks: LetterMark[] = new Array<LetterMark>(g.length).fill('absent');
  const remaining = new Map<string, number>();
  for (let i = 0; i < t.length; i++) {
    if (g[i] === t[i]) marks[i] = 'correct';
    else remaining.set(t[i]!, (remaining.get(t[i]!) ?? 0) + 1);
  }
  for (let i = 0; i < g.length; i++) {
    if (marks[i] === 'correct') continue;
    const left = remaining.get(g[i]!) ?? 0;
    if (left > 0) {
      marks[i] = 'present';
      remaining.set(g[i]!, left - 1);
    }
  }
  return marks;
}

const RANK: Record<KeyStatus, number> = { unused: 0, absent: 1, present: 2, correct: 3 };

/** Keyboard state: correct > present > absent > unused; a key is never downgraded. */
export function keyboardStatus(guesses: readonly { word: string; marks: readonly LetterMark[] }[]): Record<string, KeyStatus> {
  const out: Record<string, KeyStatus> = {};
  for (const letter of 'abcdefghijklmnopqrstuvwxyz') out[letter] = 'unused';
  for (const { word, marks } of guesses) {
    for (let i = 0; i < word.length; i++) {
      const letter = word[i]!.toLowerCase();
      const mark = marks[i]!;
      if (RANK[mark] > RANK[out[letter] ?? 'unused']) out[letter] = mark;
    }
  }
  return out;
}

/** Supported frozen dictionary versions. A new version is added here, never by editing one. */
export const SUPPORTED_DICTIONARIES = [DICTIONARY_VERSION] as const;

/** Whether `word` (any case) is an allowed guess in the given dictionary version. */
export function isAllowedGuess(word: string, dictionaryVersion: string): boolean {
  if (dictionaryVersion !== DICTIONARY_VERSION) {
    throw new DomainError('UNKNOWN_DICTIONARY', `unsupported dictionary version "${dictionaryVersion}"`);
  }
  return isDictionaryWord(word.toLowerCase());
}
