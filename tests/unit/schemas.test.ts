import { describe, expect, it } from 'vitest';
import {
  canonicalJson,
  contentRecordSchema,
  cosmicMysterySchema,
  factOrFictionSchema,
  manifestSchema,
  spaceTriviaSchema,
  starspellSchema,
} from '../../supabase/functions/_shared/domain/schemas.ts';
import { fof, mystery, starspell, trivia } from '../fixtures/records.ts';

const errors = (r: { success: boolean; error?: { issues: { message: string }[] } }) =>
  r.success ? [] : r.error!.issues.map((i) => i.message);

describe('cosmic mystery schema', () => {
  it('accepts a valid fixture', () => {
    expect(errors(cosmicMysterySchema.safeParse(mystery(1)))).toEqual([]);
  });
  it('rejects unknown keys', () => {
    expect(cosmicMysterySchema.safeParse({ ...mystery(1), extra: 1 }).success).toBe(false);
    expect(contentRecordSchema.safeParse({ ...mystery(1), extra: 1 }).success).toBe(false);
  });
  it('rejects three-word answers, including hyphen-hidden ones', () => {
    const three = mystery(1, { canonicalAnswer: 'Red giant star', answerLabel: 'Red giant star', acceptedAnswers: ['Red giant star'] });
    expect(errors(cosmicMysterySchema.safeParse(three)).join()).toMatch(/1–2 words/);
    const hyph = mystery(1, { canonicalAnswer: 'Red-giant-star', answerLabel: 'Red-giant-star', acceptedAnswers: ['Red-giant-star'] });
    expect(errors(cosmicMysterySchema.safeParse(hyph)).join()).toMatch(/1–2 words/);
  });
  it('requires answerLabel === canonicalAnswer and canonical in accepted', () => {
    expect(errors(cosmicMysterySchema.safeParse(mystery(1, { answerLabel: 'Other' }))).join()).toMatch(/answerLabel/);
    expect(errors(cosmicMysterySchema.safeParse(mystery(1, { acceptedAnswers: ['something'] }))).join()).toMatch(/include canonical/);
  });
  it('rejects whitespace/punctuation duplicate aliases', () => {
    const r = mystery(1, { acceptedAnswers: ['Fixturewordba', ' fixturewordba. '] });
    expect(errors(cosmicMysterySchema.safeParse(r)).join()).toMatch(/duplicate accepted/);
  });
  it('rejects conflicting accepted/rejected aliases', () => {
    const r = mystery(1, { rejectedAnswers: ['FIXTUREWORDBA', 'neighbor'] });
    expect(errors(cosmicMysterySchema.safeParse(r)).join()).toMatch(/both accepted and rejected/);
  });
  it('requires typo aliases to be accepted, eligible and far from rejected answers', () => {
    expect(errors(cosmicMysterySchema.safeParse(mystery(1, { typoTolerantAliases: ['nothere'] }))).join()).toMatch(/not an accepted/);
    const near = mystery(1, {
      canonicalAnswer: 'Pulsar',
      answerLabel: 'Pulsar',
      acceptedAnswers: ['Pulsar'],
      typoTolerantAliases: ['Pulsar'],
      rejectedAnswers: ['Quasar', 'Magnetar'],
    });
    expect(errors(cosmicMysterySchema.safeParse(near)).join()).toMatch(/within two edits/);
  });
  it('requires at least two rejected near-neighbours', () => {
    expect(errors(cosmicMysterySchema.safeParse(mystery(1, { rejectedAnswers: ['one'] }))).join()).toMatch(/at least 2/);
  });
  it('detects answer leaks in clues', () => {
    const r = mystery(1, { clues: ['This is Fixturewordba itself.', 'Second clue text here.', 'Third clue text here.'] });
    expect(errors(cosmicMysterySchema.safeParse(r)).join()).toMatch(/leaks/);
  });
  it('requires two sources for hard records', () => {
    const r = mystery(1, { difficulty: 'hard', review: mystery(1).review });
    expect(errors(cosmicMysterySchema.safeParse(r)).join()).toMatch(/two evidence/);
  });
  it('rejects markup, non-NFC text and generic home-page URLs', () => {
    expect(cosmicMysterySchema.safeParse(mystery(1, { fact: 'A fact with <b>markup</b> in it.' })).success).toBe(false);
    expect(cosmicMysterySchema.safeParse(mystery(1, { fact: 'Cafe\u0301 is not NFC text here.' })).success).toBe(false);
    const r = mystery(1);
    r.review.sources[0]!.url = 'https://science.nasa.gov/';
    expect(errors(cosmicMysterySchema.safeParse(r)).join()).toMatch(/specific page/);
  });
  it('rejects bad ids', () => {
    expect(cosmicMysterySchema.safeParse(mystery(1, { id: 'cm-1' })).success).toBe(false);
  });
});

describe('choice schemas', () => {
  it('accepts valid trivia and requires complete, unique choices', () => {
    expect(errors(spaceTriviaSchema.safeParse(trivia(1)))).toEqual([]);
    const dup = trivia(1);
    dup.options[1] = { id: 'b', text: ' option ALPHA ' };
    expect(spaceTriviaSchema.safeParse(dup).success).toBe(false);
    const { d: _d, ...partial } = trivia(1).distractorRationales;
    expect(spaceTriviaSchema.safeParse({ ...trivia(1), distractorRationales: partial }).success).toBe(false);
    expect(errors(spaceTriviaSchema.safeParse(trivia(1, 'a', { answerLabel: 'Wrong' }))).join()).toMatch(/correct option/);
  });
});

describe('fact or fiction schema', () => {
  it('requires correctedStatement only for false statements', () => {
    expect(errors(factOrFictionSchema.safeParse(fof(1, true)))).toEqual([]);
    expect(errors(factOrFictionSchema.safeParse(fof(1, false)))).toEqual([]);
    expect(factOrFictionSchema.safeParse({ ...fof(1, false), correctedStatement: null }).success).toBe(false);
    expect(factOrFictionSchema.safeParse({ ...fof(1, true), correctedStatement: 'Corrected statement.' }).success).toBe(false);
  });
});

describe('starspell schema', () => {
  it('requires 4–9 lower-case letters and matching label', () => {
    expect(errors(starspellSchema.safeParse(starspell(1, 'orbit')))).toEqual([]);
    expect(starspellSchema.safeParse(starspell(1, 'sun')).success).toBe(false);
    expect(starspellSchema.safeParse(starspell(1, 'Orbit')).success).toBe(false);
    expect(starspellSchema.safeParse({ ...starspell(1, 'orbit'), answerLabel: 'Comet' }).success).toBe(false);
  });
});

describe('manifest and canonical JSON', () => {
  it('validates the manifest shape', () => {
    const q = { easy: 60, medium: 90, hard: 50 };
    const m = {
      id: 'initial-v1',
      version: 1,
      schemaVersion: 1,
      status: 'draft',
      games: { cosmic_mystery: q, name_that_space: q, fact_or_fiction: q, space_trivia: q, starspell: q },
      dictionaryVersion: 'guesses-v1',
    };
    expect(manifestSchema.safeParse(m).success).toBe(true);
    expect(manifestSchema.safeParse({ ...m, extra: true }).success).toBe(false);
  });
  it('serializes with recursively sorted keys', () => {
    expect(canonicalJson({ b: 1, a: { d: [2, { z: 1, y: 2 }], c: null } })).toBe('{"a":{"c":null,"d":[2,{"y":2,"z":1}]},"b":1}');
  });
});
