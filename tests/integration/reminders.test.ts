// send-reminders pipeline on local PostgreSQL 17 with the real bank, a fake push sender and a
// pinned evaluation instant. Real Web Push delivery to a browser is NOT tested here.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createReminderHandler, type PushTarget } from '../../supabase/functions/send-reminders/deliver.ts';
import { istMidnightUtc } from '../../supabase/functions/_shared/domain/dates.ts';
import { setupEnv, type Env } from './harness.ts';

const SECRET = 'test-only-cron-secret-0123456789abcdef';
let env: Env;
let today: string;

beforeAll(async () => {
  env = await setupEnv('starstuff_it_reminders', { importInitial: true });
  today = (await env.call<{ today: string }>('bootstrap')).body.data.today;
  for (const n of [1, 2, 3]) {
    const sub = { endpoint: `https://fcm.googleapis.com/fcm/send/device-${n}`, keys: { p256dh: 'B'.repeat(87), auth: 'C'.repeat(22) } };
    expect((await env.call('register_push', { deviceId: randomUUID(), subscription: sub })).status).toBe(200);
  }
});
afterAll(async () => env?.close());

const at = (minutesAfterIstMidnight: number) => new Date(Date.parse(istMidnightUtc(today)) + minutesAfterIstMidnight * 60_000);
const run = async (instant: Date, send: (t: PushTarget, p: string) => Promise<{ statusCode: number }>) => {
  const handler = createReminderHandler({ rpc: env.rpc, send, cronSecret: SECRET, now: () => instant, log: () => undefined });
  const res = await handler(new Request('http://127.0.0.1/functions/v1/send-reminders', { method: 'POST', headers: { 'x-cron-secret': SECRET } }));
  return { status: res.status, body: (await res.json()) as { ok: boolean; data: Record<string, unknown> } };
};

describe('daily reminder', () => {
  it('does nothing outside 19:00-19:59 IST', async () => {
    const sent: string[] = [];
    const res = await run(at(18 * 60 + 59), async (t) => (sent.push(t.endpoint), { statusCode: 201 }));
    expect(res.body.data).toMatchObject({ skipped: 'wrong_hour', sent: 0 });
    expect(sent).toHaveLength(0);
  });

  it('sends once per device at 19:00 IST and never twice the same day; 410 removes a device', async () => {
    const payloads: string[] = [];
    const first = await run(at(19 * 60 + 2), async (t, p) => {
      payloads.push(p);
      if (t.endpoint.endsWith('device-3')) throw Object.assign(new Error('gone'), { statusCode: 410 });
      return { statusCode: 201 };
    });
    expect(first.body.data).toEqual({ playDate: today, skipped: null, sent: 2, failed: 0, removed: 1 });
    expect(JSON.parse(payloads[0]!)).toMatchObject({ tag: `starstuff-daily-${today}`, url: '/today' });
    const second = await run(at(19 * 60 + 40), async () => ({ statusCode: 201 }));
    expect(second.body.data).toMatchObject({ sent: 0, removed: 0 });
    expect(await env.sql('select count(*)::int as n from public.push_subscriptions')).toEqual([{ n: 2 }]);
  });

  it('rejects calls without the cron secret', async () => {
    const handler = createReminderHandler({ rpc: env.rpc, send: async () => ({ statusCode: 201 }), cronSecret: SECRET, log: () => undefined });
    expect((await handler(new Request('http://x', { method: 'POST' }))).status).toBe(401);
  });
});
