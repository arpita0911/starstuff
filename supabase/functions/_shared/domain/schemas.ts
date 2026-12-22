// Strict Zod schemas for Starstuff content records. Portable: no Node/Deno/DOM APIs.
// Spec: QUESTION_BANK_SPECIFICATION.md §B (schema limits) and §C (quality rules that are
// mechanically checkable). Schema validation is NOT fact verification.

import { z } from 'zod';
import { DIFFICULTIES, GAME_IDS, OPTION_IDS, TOPICS } from './types.ts';
import { answerWords, isFuzzyEligible, normalizeAnswer, osaDistance } from './normalize.ts';

const MARKUP = /<\s*[a-z!/?]|&[a-z]+;|&#\d+;/i;

/** Plain, trimmed, NFC English text with no markup. */
export const plainText = (min: number, max: number) =>
  z
    .string()
    .min(min)
    .max(max)
    .refine((s) => s === s.normalize('NFC'), 'must be Unicode NFC')
    .refine((s) => s === s.trim(), 'must not have leading/trailing whitespace')
    .refine((s) => !MARKUP.test(s), 'must not contain markup or HTML entities')
    // eslint-disable-next-line no-control-regex -- deliberately rejects control characters in content text.
    .refine((s) => !/[\u0000-\u0008\u000B-\u001F\u007F]/.test(s), 'must not contain control characters');

export const dateKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'must be YYYY-MM-DD')
  .refine((s) => {
    const [y, m, d] = s.split('-').map(Number) as [number, number, number];
    const t = new Date(Date.UTC(y, m - 1, d));
    return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
  }, 'must be a real calendar date');

export const httpsUrlSchema = z
  .string()
  .max(500)
  .refine((s) => {
    try {
      const u = new URL(s);
      return u.protocol === 'https:' && u.hostname.includes('.');
    } catch {
      return false;
    }
  }, 'must be an absolute HTTPS URL');

/** An evidence URL must point at a specific page, not a bare site home page. */
const specificUrlSchema = httpsUrlSchema.refine((s) => {
  try {
    const u = new URL(s);
    return u.pathname.replace(/\/+$/, '').length > 0;
  } catch {
    return false;
  }
}, 'evidence URL must be a specific page, not a site home page');

export const gameIdSchema = z.enum(GAME_IDS);
export const difficultySchema = z.enum(DIFFICULTIES);
export const topicSchema = z.enum(TOPICS);
export const optionIdSchema = z.enum(OPTION_IDS);

export const evidenceSchema = z.strictObject({
  title: plainText(3, 200),
  publisher: plainText(2, 120),
  url: specificUrlSchema,
  accessedOn: dateKeySchema,
  section: plainText(2, 200),
  supportedClaims: z.array(plainText(5, 300)).min(1).max(12),
});

export const reviewSchema = z.strictObject({
  status: z.literal('reviewed'),
  reviewedOn: dateKeySchema,
  difficultyRationale: plainText(10, 400),
  sources: z.array(evidenceSchema).min(1).max(6),
  notes: plainText(10, 600),
});

const commonShape = {
  version: z.literal(1),
  difficulty: difficultySchema,
  topic: topicSchema,
  answerLabel: plainText(1, 120),
  explanation: plainText(40, 500),
  fact: plainText(20, 280),
  review: reviewSchema,
};

const idFor = (prefix: string) => z.string().regex(new RegExp(`^${prefix}-\\d{4,}$`), `must match ${prefix}-NNNN`);

export const choiceSchema = z.strictObject({ id: optionIdSchema, text: plainText(1, 120) });
const optionsSchema = z.tuple([choiceSchema, choiceSchema, choiceSchema, choiceSchema]);
const rationalesSchema = z.strictObject({
  a: plainText(5, 400),
  b: plainText(5, 400),
  c: plainText(5, 400),
  d: plainText(5, 400),
});

export const cosmicMysteryBaseSchema = z.strictObject({
  id: idFor('cm'),
  gameId: z.literal('cosmic_mystery'),
  ...commonShape,
  clues: z.tuple([plainText(10, 220), plainText(10, 220), plainText(10, 220)]),
  canonicalAnswer: plainText(1, 120),
  acceptedAnswers: z.array(plainText(1, 120)).min(1).max(30),
  typoTolerantAliases: z.array(plainText(1, 120)).max(20),
  rejectedAnswers: z.array(plainText(1, 120)).max(30),
});

export const imageSchema = z.strictObject({
  path: z.string().regex(/^\/astro\/nts-\d{4,}-[0-9a-f]{8}\.webp$/, 'must be /astro/nts-NNNN-<sha8>.webp'),
  alt: plainText(10, 300),
  revealedAlt: plainText(10, 300),
  width: z.number().int().positive().max(1200),
  height: z.number().int().positive().max(1200),
  credit: plainText(3, 300),
  sourcePage: httpsUrlSchema,
  license: plainText(2, 120),
  licenseUrl: httpsUrlSchema,
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  bytes: z.number().int().positive().max(1024 * 1024),
  modifications: plainText(3, 300),
});

export const nameThatSpaceBaseSchema = z.strictObject({
  id: idFor('nts'),
  gameId: z.literal('name_that_space'),
  ...commonShape,
  prompt: plainText(10, 320),
  options: optionsSchema,
  correctOptionId: optionIdSchema,
  distractorRationales: rationalesSchema,
  image: imageSchema,
});

export const factOrFictionBaseSchema = z.strictObject({
  id: idFor('fof'),
  gameId: z.literal('fact_or_fiction'),
  ...commonShape,
  statement: plainText(10, 320),
  isTrue: z.boolean(),
  correctedStatement: plainText(10, 320).nullable(),
});

export const spaceTriviaBaseSchema = z.strictObject({
  id: idFor('et'),
  gameId: z.literal('space_trivia'),
  ...commonShape,
  prompt: plainText(10, 320),
  options: optionsSchema,
  correctOptionId: optionIdSchema,
  distractorRationales: rationalesSchema,
  calculation: z.boolean(),
});

export const starspellBaseSchema = z.strictObject({
  id: idFor('ss'),
  gameId: z.literal('starspell'),
  ...commonShape,
  word: z.string().regex(/^[a-z]{4,9}$/, 'must be 4–9 lower-case ASCII letters'),
  dictionaryVersion: z.literal('guesses-v1'),
});

type Issue = { path: (string | number)[]; message: string };

/** Whole-word (token sequence) containment of normalized `needle` in normalized `hay`. */
export function containsPhrase(hay: string, needle: string): boolean {
  const h = ` ${normalizeAnswer(hay).replace(/[^\p{L}\p{N}*+\-. ']+/gu, ' ').replace(/[.']/g, ' ').replace(/ +/g, ' ')} `;
  const n = normalizeAnswer(needle).replace(/[^\p{L}\p{N}*+\-. ']+/gu, ' ').replace(/[.']/g, ' ').replace(/ +/g, ' ').trim();
  if (!n) return false;
  return h.includes(` ${n} `);
}

/** Record-level checks for Cosmic Mystery beyond field shapes. */
export function mysteryIssues(r: z.infer<typeof cosmicMysteryBaseSchema>): Issue[] {
  const issues: Issue[] = [];
  const canon = normalizeAnswer(r.canonicalAnswer);
  if (r.canonicalAnswer !== r.answerLabel) {
    issues.push({ path: ['answerLabel'], message: 'answerLabel must exactly match canonicalAnswer' });
  }
  const words = answerWords(r.canonicalAnswer);
  if (words.length < 1 || words.length > 2) {
    issues.push({ path: ['canonicalAnswer'], message: `canonical answer must be 1–2 words, got ${words.length}` });
  }
  if (/^[A-Z0-9]{2,}$/.test(r.canonicalAnswer.replace(/\s/g, '')) && r.canonicalAnswer.length <= 6) {
    issues.push({ path: ['canonicalAnswer'], message: 'canonical answer must not be a bare acronym/catalogue code' });
  }
  const clueNorms = r.clues.map(normalizeAnswer);
  if (new Set(clueNorms).size !== 3) issues.push({ path: ['clues'], message: 'clues must be distinct' });

  const acc = r.acceptedAnswers.map(normalizeAnswer);
  if (new Set(acc).size !== acc.length) issues.push({ path: ['acceptedAnswers'], message: 'duplicate accepted answers after normalization' });
  if (!acc.includes(canon)) issues.push({ path: ['acceptedAnswers'], message: 'acceptedAnswers must include canonicalAnswer' });
  if (acc.some((a) => a.length === 0)) issues.push({ path: ['acceptedAnswers'], message: 'accepted answer normalizes to empty' });

  const rej = r.rejectedAnswers.map(normalizeAnswer);
  if (new Set(rej).size !== rej.length) issues.push({ path: ['rejectedAnswers'], message: 'duplicate rejected answers after normalization' });
  if (rej.length < 2) {
    issues.push({ path: ['rejectedAnswers'], message: 'at least 2 scientifically adjacent rejected answers required' });
  }
  for (const x of rej) {
    if (acc.includes(x)) issues.push({ path: ['rejectedAnswers'], message: `"${x}" is both accepted and rejected` });
  }

  const typo = r.typoTolerantAliases.map(normalizeAnswer);
  if (new Set(typo).size !== typo.length) issues.push({ path: ['typoTolerantAliases'], message: 'duplicate typo-tolerant aliases' });
  for (const t of typo) {
    if (!acc.includes(t)) issues.push({ path: ['typoTolerantAliases'], message: `"${t}" is not an accepted answer` });
    if (!isFuzzyEligible(t)) {
      issues.push({ path: ['typoTolerantAliases'], message: `"${t}" is not fuzzy-eligible (ASCII letters/spaces, >=6 letters, <=4 tokens)` });
    }
    for (const x of rej) {
      if (osaDistance(t, x) <= 2) {
        issues.push({ path: ['typoTolerantAliases'], message: `typo alias "${t}" is within two edits of rejected "${x}"` });
      }
    }
  }

  r.clues.forEach((clue, i) => {
    for (const a of r.acceptedAnswers) {
      if (normalizeAnswer(a).length >= 3 && containsPhrase(clue, a)) {
        issues.push({ path: ['clues', i], message: `clue leaks accepted answer "${a}"` });
      }
    }
  });

  if (r.difficulty === 'hard' && r.review.sources.length < 2) {
    issues.push({ path: ['review', 'sources'], message: 'hard records need at least two evidence sources' });
  }
  return issues;
}

function choiceIssues(r: {
  options: { id: string; text: string }[];
  correctOptionId: string;
  answerLabel: string;
  difficulty: string;
  review: { sources: unknown[] };
}): Issue[] {
  const issues: Issue[] = [];
  const ids = r.options.map((o) => o.id);
  if (ids.join('') !== 'abcd') issues.push({ path: ['options'], message: 'options must have ids a,b,c,d in order' });
  const texts = r.options.map((o) => normalizeAnswer(o.text));
  if (new Set(texts).size !== 4) issues.push({ path: ['options'], message: 'option texts must be unique after normalization' });
  const correct = r.options.find((o) => o.id === r.correctOptionId);
  if (!correct || correct.text !== r.answerLabel) {
    issues.push({ path: ['answerLabel'], message: 'answerLabel must equal the correct option text' });
  }
  for (const o of r.options) {
    if (/^(all|none) of the above$/i.test(o.text.trim())) issues.push({ path: ['options'], message: 'no all/none of the above' });
  }
  if (r.difficulty === 'hard' && r.review.sources.length < 2) {
    issues.push({ path: ['review', 'sources'], message: 'hard records need at least two evidence sources' });
  }
  return issues;
}

const withIssues = <T extends z.ZodType>(schema: T, check: (r: z.infer<T>) => Issue[]) =>
  schema.superRefine((r, ctx) => {
    for (const i of check(r as z.infer<T>)) ctx.addIssue({ code: 'custom', path: i.path, message: i.message });
  });

export const cosmicMysterySchema = withIssues(cosmicMysteryBaseSchema, mysteryIssues);
export const nameThatSpaceSchema = withIssues(nameThatSpaceBaseSchema, (r) => {
  const issues = choiceIssues(r);
  // The pre-answer prompt and neutral alt text must not name the answer.
  if (normalizeAnswer(r.answerLabel).length >= 3) {
    if (containsPhrase(r.prompt, r.answerLabel)) issues.push({ path: ['prompt'], message: 'prompt leaks the answer' });
    if (containsPhrase(r.image.alt, r.answerLabel)) issues.push({ path: ['image', 'alt'], message: 'neutral alt text leaks the answer' });
  }
  return issues;
});
export const spaceTriviaSchema = withIssues(spaceTriviaBaseSchema, (r) => choiceIssues(r));
export const factOrFictionSchema = withIssues(factOrFictionBaseSchema, (r) => {
  const issues: Issue[] = [];
  if (r.isTrue && r.correctedStatement !== null) issues.push({ path: ['correctedStatement'], message: 'must be null for true statements' });
  if (!r.isTrue && r.correctedStatement === null) issues.push({ path: ['correctedStatement'], message: 'required for false statements' });
  if (/^(fact|fiction|true|false)$/i.test(r.answerLabel)) issues.push({ path: ['answerLabel'], message: 'answerLabel must be a scientific subject' });
  if (r.difficulty === 'hard' && r.review.sources.length < 2) issues.push({ path: ['review', 'sources'], message: 'hard records need at least two evidence sources' });
  return issues;
});
export const starspellSchema = withIssues(starspellBaseSchema, (r) => {
  const issues: Issue[] = [];
  if (r.answerLabel.toLowerCase() !== r.word) issues.push({ path: ['answerLabel'], message: 'answerLabel must be the word with conventional capitalization' });
  if (r.difficulty === 'hard' && r.review.sources.length < 2) issues.push({ path: ['review', 'sources'], message: 'hard records need at least two evidence sources' });
  return issues;
});

export const contentRecordSchemas = {
  cosmic_mystery: cosmicMysterySchema,
  name_that_space: nameThatSpaceSchema,
  fact_or_fiction: factOrFictionSchema,
  space_trivia: spaceTriviaSchema,
  starspell: starspellSchema,
} as const;

/** Discriminated union of every content record (unknown keys rejected). */
export const contentRecordSchema = z.discriminatedUnion('gameId', [
  cosmicMysteryBaseSchema,
  nameThatSpaceBaseSchema,
  factOrFictionBaseSchema,
  spaceTriviaBaseSchema,
  starspellBaseSchema,
]);

const quotaSchema = z.strictObject({
  easy: z.number().int().nonnegative(),
  medium: z.number().int().nonnegative(),
  hard: z.number().int().nonnegative(),
});

export const manifestSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{1,63}$/),
  version: z.number().int().positive(),
  schemaVersion: z.literal(1),
  status: z.enum(['draft', 'reviewed']),
  games: z.strictObject({
    cosmic_mystery: quotaSchema,
    name_that_space: quotaSchema,
    fact_or_fiction: quotaSchema,
    space_trivia: quotaSchema,
    starspell: quotaSchema,
  }),
  dictionaryVersion: z.literal('guesses-v1'),
});

/** Stable recursively key-sorted compact JSON used for content hashes. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).filter((k) => obj[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(',')}}`;
}
