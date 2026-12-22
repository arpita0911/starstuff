// TEST-ONLY fixture factories. Never used as content; not part of any pack.
import type {
  CosmicMystery,
  Difficulty,
  FactOrFiction,
  NameThatSpace,
  OptionId,
  SpaceTrivia,
  Starspell,
} from '../../supabase/functions/_shared/domain/types.ts';

const evidence = (n = 1) =>
  Array.from({ length: n }, (_, i) => ({
    title: `Fixture source ${i + 1}`,
    publisher: 'Test Publisher',
    url: `https://example.org/fixture/page-${i + 1}`,
    accessedOn: '2026-12-21',
    section: 'Fixture section',
    supportedClaims: ['Fixture claim used only by unit tests.'],
  }));

const review = (difficulty: Difficulty) => ({
  status: 'reviewed' as const,
  reviewedOn: '2026-12-21',
  difficultyRationale: 'Fixture rationale for unit tests only.',
  sources: evidence(difficulty === 'hard' ? 2 : 1),
  notes: 'Fixture notes for unit tests only.',
});

export function mystery(n: number, over: Partial<CosmicMystery> = {}): CosmicMystery {
  const difficulty = over.difficulty ?? 'easy';
  const word = `Fixtureword${String.fromCharCode(97 + (n % 26))}${String.fromCharCode(97 + Math.floor(n / 26) % 26)}`;
  return {
    id: `cm-${String(n).padStart(4, '0')}`,
    version: 1,
    gameId: 'cosmic_mystery',
    difficulty,
    topic: 'planetary',
    answerLabel: word,
    explanation: `Fixture explanation number ${n} that is long enough to satisfy the schema limits.`,
    fact: `Fixture fact number ${n} for tests.`,
    review: review(difficulty),
    clues: [`Fixture clue one for record ${n}.`, `Fixture clue two for record ${n}.`, `Fixture clue three for record ${n}.`],
    canonicalAnswer: word,
    acceptedAnswers: [word],
    typoTolerantAliases: [],
    rejectedAnswers: [`neighbor one ${n}`, `neighbor two ${n}`],
    ...over,
  };
}

/** 20 valid mystery fixtures for batch `batch` with the 6/9/5 split. */
export function mysteryBatch(batch: number): CosmicMystery[] {
  const start = (batch - 1) * 20 + 1;
  return Array.from({ length: 20 }, (_, i) => {
    const difficulty: Difficulty = i < 6 ? 'easy' : i < 15 ? 'medium' : 'hard';
    return mystery(start + i, { difficulty, review: review(difficulty) });
  });
}

const options = () =>
  [
    { id: 'a', text: 'Option alpha' },
    { id: 'b', text: 'Option bravo' },
    { id: 'c', text: 'Option charlie' },
    { id: 'd', text: 'Option delta' },
  ] as SpaceTrivia['options'];

const rationales = { a: 'Rationale a text.', b: 'Rationale b text.', c: 'Rationale c text.', d: 'Rationale d text.' };

const labelFor = (id: OptionId) => ({ a: 'Option alpha', b: 'Option bravo', c: 'Option charlie', d: 'Option delta' })[id];

export function trivia(n: number, correct: OptionId = 'a', over: Partial<SpaceTrivia> = {}): SpaceTrivia {
  return {
    id: `et-${String(n).padStart(4, '0')}`,
    version: 1,
    gameId: 'space_trivia',
    difficulty: 'easy',
    topic: 'observation',
    answerLabel: labelFor(correct),
    explanation: `Fixture trivia explanation ${n} long enough for the schema.`,
    fact: `Fixture trivia fact ${n} text.`,
    review: review('easy'),
    prompt: `Fixture trivia prompt number ${n}?`,
    options: options(),
    correctOptionId: correct,
    distractorRationales: rationales,
    calculation: false,
    ...over,
  };
}

export function nts(n: number, correct: OptionId = 'a'): NameThatSpace {
  return {
    id: `nts-${String(n).padStart(4, '0')}`,
    version: 1,
    gameId: 'name_that_space',
    difficulty: 'easy',
    topic: 'galaxies',
    answerLabel: labelFor(correct),
    explanation: `Fixture image explanation ${n} long enough for the schema.`,
    fact: `Fixture image fact ${n} text.`,
    review: review('easy'),
    prompt: 'Which object is shown in this fixture?',
    options: options(),
    correctOptionId: correct,
    distractorRationales: rationales,
    image: {
      path: `/astro/nts-${String(n).padStart(4, '0')}-deadbeef.webp`,
      alt: 'A fixture image description.',
      revealedAlt: 'A fixture image description revealed.',
      width: 100,
      height: 100,
      credit: 'Fixture credit',
      sourcePage: 'https://example.org/fixture-image',
      license: 'Fixture license',
      licenseUrl: 'https://example.org/license',
      sha256: 'd'.repeat(64),
      bytes: 1000,
      modifications: 'None (fixture)',
    },
  };
}

export function fof(n: number, isTrue: boolean, difficulty: Difficulty = 'easy'): FactOrFiction {
  return {
    id: `fof-${String(n).padStart(4, '0')}`,
    version: 1,
    gameId: 'fact_or_fiction',
    difficulty,
    topic: 'solar',
    answerLabel: 'Fixture subject',
    explanation: `Fixture statement explanation ${n} long enough for the schema.`,
    fact: `Fixture statement fact ${n} text.`,
    review: review(difficulty),
    statement: `Fixture statement number ${n}.`,
    isTrue,
    correctedStatement: isTrue ? null : `Corrected fixture statement ${n}.`,
  };
}

export function starspell(n: number, word: string): Starspell {
  return {
    id: `ss-${String(n).padStart(4, '0')}`,
    version: 1,
    gameId: 'starspell',
    difficulty: 'easy',
    topic: 'planetary',
    answerLabel: word[0]!.toUpperCase() + word.slice(1),
    explanation: `Fixture word explanation ${n} long enough for the schema.`,
    fact: `Fixture word fact ${n} text.`,
    review: review('easy'),
    word,
    dictionaryVersion: 'guesses-v1',
  };
}
