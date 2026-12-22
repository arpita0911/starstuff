import type { DomainErrorCode } from '@domain/errors.ts';
import type { NextStep } from '@/components/ResultPanel.tsx';
import type { useGame } from '@/state/useGame.ts';

export type GameHandle = ReturnType<typeof useGame>;

export type GameProps = {
  game: GameHandle;
  next: NextStep;
};

const MESSAGES: Partial<Record<DomainErrorCode | 'BUSY' | 'STORAGE', string>> = {
  EMPTY_GUESS: 'Type a guess first.',
  GUESS_TOO_LONG: 'Keep your guess under 120 characters.',
  DUPLICATE_GUESS: 'You already tried that.',
  NOT_IN_DICTIONARY: 'Not in the word list.',
  INVALID_WORD: 'Use the letters A to Z only.',
  NO_CLUES_LEFT: 'All three clues are showing.',
  ALREADY_FINISHED: 'This game is already finished.',
  TOO_MANY_ACTIONS: 'This game can’t take more moves.',
};

export function messageFor(code: string, fallback: string): string {
  return MESSAGES[code as keyof typeof MESSAGES] ?? fallback;
}
