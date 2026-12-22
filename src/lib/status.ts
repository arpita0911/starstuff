// Challenge status vocabulary, used identically on every screen. Completion and correctness are
// separate: a wrong guess and a revealed answer are both completed challenges.
import type { Outcome } from '@domain/types.ts';

export type ChallengeStatus = 'not_started' | 'in_progress' | Outcome;

export const STATUS_LABELS: Record<ChallengeStatus, string> = {
  not_started: 'Not played',
  in_progress: 'In progress',
  won: 'Correct guess',
  lost: 'Wrong guess',
  revealed: 'Answer revealed',
};

/** True for every completed challenge (correct guess, wrong guess or answer revealed). */
export const isCompleted = (s: string | null | undefined): s is Outcome => s === 'won' || s === 'lost' || s === 'revealed';
