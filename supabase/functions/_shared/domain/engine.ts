// Pure, deterministic game engine shared by the browser and the Edge Function.
// Spec: STARSTUFF_MASTER_SPECIFICATION.md §5–§7. No clock reads: every action carries `at`.
// Invalid actions throw DomainError and never change state or consume a guess.
// `reveal_answer` is valid in every game until it finishes: it ends the game with the
// 'revealed' outcome (completed, never correct), without consuming or requiring guesses.

import { LIMITS } from './constants.ts';
import { dateInIst, isDateKey, isIsoInstant } from './dates.ts';
import { DomainError } from './errors.ts';
import { matchesAnswer, normalizeAnswer } from './normalize.ts';
import { evaluateLetters, isAllowedGuess, keyboardStatus } from './wordle.ts';
import { OPTION_IDS } from './types.ts';
import type {
  AttemptAction,
  DateKey,
  KeyStatus,
  LetterMark,
  OptionId,
  PlayCosmicMystery,
  PlayFactOrFiction,
  PlayNameThatSpace,
  PlayQuestion,
  PlaySpaceTrivia,
  PlayStarspell,
  Outcome,
  Result,
} from './types.ts';

export type GameStatus = 'not_started' | 'in_progress' | Outcome;

/** Whether a status is terminal (correct guess, wrong guess or answer revealed). */
export const isTerminalStatus = (s: string): s is Outcome => s === 'won' || s === 'lost' || s === 'revealed';
type Base = { status: GameStatus; result: Result | null };

export type MysteryState = Base & {
  gameId: 'cosmic_mystery';
  visibleClues: number;
  guesses: { value: string; correct: boolean }[];
};
export type ChoiceState = Base & { gameId: 'name_that_space' | 'space_trivia'; submittedOptionId: OptionId | null };
export type FactState = Base & { gameId: 'fact_or_fiction'; submittedBoolean: boolean | null };
export type StarspellState = Base & {
  gameId: 'starspell';
  guesses: { word: string; marks: LetterMark[] }[];
  keyboard: Record<string, KeyStatus>;
};
export type GameState = MysteryState | ChoiceState | FactState | StarspellState;

/** State before any action. */
export function getInitialState(question: PlayQuestion): GameState {
  const base: Base = { status: 'not_started', result: null };
  switch (question.gameId) {
    case 'cosmic_mystery':
      return { ...base, gameId: 'cosmic_mystery', visibleClues: 1, guesses: [] };
    case 'name_that_space':
    case 'space_trivia':
      return { ...base, gameId: question.gameId, submittedOptionId: null };
    case 'fact_or_fiction':
      return { ...base, gameId: 'fact_or_fiction', submittedBoolean: null };
    case 'starspell':
      return { ...base, gameId: 'starspell', guesses: [], keyboard: keyboardStatus([]) };
  }
}

/** Replays a full action history; throws DomainError on the first invalid action. */
export function replay(question: PlayQuestion, actions: readonly AttemptAction[], assignmentDate: DateKey): GameState {
  if (!isDateKey(assignmentDate)) throw new DomainError('INVALID_DATE', 'invalid assignment date');
  if (actions.length > LIMITS.maxActions) {
    throw new DomainError('TOO_MANY_ACTIONS', `at most ${LIMITS.maxActions} actions are allowed`);
  }
  let state = getInitialState(question);
  let previousAt: string | null = null;
  for (const action of actions) {
    checkActionShape(action);
    if (isTerminalStatus(state.status)) {
      throw new DomainError('ALREADY_FINISHED', 'no actions are allowed after the game has finished');
    }
    if (previousAt !== null && action.at < previousAt) {
      throw new DomainError('ACTION_TIME_ORDER', 'action times must not go backwards');
    }
    if (dateInIst(action.at) < assignmentDate) {
      throw new DomainError('ACTION_BEFORE_ASSIGNMENT', 'action happened before the assigned IST date');
    }
    state = action.type === 'reveal_answer' ? revealAnswer(question, state, action.at, assignmentDate) : step(question, state, action, assignmentDate);
    previousAt = action.at;
  }
  return state;
}

/** Validates `action` against the history and returns the new state and action list. */
export function applyAction(
  question: PlayQuestion,
  actions: readonly AttemptAction[],
  action: AttemptAction,
  assignmentDate: DateKey,
): { state: GameState; actions: AttemptAction[] } {
  const next = [...actions, action];
  return { state: replay(question, next, assignmentDate), actions: next };
}

/** Whether a state is terminal. */
export function isFinished(state: GameState): boolean {
  return isTerminalStatus(state.status);
}

function checkActionShape(action: AttemptAction): void {
  const a = action as Record<string, unknown>;
  if (typeof a !== 'object' || a === null || !isIsoInstant(a.at)) {
    throw new DomainError('INVALID_ACTION', 'action needs a valid UTC timestamp');
  }
  const ok =
    (a.type === 'reveal_clue' && Object.keys(a).length === 2) ||
    (a.type === 'reveal_answer' && Object.keys(a).length === 2) ||
    (a.type === 'guess' && typeof a.value === 'string' && Object.keys(a).length === 3) ||
    (a.type === 'answer_option' && typeof a.optionId === 'string' && Object.keys(a).length === 3) ||
    (a.type === 'answer_boolean' && typeof a.value === 'boolean' && Object.keys(a).length === 3) ||
    (a.type === 'submit_word' && typeof a.value === 'string' && Object.keys(a).length === 3);
  if (!ok) throw new DomainError('INVALID_ACTION', 'malformed action');
}

function finish(q: PlayQuestion, won: boolean | 'revealed', at: string, assignmentDate: DateKey): Result {
  const completionDate = dateInIst(at);
  return {
    outcome: won === 'revealed' ? 'revealed' : won ? 'won' : 'lost',
    completedAt: at,
    completionDate,
    streakEligible: completionDate === assignmentDate,
    answerLabel: q.answerLabel,
  };
}

/** Ends any unfinished game with the answer revealed; Cosmic Mystery also shows every clue. */
function revealAnswer(q: PlayQuestion, s: GameState, at: string, date: DateKey): GameState {
  const done = { ...s, status: 'revealed' as const, result: finish(q, 'revealed', at, date) };
  return done.gameId === 'cosmic_mystery' ? { ...done, visibleClues: LIMITS.mysteryClues } : done;
}

function step(q: PlayQuestion, s: GameState, a: AttemptAction, date: DateKey): GameState {
  switch (q.gameId) {
    case 'cosmic_mystery':
      return stepMystery(q, s as MysteryState, a, date);
    case 'name_that_space':
    case 'space_trivia':
      return stepChoice(q, s as ChoiceState, a, date);
    case 'fact_or_fiction':
      return stepFact(q, s as FactState, a, date);
    case 'starspell':
      return stepStarspell(q, s as StarspellState, a, date);
  }
}

function wrongType(gameId: string, type: string): never {
  throw new DomainError('WRONG_ACTION_TYPE', `action "${type}" is not valid for ${gameId}`);
}

function stepMystery(q: PlayCosmicMystery, s: MysteryState, a: AttemptAction, date: DateKey): MysteryState {
  if (a.type === 'reveal_clue') {
    if (s.visibleClues >= LIMITS.mysteryClues) throw new DomainError('NO_CLUES_LEFT', 'all clues are already visible');
    return { ...s, status: 'in_progress', visibleClues: s.visibleClues + 1 };
  }
  if (a.type !== 'guess') wrongType(q.gameId, a.type);
  const match = matchesAnswer(q, a.value);
  if (match.kind === 'invalid') {
    throw new DomainError(match.reason === 'empty' ? 'EMPTY_GUESS' : 'GUESS_TOO_LONG', 'guess is not valid');
  }
  const norm = normalizeAnswer(a.value);
  if (s.guesses.some((g) => normalizeAnswer(g.value) === norm)) {
    throw new DomainError('DUPLICATE_GUESS', 'this guess was already made');
  }
  const correct = match.kind === 'correct';
  const guesses = [...s.guesses, { value: a.value, correct }];
  if (correct) return { ...s, guesses, status: 'won', result: finish(q, true, a.at, date) };
  if (guesses.length >= LIMITS.mysteryGuesses) {
    return { ...s, guesses, status: 'lost', visibleClues: LIMITS.mysteryClues, result: finish(q, false, a.at, date) };
  }
  return { ...s, guesses, status: 'in_progress', visibleClues: Math.min(LIMITS.mysteryClues, s.visibleClues + 1) };
}

function stepChoice(q: PlayNameThatSpace | PlaySpaceTrivia, s: ChoiceState, a: AttemptAction, date: DateKey): ChoiceState {
  if (a.type !== 'answer_option') wrongType(q.gameId, a.type);
  if (!(OPTION_IDS as readonly string[]).includes(a.optionId)) throw new DomainError('INVALID_OPTION', 'unknown option');
  const won = a.optionId === q.correctOptionId;
  return { ...s, submittedOptionId: a.optionId, status: won ? 'won' : 'lost', result: finish(q, won, a.at, date) };
}

function stepFact(q: PlayFactOrFiction, s: FactState, a: AttemptAction, date: DateKey): FactState {
  if (a.type !== 'answer_boolean') wrongType(q.gameId, a.type);
  const won = a.value === q.isTrue;
  return { ...s, submittedBoolean: a.value, status: won ? 'won' : 'lost', result: finish(q, won, a.at, date) };
}

/** Validates a Starspell guess without consuming it; returns the lower-case word. */
export function checkStarspellGuess(q: PlayStarspell, previous: readonly string[], raw: string): string {
  if (!/^[A-Za-z]+$/.test(raw)) throw new DomainError('INVALID_WORD', 'use letters A–Z only');
  const word = raw.toLowerCase();
  if (word.length !== q.word.length) {
    throw new DomainError('WRONG_WORD_LENGTH', `the word has ${q.word.length} letters`);
  }
  if (word !== q.word && !isAllowedGuess(word, q.dictionaryVersion)) {
    throw new DomainError('NOT_IN_DICTIONARY', 'not in the word list');
  }
  if (previous.includes(word)) throw new DomainError('DUPLICATE_GUESS', 'this word was already guessed');
  return word;
}

function stepStarspell(q: PlayStarspell, s: StarspellState, a: AttemptAction, date: DateKey): StarspellState {
  if (a.type !== 'submit_word') wrongType(q.gameId, a.type);
  const word = checkStarspellGuess(
    q,
    s.guesses.map((g) => g.word),
    a.value,
  );
  const guesses = [...s.guesses, { word, marks: evaluateLetters(word, q.word) }];
  const keyboard = keyboardStatus(guesses);
  if (word === q.word) return { ...s, guesses, keyboard, status: 'won', result: finish(q, true, a.at, date) };
  if (guesses.length >= LIMITS.starspellGuesses) {
    return { ...s, guesses, keyboard, status: 'lost', result: finish(q, false, a.at, date) };
  }
  return { ...s, guesses, keyboard, status: 'in_progress' };
}
