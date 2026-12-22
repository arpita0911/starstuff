// Typed domain errors. Invalid actions throw these and never mutate or consume anything.

export type DomainErrorCode =
  | 'INVALID_ACTION'
  | 'WRONG_ACTION_TYPE'
  | 'ALREADY_FINISHED'
  | 'TOO_MANY_ACTIONS'
  | 'ACTION_TIME_ORDER'
  | 'ACTION_BEFORE_ASSIGNMENT'
  | 'NO_CLUES_LEFT'
  | 'EMPTY_GUESS'
  | 'GUESS_TOO_LONG'
  | 'DUPLICATE_GUESS'
  | 'INVALID_OPTION'
  | 'INVALID_WORD'
  | 'WRONG_WORD_LENGTH'
  | 'NOT_IN_DICTIONARY'
  | 'UNKNOWN_DICTIONARY'
  | 'INVALID_DATE';

export class DomainError extends Error {
  readonly code: DomainErrorCode;
  constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}

export function isDomainError(e: unknown): e is DomainError {
  return e instanceof DomainError;
}
