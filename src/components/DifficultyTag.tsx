import { DIFFICULTY_LABELS } from '@domain/constants.ts';
import type { Difficulty } from '@domain/types.ts';

/** Difficulty is always written out; colour is secondary. */
export function DifficultyTag({ difficulty }: { difficulty: Difficulty }) {
  return <span className={`tag tag-${difficulty}`}>{DIFFICULTY_LABELS[difficulty]}</span>;
}
