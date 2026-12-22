// End-to-end API behaviour on local PostgreSQL 17 with the real initial-v1 bank, through the
// production game-api handlers (pg-backed RPC port, fake Auth port).
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  activityDataSchema,
  bootstrapDataSchema,
  type BootstrapData,
  type SyncData,
} from '../../supabase/functions/_shared/domain/contracts.ts';
import { dateAdd, dateInIst } from '../../supabase/functions/_shared/domain/dates.ts';
import { computeStreaks } from '../../supabase/functions/_shared/domain/statistics.ts';
import type { ContentRecord } from '../../supabase/functions/_shared/domain/types.ts';
import { buildPackPayload } from '../../scripts/import-pack.ts';
import { setupEnv, STRANGER_TOKEN, type Env } from './harness.ts';

const LAUNCH_OFFSET = 10;
let env: Env;
let boot: BootstrapData;
let today: string;
let launch: string;

const nowIso = () => new Date().toISOString();

beforeAll(async () => {
  env = await setupEnv('starstuff_it_api', { importInitial: true, launchOffsetDays: LAUNCH_OFFSET });
  const res = await env.call<BootstrapData>('bootstrap');
  expect(res.status).toBe(200);
  boot = bootstrapDataSchema.parse(res.body.data);
  today = boot.today;
  launch = boot.launchDate;
});
afterAll(async () => env?.close());

async function assignment(date: string, gameId: string) {
  const res = await env.call<{ assignments: BootstrapData['assignments'] }>('get_date', { date });
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  const a = res.body.data.assignments.find((x) => x.gameId === gameId);
  if (!a) throw new Error('missing assignment');
  return a;
}

function winningAction(q: BootstrapData['assignments'][number]['question'], at: string) {
  switch (q.gameId) {
    case 'cosmic_mystery':
      return { type: 'guess', value: q.canonicalAnswer, at };
    case 'name_that_space':
    case 'space_trivia':
      return { type: 'answer_option', optionId: q.correctOptionId, at };
    case 'fact_or_fiction':
      return { type: 'answer_boolean', value: q.isTrue, at };
    case 'starspell':
      return { type: 'submit_word', value: q.word, at };
  }
}

const sync = (snapshots: unknown[]) => env.call<SyncData>('sync', { snapshots });

describe('bootstrap and schedule', () => {
  it('returns today + 13 days of assignments for five games with server time and launch', () => {
    expect(boot.assignments).toHaveLength(70);
    expect(boot.windowStart).toBe(today);
    expect(boot.windowEnd).toBe(dateAdd(today, 13));
    expect(launch).toBe(dateAdd(today, -LAUNCH_OFFSET));
    expect(dateInIst(boot.serverNow)).toBe(today);
  });
  it('uses independent pools: Mystery has 100 unique days, smaller games reshuffle after 20', async () => {
    const rows = await env.sql<{ game: string; n: number; d: number; maxc: number }>(
      `select game::text, count(*)::int as n, count(distinct question_id)::int as d, max(cycle_number) as maxc
       from public.challenge_schedule group by game order by game`,
    );
    const m = Object.fromEntries(rows.map((r) => [r.game, r]));
    expect(m.cosmic_mystery).toMatchObject({ n: 100, d: 100, maxc: 1 });
    for (const g of ['name_that_space', 'fact_or_fiction', 'space_trivia', 'starspell']) {
      // launch .. today+13 = 24 days: a full 20-question cycle, then 4 reshuffle days.
      expect(m[g]).toMatchObject({ n: LAUNCH_OFFSET + 14, d: 20, maxc: 2 });
    }
  });
  it('is idempotent and safe under concurrent bootstraps from several devices', async () => {
    const before = await env.sql<{ n: number }>('select count(*)::int as n from public.challenge_schedule');
    const results = await Promise.all(Array.from({ length: 6 }, () => env.call<BootstrapData>('bootstrap')));
    for (const r of results) expect(r.status).toBe(200);
    expect(results.map((r) => JSON.stringify(r.body.data.assignments.map((a) => a.questionId)))).toEqual(
      Array(6).fill(JSON.stringify(boot.assignments.map((a) => a.questionId))),
    );
    expect(await env.sql('select count(*)::int as n from public.challenge_schedule')).toEqual(before);
  });
  it('serves the archive from launch through today only', async () => {
    expect((await env.call('get_date', { date: launch })).status).toBe(200);
    const early = await env.call('get_date', { date: dateAdd(launch, -1) });
    expect(early.status).toBe(400);
    expect(early.body.error.code).toBe('DATE_NOT_AVAILABLE');
    expect((await env.call('get_date', { date: dateAdd(today, 1) })).body.error.code).toBe('DATE_NOT_AVAILABLE');
  });
  it('sends media attribution with Name That Space assignments', () => {
    for (const a of boot.assignments.filter((x) => x.gameId === 'name_that_space')) {
      if (a.question.gameId !== 'name_that_space') throw new Error('unexpected');
      expect(a.question.image.attribution.credit.length).toBeGreaterThan(0);
      expect(a.optionOrder?.slice().sort()).toEqual(['a', 'b', 'c', 'd']);
    }
  });
});

describe('sync', () => {
  it('replays and records a same-day win as streak-eligible', async () => {
    const a = boot.assignments.find((x) => x.date === today && x.gameId === 'fact_or_fiction')!;
    const res = await sync([{ date: today, gameId: a.gameId, questionId: a.questionId, baseRevision: 0, mutationId: randomUUID(), actions: [winningAction(a.question, nowIso())] }]);
    expect(res.status).toBe(200);
    const item = res.body.data.results[0]!;
    expect(item.status).toBe('applied');
    expect(item.attempt?.result).toMatchObject({ outcome: 'won', completionDate: today, streakEligible: true });
    const act = res.body.data.activity.find((x) => x.date === today && x.gameId === 'fact_or_fiction');
    expect(act).toMatchObject({ status: 'won', streakEligible: true });
    expect(act?.answerLabel).toBeTruthy();
  });

  it('records wrong answers as losses (the client never supplies the outcome)', async () => {
    const a = boot.assignments.find((x) => x.date === today && x.gameId === 'space_trivia')!;
    if (a.question.gameId !== 'space_trivia') throw new Error('unexpected');
    const wrong = (['a', 'b', 'c', 'd'] as const).find((o) => o !== (a.question as { correctOptionId: string }).correctOptionId)!;
    const res = await sync([{ date: today, gameId: a.gameId, questionId: a.questionId, baseRevision: 0, mutationId: randomUUID(), actions: [{ type: 'answer_option', optionId: wrong, at: nowIso() }] }]);
    expect(res.body.data.results[0]!.attempt?.result?.outcome).toBe('lost');
  });

  it('replays a revealed answer: completed on the day, never correct, no streak, idempotent', async () => {
    const a = boot.assignments.find((x) => x.date === today && x.gameId === 'cosmic_mystery')!;
    const actions = [{ type: 'guess', value: 'definitely not it', at: nowIso() }, { type: 'reveal_answer', at: nowIso() }];
    const snapshot = { date: today, gameId: a.gameId, questionId: a.questionId, baseRevision: 0, mutationId: randomUUID(), actions };
    const res = await sync([snapshot]);
    const item = res.body.data.results[0]!;
    expect(item.status).toBe('applied');
    expect(item.attempt?.result).toMatchObject({ outcome: 'revealed', completionDate: today, streakEligible: true });
    const act = res.body.data.activity.find((x) => x.date === today && x.gameId === 'cosmic_mystery');
    expect(act).toMatchObject({ status: 'revealed', streakEligible: true });
    expect(act?.fact).toBeTruthy();
    // Completed, but a revealed answer is not a correct one: it never extends a streak.
    expect(computeStreaks(res.body.data.activity, today, launch).cosmic_mystery.current).toBe(0);
    // Duplicate submissions (same mutation, or the same actions from another device) change nothing.
    expect((await sync([snapshot])).body.data.results[0]!.status).toBe('unchanged');
    expect((await sync([{ ...snapshot, mutationId: randomUUID() }])).body.data.results[0]!.status).toBe('unchanged');
    const rows = await env.sql<{ revision: number }>(`select revision from public.game_attempts where play_date = $1 and game = 'cosmic_mystery'`, [today]);
    expect(rows).toEqual([{ revision: 1 }]);
  });

  it('rejects any action after a reveal and a malformed reveal', async () => {
    const a = boot.assignments.find((x) => x.date === today && x.gameId === 'name_that_space')!;
    const after = await sync([{ date: today, gameId: a.gameId, questionId: a.questionId, baseRevision: 0, mutationId: randomUUID(), actions: [{ type: 'reveal_answer', at: nowIso() }, { type: 'answer_option', optionId: 'a', at: nowIso() }] }]);
    expect(after.body.data.results[0]).toMatchObject({ status: 'rejected', error: { code: 'INVALID_ACTION' } });
    expect(after.body.data.results[0]!.error!.message).toMatch(/ALREADY_FINISHED/);
    const malformed = await sync([{ date: today, gameId: a.gameId, questionId: a.questionId, baseRevision: 0, mutationId: randomUUID(), actions: [{ type: 'reveal_answer', at: nowIso(), outcome: 'won' }] }]);
    expect(malformed.status).toBe(400);
  });

  it('a revealed archive day is completed but does not restore the streak', async () => {
    const date = dateAdd(today, -5);
    const a = await assignment(date, 'fact_or_fiction');
    const res = await sync([{ date, gameId: 'fact_or_fiction', questionId: a.questionId, baseRevision: 0, mutationId: randomUUID(), actions: [{ type: 'reveal_answer', at: nowIso() }] }]);
    expect(res.body.data.results[0]!.attempt?.result).toMatchObject({ outcome: 'revealed', completionDate: today, streakEligible: false });
  });

  it('plays a missed archive day later without restoring the streak', async () => {
    const date = dateAdd(today, -3);
    const a = await assignment(date, 'starspell');
    const res = await sync([{ date, gameId: 'starspell', questionId: a.questionId, baseRevision: 0, mutationId: randomUUID(), actions: [winningAction(a.question, nowIso())] }]);
    const item = res.body.data.results[0]!;
    expect(item.attempt?.result).toMatchObject({ outcome: 'won', completionDate: today, streakEligible: false });
    const streaks = computeStreaks(res.body.data.activity, res.body.data.today, launch);
    expect(streaks.starspell.current).toBe(0);
    expect(streaks.fact_or_fiction.current).toBe(1);
  });

  it('validates each item independently: one bad item does not block the batch', async () => {
    const day = dateAdd(today, -1);
    const good = await assignment(day, 'cosmic_mystery');
    const ss = await assignment(day, 'starspell');
    const nts = await assignment(day, 'name_that_space');
    const fut = boot.assignments.find((x) => x.date === dateAdd(today, 1) && x.gameId === 'fact_or_fiction')!;
    const wordLen = ss.question.gameId === 'starspell' ? ss.question.word.length : 5;
    const res = await sync([
      { date: day, gameId: 'cosmic_mystery', questionId: good.questionId, baseRevision: 0, mutationId: randomUUID(), actions: [{ type: 'reveal_clue', at: nowIso() }] },
      { date: day, gameId: 'starspell', questionId: ss.questionId, baseRevision: 0, mutationId: randomUUID(), actions: [{ type: 'submit_word', value: 'q'.repeat(wordLen), at: nowIso() }] },
      { date: day, gameId: 'name_that_space', questionId: 'nts-0999', baseRevision: 0, mutationId: randomUUID(), actions: [{ type: 'answer_option', optionId: 'a', at: nowIso() }] },
      { date: dateAdd(today, 1), gameId: 'fact_or_fiction', questionId: fut.questionId, baseRevision: 0, mutationId: randomUUID(), actions: [{ type: 'answer_boolean', value: true, at: nowIso() }] },
      { date: day, gameId: 'space_trivia', questionId: (await assignment(day, 'space_trivia')).questionId, baseRevision: 0, mutationId: randomUUID(), actions: [{ type: 'answer_option', optionId: 'a', at: new Date(Date.now() + 3_600_000).toISOString() }] },
    ]);
    expect(res.status).toBe(200);
    const [r1, r2, r3, r4, r5] = res.body.data.results;
    expect(r1).toMatchObject({ status: 'applied' });
    expect(r1!.attempt?.result).toBeNull();
    expect(r2).toMatchObject({ status: 'rejected', error: { code: 'INVALID_ACTION' } });
    expect(r2!.error!.message).toMatch(/NOT_IN_DICTIONARY/);
    expect(r3).toMatchObject({ status: 'rejected', error: { code: 'INVALID_ACTION' } });
    expect(r4).toMatchObject({ status: 'rejected', error: { code: 'TEMPORARILY_UNAVAILABLE' } });
    expect(r5).toMatchObject({ status: 'rejected', error: { code: 'INVALID_ACTION' } });
    expect(nts.questionId).not.toBe('nts-0999');
  });

  it('rejects duplicate keys in one request and empty actions', async () => {
    const a = boot.assignments.find((x) => x.date === today && x.gameId === 'starspell')!;
    const s = { date: today, gameId: 'starspell', questionId: a.questionId, baseRevision: 0, mutationId: randomUUID(), actions: [{ type: 'submit_word', value: 'qqqqq', at: nowIso() }] };
    expect((await sync([s, { ...s, mutationId: randomUUID() }])).status).toBe(400);
    expect((await sync([{ ...s, actions: [] }])).status).toBe(400);
  });

  it('is idempotent on retry of the same mutation', async () => {
    const day = dateAdd(today, -2);
    const a = await assignment(day, 'fact_or_fiction');
    const snap = { date: day, gameId: 'fact_or_fiction', questionId: a.questionId, baseRevision: 0, mutationId: randomUUID(), actions: [winningAction(a.question, nowIso())] };
    expect((await sync([snap])).body.data.results[0]!.status).toBe('applied');
    const again = (await sync([snap])).body.data.results[0]!;
    expect(again.status).toBe('unchanged');
    expect(again.attempt?.revision).toBe(1);
  });

  it('resolves concurrent finishes from two devices to one canonical attempt (earlier completion wins)', async () => {
    const day = dateAdd(today, -4);
    const a = await assignment(day, 'name_that_space');
    if (a.question.gameId !== 'name_that_space') throw new Error('unexpected');
    const correct = a.question.correctOptionId;
    const wrong = (['a', 'b', 'c', 'd'] as const).find((o) => o !== correct)!;
    const earlier = new Date(Date.now() - 60_000).toISOString();
    const later = nowIso();
    const [d1, d2] = await Promise.all([
      sync([{ date: day, gameId: 'name_that_space', questionId: a.questionId, baseRevision: 0, mutationId: randomUUID(), actions: [{ type: 'answer_option', optionId: wrong, at: later }] }]),
      sync([{ date: day, gameId: 'name_that_space', questionId: a.questionId, baseRevision: 0, mutationId: randomUUID(), actions: [{ type: 'answer_option', optionId: correct, at: earlier }] }]),
    ]);
    const statuses = [d1.body.data.results[0]!.status, d2.body.data.results[0]!.status].sort();
    expect(statuses.every((s) => ['applied', 'remote_current', 'rejected'].includes(s))).toBe(true);
    const final = await assignment(day, 'name_that_space');
    // If the later one arrived first, the earlier one replaced it (terminal vs terminal); if the
    // earlier one arrived first, the later one was rejected or remote_current. Either way:
    if (final.attempt?.result?.outcome !== 'won') {
      // The losing device's base-0 insert won the race and the other was STALE_BASE-rejected;
      // its client then retries with the canonical revision, which must converge on the earlier win.
      const retry = await sync([{ date: day, gameId: 'name_that_space', questionId: a.questionId, baseRevision: final.attempt!.revision, mutationId: randomUUID(), actions: [{ type: 'answer_option', optionId: correct, at: earlier }] }]);
      expect(retry.body.data.results[0]!.status).toBe('applied');
    }
    const settled = await assignment(day, 'name_that_space');
    expect(settled.attempt?.result).toMatchObject({ outcome: 'won', completedAt: earlier });
    const rows = await env.sql<{ n: number }>(`select count(*)::int as n from public.game_attempts where play_date = $1 and game = 'name_that_space'`, [day]);
    expect(rows[0]!.n).toBe(1);
  });
});

describe('auth and access', () => {
  it('rejects a signed-in user who is not the owner', async () => {
    const res = await env.call('bootstrap', {}, STRANGER_TOKEN);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_OWNER');
  });
  it('rejects invalid tokens', async () => {
    expect((await env.call('activity', {}, 'forged')).status).toBe(401);
  });
  it('does not let client roles read tables directly', async () => {
    const client = await env.pool.connect();
    try {
      await client.query('begin');
      await client.query('set local role authenticated');
      await expect(client.query('select * from public.questions limit 1')).rejects.toThrow(/permission denied/);
    } finally {
      await client.query('rollback');
      client.release();
    }
  });
});

describe('push subscriptions via the API', () => {
  const deviceId = randomUUID();
  it('registers, reports and unregisters a device', async () => {
    const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/test-device', keys: { p256dh: 'B'.repeat(87), auth: 'C'.repeat(22) } };
    expect((await env.call('register_push', { deviceId, subscription: sub })).body.data).toEqual({ enabled: true });
    expect((await env.call('push_status', { deviceId })).body.data).toEqual({ enabled: true });
    expect((await env.call('unregister_push', { deviceId })).body.data).toEqual({ enabled: false });
  });
  it('refuses unknown push services', async () => {
    const res = await env.call('register_push', { deviceId, subscription: { endpoint: 'https://attacker.example/x', keys: { p256dh: 'B'.repeat(87), auth: 'C'.repeat(22) } } });
    expect(res.status).toBe(400);
  });
});

describe('future extension import (80 more per smaller game, simulated with a test-only pack)', () => {
  it('imports without resetting history, streaks, offline windows or assignments', async () => {
    const scheduleBefore = await env.sql('select * from public.challenge_schedule order by play_date, game');
    const attemptsBefore = await env.sql('select * from public.game_attempts order by play_date, game');
    const activityBefore = activityDataSchema.parse((await env.call('activity')).body.data).activity;
    const profileBefore = await env.sql('select * from public.owner_profile');

    // TEST-ONLY extension pack: real initial-v1 records re-labelled with new ids (21..100) for the
    // four smaller games. It exists only in this throwaway database and is never production content.
    const { records } = buildPackPayload('initial-v1');
    const prefix = { name_that_space: 'nts', fact_or_fiction: 'fof', space_trivia: 'et', starspell: 'ss' } as const;
    const ext = Object.entries(prefix).flatMap(([game, p]) => {
      const pool = records.filter((r) => r.game === game);
      return Array.from({ length: 80 }, (_, i) => {
        const src = pool[i % pool.length]!;
        const id = `${p}-${String(21 + i).padStart(4, '0')}`;
        const payload = { ...src.payload, id } as ContentRecord;
        return { ...src, id, payload, content_hash: 'e'.repeat(64) };
      });
    });
    const games = Object.fromEntries(
      Object.keys(prefix).map((g) => {
        const rs = ext.filter((r) => r.game === g);
        return [g, { easy: rs.filter((r) => r.difficulty === 'easy').length, medium: rs.filter((r) => r.difficulty === 'medium').length, hard: rs.filter((r) => r.difficulty === 'hard').length }];
      }),
    );
    const manifest = { id: 'test-extension-fixture', version: 1, schemaVersion: 1, status: 'reviewed', dictionaryVersion: 'guesses-v1', games };
    expect(await env.rpc('import_pack', { p_manifest: manifest, p_records: ext })).toMatchObject({ status: 'imported', records: 320 });
    expect(await env.rpc('import_pack', { p_manifest: manifest, p_records: ext })).toMatchObject({ status: 'unchanged' });
    expect(await env.rpc('content_status', {})).toMatchObject({
      games: { cosmic_mystery: 100, name_that_space: 100, fact_or_fiction: 100, space_trivia: 100, starspell: 100 },
    });

    const again = bootstrapDataSchema.parse((await env.call('bootstrap')).body.data);
    expect(again.assignments.map((a) => [a.date, a.gameId, a.questionId, a.optionOrder])).toEqual(
      boot.assignments.map((a) => [a.date, a.gameId, a.questionId, a.optionOrder]),
    );
    expect(await env.sql('select * from public.challenge_schedule order by play_date, game')).toEqual(scheduleBefore);
    expect(await env.sql('select * from public.game_attempts order by play_date, game')).toEqual(attemptsBefore);
    expect(await env.sql('select * from public.owner_profile')).toEqual(profileBefore);
    expect(activityDataSchema.parse((await env.call('activity')).body.data).activity).toEqual(activityBefore);

    // Re-using a published id is refused, so nothing can be overwritten.
    await expect(env.rpc('import_pack', { p_manifest: { ...manifest, id: 'test-extension-dup' }, p_records: ext })).rejects.toMatchObject({ code: 'ID_CONFLICT' });
  });
});
