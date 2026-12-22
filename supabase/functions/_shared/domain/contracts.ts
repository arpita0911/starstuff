// API contracts: strict Zod schemas for every request/response shape, and the explicit
// PlayQuestion projection. Spec: STARSTUFF_MASTER_SPECIFICATION.md §7, §10, §11.
// Shared by the Edge Function (validation) and the Phase 2 client (response checking).

import { z } from 'zod';
import { LIMITS } from './constants.ts';
import { isDateKey, isIsoInstant } from './dates.ts';
import { choiceSchema, difficultySchema, gameIdSchema, optionIdSchema, plainText, topicSchema } from './schemas.ts';
import type { Choice, ContentRecord, MediaAttribution, PlayQuestion } from './types.ts';

export const dateKey = z.string().refine(isDateKey, 'must be a real YYYY-MM-DD date');
export const isoInstant = z.string().refine(isIsoInstant, 'must be a UTC ISO instant with milliseconds');
export const uuid = z
  .string()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, 'must be a UUID')
  .transform((s) => s.toLowerCase());
export const questionId = z.string().regex(/^(cm|nts|fof|et|ss)-\d{4,}$/, 'must be a question ID');

// ---------------------------------------------------------------- actions
export const attemptActionSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('reveal_clue'), at: isoInstant }),
  z.strictObject({ type: z.literal('guess'), value: z.string().max(LIMITS.maxGuessLength), at: isoInstant }),
  z.strictObject({ type: z.literal('answer_option'), optionId: optionIdSchema, at: isoInstant }),
  z.strictObject({ type: z.literal('answer_boolean'), value: z.boolean(), at: isoInstant }),
  z.strictObject({ type: z.literal('submit_word'), value: z.string().min(1).max(20), at: isoInstant }),
  z.strictObject({ type: z.literal('reveal_answer'), at: isoInstant }),
]);

export const OUTCOMES = ['won', 'lost', 'revealed'] as const;

export const resultSchema = z.strictObject({
  outcome: z.enum(OUTCOMES),
  completedAt: isoInstant,
  completionDate: dateKey,
  streakEligible: z.boolean(),
  answerLabel: z.string().min(1).max(120),
});

export const attemptSnapshotSchema = z.strictObject({
  date: dateKey,
  gameId: gameIdSchema,
  questionId,
  baseRevision: z.number().int().min(0),
  mutationId: uuid,
  actions: z.array(attemptActionSchema).min(1).max(LIMITS.maxActions),
});

export const canonicalAttemptSchema = z.strictObject({
  date: dateKey,
  gameId: gameIdSchema,
  questionId,
  revision: z.number().int().positive(),
  lastMutationId: uuid,
  actions: z.array(attemptActionSchema).min(1).max(LIMITS.maxActions),
  result: resultSchema.nullable(),
  updatedAt: isoInstant,
});

// ---------------------------------------------------------------- play questions
const playCommon = {
  id: questionId,
  difficulty: difficultySchema,
  topic: topicSchema,
  answerLabel: plainText(1, 120),
  explanation: plainText(1, 500),
  fact: plainText(1, 280),
};

export const mediaAttributionSchema = z.strictObject({
  credit: plainText(1, 300),
  license: plainText(1, 120),
  licenseUrl: z.string().url(),
  licenseKind: z.enum(['cc-by-4.0', 'nasa-media-guidelines']),
  displayRequired: z.boolean(),
  modifications: plainText(1, 300),
  sourceUrl: z.string().url().nullable(),
});

export const playImageSchema = z.strictObject({
  path: z.string().regex(/^\/astro\/nts-\d{4,}-[0-9a-f]{8}\.webp$/),
  alt: plainText(1, 300),
  revealedAlt: plainText(1, 300),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  bytes: z.number().int().positive(),
  attribution: mediaAttributionSchema,
});

const options = z.tuple([choiceSchema, choiceSchema, choiceSchema, choiceSchema]);

export const playQuestionSchema = z.discriminatedUnion('gameId', [
  z.strictObject({
    ...playCommon,
    gameId: z.literal('cosmic_mystery'),
    clues: z.tuple([plainText(1, 220), plainText(1, 220), plainText(1, 220)]),
    canonicalAnswer: plainText(1, 120),
    acceptedAnswers: z.array(plainText(1, 120)).min(1),
    typoTolerantAliases: z.array(plainText(1, 120)),
    rejectedAnswers: z.array(plainText(1, 120)),
  }),
  z.strictObject({
    ...playCommon,
    gameId: z.literal('name_that_space'),
    prompt: plainText(1, 320),
    options,
    correctOptionId: optionIdSchema,
    image: playImageSchema,
  }),
  z.strictObject({
    ...playCommon,
    gameId: z.literal('fact_or_fiction'),
    statement: plainText(1, 320),
    isTrue: z.boolean(),
    correctedStatement: plainText(1, 320).nullable(),
  }),
  z.strictObject({
    ...playCommon,
    gameId: z.literal('space_trivia'),
    prompt: plainText(1, 320),
    options,
    correctOptionId: optionIdSchema,
    calculation: z.boolean(),
  }),
  z.strictObject({
    ...playCommon,
    gameId: z.literal('starspell'),
    word: z.string().regex(/^[a-z]{4,9}$/),
    dictionaryVersion: z.literal('guesses-v1'),
  }),
]);

/** Licence handling for Name That Space media (see MediaAttribution). */
export function mediaAttribution(image: {
  credit: string;
  license: string;
  licenseUrl: string;
  sourcePage: string;
  modifications: string;
}): MediaAttribution {
  const ccBy = /\bCC BY 4\.0\b/.test(image.license) || image.licenseUrl.includes('creativecommons.org/licenses/by/4.0');
  return {
    credit: image.credit,
    license: image.license,
    licenseUrl: image.licenseUrl,
    licenseKind: ccBy ? 'cc-by-4.0' : 'nasa-media-guidelines',
    displayRequired: ccBy,
    modifications: image.modifications,
    // CC BY 4.0 asks for a link to the licensed material where reasonably practicable.
    sourceUrl: ccBy ? image.sourcePage : null,
  };
}

type Options = [Choice, Choice, Choice, Choice];
const copyOptions = (o: Options): Options => [{ ...o[0] }, { ...o[1] }, { ...o[2] }, { ...o[3] }];

/**
 * Explicit projection of a reviewed content record to the client shape. Evidence, review notes,
 * distractor rationales and other internal fields are dropped by construction (allow-list).
 */
export function toPlayQuestion(r: ContentRecord): PlayQuestion {
  const common = {
    id: r.id,
    difficulty: r.difficulty,
    topic: r.topic,
    answerLabel: r.answerLabel,
    explanation: r.explanation,
    fact: r.fact,
  };
  switch (r.gameId) {
    case 'cosmic_mystery':
      return {
        ...common,
        gameId: r.gameId,
        clues: [...r.clues],
        canonicalAnswer: r.canonicalAnswer,
        acceptedAnswers: [...r.acceptedAnswers],
        typoTolerantAliases: [...r.typoTolerantAliases],
        rejectedAnswers: [...r.rejectedAnswers],
      };
    case 'name_that_space':
      return {
        ...common,
        gameId: r.gameId,
        prompt: r.prompt,
        options: copyOptions(r.options),
        correctOptionId: r.correctOptionId,
        image: {
          path: r.image.path,
          alt: r.image.alt,
          revealedAlt: r.image.revealedAlt,
          width: r.image.width,
          height: r.image.height,
          sha256: r.image.sha256,
          bytes: r.image.bytes,
          attribution: mediaAttribution(r.image),
        },
      };
    case 'fact_or_fiction':
      return { ...common, gameId: r.gameId, statement: r.statement, isTrue: r.isTrue, correctedStatement: r.correctedStatement };
    case 'space_trivia':
      return {
        ...common,
        gameId: r.gameId,
        prompt: r.prompt,
        options: copyOptions(r.options),
        correctOptionId: r.correctOptionId,
        calculation: r.calculation,
      };
    case 'starspell':
      return { ...common, gameId: r.gameId, word: r.word, dictionaryVersion: r.dictionaryVersion };
  }
}

// ---------------------------------------------------------------- API envelopes
export const assignmentSchema = z.strictObject({
  date: dateKey,
  gameId: gameIdSchema,
  questionId,
  optionOrder: z.array(optionIdSchema).length(4).nullable(),
  question: playQuestionSchema,
  attempt: canonicalAttemptSchema.nullable(),
});

export const activitySummarySchema = z.strictObject({
  date: dateKey,
  gameId: gameIdSchema,
  questionId,
  difficulty: difficultySchema,
  status: z.enum(['in_progress', ...OUTCOMES]),
  completionDate: dateKey.nullable(),
  streakEligible: z.boolean(),
  completedAt: isoInstant.nullable(),
  answerLabel: z.string().nullable(),
  fact: z.string().nullable(),
  topic: z.string(),
});

export const pushSubscriptionSchema = z.strictObject({
  endpoint: z.string().min(10).max(1000),
  keys: z.strictObject({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

export const apiRequestSchema = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('bootstrap'), payload: z.strictObject({}) }),
  z.strictObject({ action: z.literal('get_date'), payload: z.strictObject({ date: dateKey }) }),
  z.strictObject({
    action: z.literal('sync'),
    payload: z.strictObject({ snapshots: z.array(attemptSnapshotSchema).min(1).max(LIMITS.syncMaxItems) }),
  }),
  z.strictObject({ action: z.literal('activity'), payload: z.strictObject({}) }),
  z.strictObject({
    action: z.literal('register_push'),
    payload: z.strictObject({ deviceId: uuid, subscription: pushSubscriptionSchema }),
  }),
  z.strictObject({ action: z.literal('unregister_push'), payload: z.strictObject({ deviceId: uuid }) }),
  z.strictObject({ action: z.literal('push_status'), payload: z.strictObject({ deviceId: uuid }) }),
]);
export type ApiRequest = z.infer<typeof apiRequestSchema>;
export type ApiAction = ApiRequest['action'];

export const syncItemStatusSchema = z.enum(['applied', 'unchanged', 'remote_current', 'rejected']);

export const bootstrapDataSchema = z.strictObject({
  ownerId: uuid,
  launchDate: dateKey,
  today: dateKey,
  serverNow: isoInstant,
  windowStart: dateKey,
  windowEnd: dateKey,
  assignments: z.array(assignmentSchema),
  activity: z.array(activitySummarySchema),
});

export const getDateDataSchema = z.strictObject({
  date: dateKey,
  today: dateKey,
  serverNow: isoInstant,
  assignments: z.array(assignmentSchema),
});

export const syncDataSchema = z.strictObject({
  serverNow: isoInstant,
  today: dateKey,
  results: z.array(
    z.strictObject({
      date: dateKey,
      gameId: gameIdSchema,
      mutationId: uuid,
      status: syncItemStatusSchema,
      attempt: canonicalAttemptSchema.nullable(),
      error: z.strictObject({ code: z.string(), message: z.string() }).optional(),
    }),
  ),
  activity: z.array(activitySummarySchema),
});

export const activityDataSchema = z.strictObject({
  today: dateKey,
  serverNow: isoInstant,
  activity: z.array(activitySummarySchema),
});

export const pushDataSchema = z.strictObject({ enabled: z.boolean() });

export const API_ERROR_CODES = [
  'INVALID_REQUEST',
  'INVALID_ACTION',
  'DATE_NOT_AVAILABLE',
  'UNAUTHENTICATED',
  'NOT_OWNER',
  'CONTENT_NOT_READY',
  'INTERNAL',
  'TEMPORARILY_UNAVAILABLE',
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export const apiErrorSchema = z.strictObject({
  ok: z.literal(false),
  error: z.strictObject({ code: z.enum(API_ERROR_CODES), message: z.string(), retryable: z.boolean() }),
});

/** Success envelope schema for a given data schema. */
export const apiSuccessSchema = <T extends z.ZodType>(data: T) => z.strictObject({ ok: z.literal(true), data });

export type BootstrapData = z.infer<typeof bootstrapDataSchema>;
export type GetDateData = z.infer<typeof getDateDataSchema>;
export type SyncData = z.infer<typeof syncDataSchema>;
export type ActivityData = z.infer<typeof activityDataSchema>;
export type SyncItemStatus = z.infer<typeof syncItemStatusSchema>;
