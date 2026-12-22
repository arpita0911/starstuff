// Display metadata for the five fixed games (names come from the shared domain constants).
import { CircleHelp, Image, Sparkles, Telescope, Type, type LucideIcon } from 'lucide-react';
import { GAME_TITLES } from '@domain/constants.ts';
import type { GameId } from '@domain/types.ts';

export const GAME_ICONS: Record<GameId, LucideIcon> = {
  cosmic_mystery: Telescope,
  name_that_space: Image,
  fact_or_fiction: CircleHelp,
  space_trivia: Sparkles,
  starspell: Type,
};

/** One short subtitle per game for the Today cards. */
export const GAME_SUBTITLES: Record<GameId, string> = {
  cosmic_mystery: 'Identify the cosmic mystery.',
  name_that_space: 'Identify a real space image.',
  fact_or_fiction: 'Science or misconception?',
  space_trivia: 'Space trivia.',
  starspell: 'Guess a space-related word.',
};

export const gameTitle = (g: GameId): string => GAME_TITLES[g].title;
