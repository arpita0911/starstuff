import { describe, expect, it } from 'vitest';
import {
  apiRequestSchema,
  attemptSnapshotSchema,
  mediaAttribution,
  playQuestionSchema,
  toPlayQuestion,
} from '../../supabase/functions/_shared/domain/contracts.ts';
import { fof, mystery, nts, starspell, trivia } from '../fixtures/records.ts';

describe('toPlayQuestion projection', () => {
  it.each([
    ['cosmic_mystery', mystery(1)],
    ['name_that_space', nts(1)],
    ['fact_or_fiction', fof(1, true)],
    ['space_trivia', trivia(1)],
    ['starspell', starspell(1, 'comet')],
  ])('%s drops review, evidence and rationales and matches the strict public schema', (_g, record) => {
    const play = toPlayQuestion(record);
    expect(() => playQuestionSchema.parse(play)).not.toThrow();
    const text = JSON.stringify(play);
    expect(text).not.toMatch(/"review"|"sources"|distractorRationales|supportedClaims|"version"/);
  });
});

describe('media attribution', () => {
  const base = { credit: 'NASA, ESA, CSA, STScI', modifications: 'Resized', sourcePage: 'https://example.org/m16' };
  it('marks CC BY 4.0 media as display-required with a source link', () => {
    const a = mediaAttribution({ ...base, license: 'CC BY 4.0 (ESA partner credit) with NASA media usage guidelines', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' });
    expect(a).toMatchObject({ licenseKind: 'cc-by-4.0', displayRequired: true, sourceUrl: 'https://example.org/m16', credit: base.credit });
  });
  it('keeps the credit but no source link for NASA-only media', () => {
    const a = mediaAttribution({ ...base, credit: 'NASA', license: 'NASA media usage guidelines (generally not subject to U.S. copyright)', licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/' });
    expect(a).toMatchObject({ licenseKind: 'nasa-media-guidelines', displayRequired: false, sourceUrl: null, credit: 'NASA' });
  });
});

describe('API request schemas', () => {
  const snapshot = {
    date: '2026-12-21',
    gameId: 'fact_or_fiction',
    questionId: 'fof-0001',
    baseRevision: 0,
    mutationId: '6F1C2D3E-4A5B-4C6D-8E9F-0A1B2C3D4E5F',
    actions: [{ type: 'answer_boolean', value: true, at: '2026-12-21T05:00:00.000Z' }],
  };
  it('accepts every documented action', () => {
    for (const body of [
      { action: 'bootstrap', payload: {} },
      { action: 'get_date', payload: { date: '2026-12-21' } },
      { action: 'sync', payload: { snapshots: [snapshot] } },
      { action: 'activity', payload: {} },
      { action: 'push_status', payload: { deviceId: snapshot.mutationId } },
    ]) {
      expect(apiRequestSchema.safeParse(body).success).toBe(true);
    }
  });
  it('accepts a reveal_answer action but never with extra fields', () => {
    const reveal = { ...snapshot, actions: [{ type: 'reveal_answer', at: '2026-12-21T05:00:00.000Z' }] };
    expect(attemptSnapshotSchema.safeParse(reveal).success).toBe(true);
    expect(attemptSnapshotSchema.safeParse({ ...snapshot, actions: [{ type: 'reveal_answer', at: '2026-12-21T05:00:00.000Z', value: 'x' }] }).success).toBe(false);
  });
  it('lower-cases UUIDs', () => {
    expect(attemptSnapshotSchema.parse(snapshot).mutationId).toBe('6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f');
  });
  it('rejects unknown actions, extra fields, client outcomes and owner ids', () => {
    expect(apiRequestSchema.safeParse({ action: 'score', payload: {} }).success).toBe(false);
    expect(apiRequestSchema.safeParse({ action: 'bootstrap', payload: { ownerId: 'x' } }).success).toBe(false);
    expect(attemptSnapshotSchema.safeParse({ ...snapshot, result: { outcome: 'won' } }).success).toBe(false);
    expect(attemptSnapshotSchema.safeParse({ ...snapshot, actions: [] }).success).toBe(false);
    expect(apiRequestSchema.safeParse({ action: 'get_date', payload: { date: '2026-02-30' } }).success).toBe(false);
    expect(apiRequestSchema.safeParse({ action: 'sync', payload: { snapshots: Array(51).fill(snapshot) } }).success).toBe(false);
  });
});
