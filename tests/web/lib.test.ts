// Unit tests for the frontend's pure helpers: reconciliation with canonical attempts, route
// safety, configuration parsing, Web Push key conversion, media paths and date formatting.
import { describe, expect, it } from 'vitest';
import type { Assignment, AttemptAction, CanonicalAttempt, Result } from '@domain/types.ts';
import { isPrefix, overlayActivity, reconcileWithRemote, sameActions, summarize } from '@/lib/progress.ts';
import type { LocalAttempt, OutboxEntry } from '@/lib/db.ts';
import { isGameId, safeReturnPath } from '@/router-utils.ts';
import { readConfig } from '@/lib/env.ts';
import { urlBase64ToUint8Array } from '@/lib/notifications.ts';
import { isValidMediaPath } from '@/lib/media.ts';
import { formatLongDate, formatMonthYear, formatShortDate } from '@/lib/format.ts';

const OWNER = '00000000-0000-4000-8000-0000000000a1';
const assignment = {
  date: '2026-12-22',
  gameId: 'fact_or_fiction',
  questionId: 'fof-0001',
  question: { difficulty: 'easy', topic: 'planetary', answerLabel: 'Seasons', fact: 'A fact.' },
} as unknown as Assignment;

const act = (n: number): AttemptAction => ({ type: 'select', value: n, at: `2026-12-22T10:00:0${n}Z` }) as unknown as AttemptAction;
const won = (at: string): Result => ({ outcome: 'won', completedAt: at, completionDate: '2026-12-22', streakEligible: true }) as Result;

function remote(actions: AttemptAction[], result: Result | null, revision: number): CanonicalAttempt {
  return { date: assignment.date, gameId: assignment.gameId, questionId: assignment.questionId, actions, result, revision, updatedAt: '2026-12-22T10:00:00Z' } as CanonicalAttempt;
}
function local(actions: AttemptAction[], result: Result | null, pending: boolean, baseRevision = 0): LocalAttempt {
  return {
    ownerId: OWNER, date: assignment.date, gameId: assignment.gameId, questionId: assignment.questionId,
    actions, result, baseRevision, pending, remote: null, summary: summarize(assignment, actions, result), syncError: null, updatedAt: '2026-12-22T10:00:00Z',
  } as LocalAttempt;
}
const outbox = (baseRevision: number): OutboxEntry => ({ ownerId: OWNER, date: assignment.date, gameId: assignment.gameId, snapshot: { baseRevision }, queuedAt: 1, retries: 0, failed: false }) as unknown as OutboxEntry;

describe('progress', () => {
  it('compares action prefixes structurally', () => {
    expect(isPrefix([act(1)], [act(1), act(2)])).toBe(true);
    expect(isPrefix([act(2)], [act(1), act(2)])).toBe(false);
    expect(sameActions([act(1)], [act(1)])).toBe(true);
    expect(sameActions([act(1)], [act(1), act(2)])).toBe(false);
  });

  it('summarizes only played attempts and hides the answer until finished', () => {
    expect(summarize(assignment, [], null)).toBeNull();
    expect(summarize(assignment, [act(1)], null)).toMatchObject({ status: 'in_progress', answerLabel: null });
    expect(summarize(assignment, [act(1)], won('2026-12-22T10:00:01Z'))).toMatchObject({ status: 'won', answerLabel: 'Seasons', streakEligible: true });
  });

  it('adopts the canonical attempt when nothing is pending', () => {
    const r = reconcileWithRemote(OWNER, assignment, undefined, remote([act(1)], won('2026-12-22T10:00:01Z'), 1), undefined);
    expect(r.attempt).toMatchObject({ pending: false, baseRevision: 1, result: { outcome: 'won' } });
  });

  it('adopts a finished canonical attempt over a pending local draft and drops the outbox', () => {
    const r = reconcileWithRemote(OWNER, assignment, local([act(1)], null, true), remote([act(2)], won('2026-12-22T10:00:02Z'), 3), outbox(0));
    expect(r.outbox).toBe('drop');
    expect(r.attempt).toMatchObject({ pending: false, baseRevision: 3 });
  });

  it('rebases a pending snapshot when the canonical draft is a prefix of local actions', () => {
    const r = reconcileWithRemote(OWNER, assignment, local([act(1), act(2)], null, true), remote([act(1)], null, 2), outbox(0));
    expect(r.attempt).toMatchObject({ pending: true, baseRevision: 2 });
    expect(r.outbox).toMatchObject({ snapshot: { baseRevision: 2 } });
  });

  it('keeps a pending local result whose history diverges, for the server to settle', () => {
    const r = reconcileWithRemote(OWNER, assignment, local([act(3)], won('2026-12-22T10:00:03Z'), true), remote([act(4)], null, 1), outbox(0));
    expect(r.outbox).toBe('keep');
    expect(r.attempt).toMatchObject({ pending: true, actions: [act(3)] });
  });

  it('overlays pending local progress on canonical activity without double counting', () => {
    const canonical = [summarize(assignment, [act(1)], null)!];
    const overlay = overlayActivity(canonical, [local([act(1), act(2)], won('2026-12-22T10:00:02Z'), true)]);
    expect(overlay).toHaveLength(1);
    expect(overlay[0]).toMatchObject({ status: 'won' });
    expect(overlayActivity(canonical, [local([act(1)], null, false)])).toHaveLength(1);
  });
});

describe('routes', () => {
  it('accepts only known in-app return paths', () => {
    expect(safeReturnPath('/calendar?date=2026-12-01')).toBe('/calendar?date=2026-12-01');
    expect(safeReturnPath('/play/2026-12-22/starspell')).toBe('/play/2026-12-22/starspell');
    for (const bad of ['//evil.example', 'https://evil.example/today', '/play/2026-13-40/starspell', '/play/2026-12-22/chess', '/today/../x', 42, null]) {
      expect(safeReturnPath(bad)).toBe('/today');
    }
  });
  it('validates game ids', () => {
    expect(isGameId('space_trivia')).toBe(true);
    expect(isGameId('event_horizon')).toBe(false);
  });
});

describe('config', () => {
  const env = (o: Partial<ImportMetaEnv>) => o as ImportMetaEnv;
  it('rejects missing, placeholder and malformed values', () => {
    expect(readConfig(env({}))).toBeNull();
    expect(readConfig(env({ VITE_SUPABASE_URL: '<your-project-url>', VITE_SUPABASE_PUBLISHABLE_KEY: 'k' }))).toBeNull();
    expect(readConfig(env({ VITE_SUPABASE_URL: 'https://x.supabase.co/rest/v1', VITE_SUPABASE_PUBLISHABLE_KEY: 'k' }))).toBeNull();
  });
  it('normalizes the URL and treats an absent or invalid VAPID key as "reminders not configured"', () => {
    expect(readConfig(env({ VITE_SUPABASE_URL: 'https://x.supabase.co/', VITE_SUPABASE_PUBLISHABLE_KEY: 'k' }))).toEqual({ supabaseUrl: 'https://x.supabase.co', supabaseKey: 'k', vapidPublicKey: null });
    expect(readConfig(env({ VITE_SUPABASE_URL: 'https://x.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'k', VITE_VAPID_PUBLIC_KEY: 'short' }))?.vapidPublicKey).toBeNull();
  });
});

describe('web push key', () => {
  it('decodes base64url to the raw P-256 public key bytes', () => {
    const key = 'BNbxGYNMhEIi9zrneh7mqV4oUanjLUK3m-mYZBc62frMKrEoMk88r3Lk596T0ck9xlT-Ps9mJRYyZ3dxFq3k0Ow';
    const bytes = urlBase64ToUint8Array(key);
    expect(bytes).toHaveLength(65);
    expect(bytes[0]).toBe(0x04);
  });
});

describe('media paths', () => {
  it('accepts only content-addressed astro images', () => {
    expect(isValidMediaPath('/astro/nts-0001-33a887a5.webp')).toBe(true);
    expect(isValidMediaPath('/astro/nts-0001-33a887a5.png')).toBe(false);
    expect(isValidMediaPath('https://evil.example/astro/nts-0001-33a887a5.webp')).toBe(false);
    expect(isValidMediaPath('/astro/../index.html')).toBe(false);
  });
});

describe('dates', () => {
  it('formats IST date keys without shifting the day', () => {
    expect(formatLongDate('2026-12-31')).toMatch(/31 December/);
    expect(formatShortDate('2027-01-01')).toMatch(/^1 Jan/);
    expect(formatMonthYear('2026-12-01')).toBe('December 2026');
  });
});
