// Portable HTTP pieces and the game-api / send-reminders pipelines with fake ports (no database).
import { describe, expect, it, vi } from 'vitest';
import {
  bearerToken,
  corsHeaders,
  parseAllowedOrigins,
  readJsonBody,
  timingSafeEqual,
} from '../../supabase/functions/_shared/http.ts';
import { isAllowedPushEndpoint } from '../../supabase/functions/_shared/push.ts';
import { DbError, toDbError } from '../../supabase/functions/_shared/database.ts';
import { createGameApi } from '../../supabase/functions/game-api/handlers.ts';
import { createReminderHandler, reminderPayload } from '../../supabase/functions/send-reminders/deliver.ts';

const ORIGIN = 'http://localhost:5173';
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('http://local/functions/v1/game-api', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer good-token', origin: ORIGIN, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

describe('http helpers', () => {
  it('parses exact origins and refuses wildcards', () => {
    expect(parseAllowedOrigins('http://localhost:5173, https://starstuff.pages.dev')).toEqual(['http://localhost:5173', 'https://starstuff.pages.dev']);
    expect(() => parseAllowedOrigins('*')).toThrow();
    expect(() => parseAllowedOrigins('https://x.dev/path')).toThrow();
  });
  it('only reflects allowed origins', () => {
    expect(corsHeaders(ORIGIN, [ORIGIN])['Access-Control-Allow-Origin']).toBe(ORIGIN);
    expect(corsHeaders('https://evil.example', [ORIGIN])['Access-Control-Allow-Origin']).toBeUndefined();
  });
  it('limits bodies to 64 KiB', async () => {
    const big = new Request('http://x', { method: 'POST', headers: { 'content-type': 'application/json' }, body: `"${'a'.repeat(70000)}"` });
    await expect(readJsonBody(big)).rejects.toThrow(/too large/);
  });
  it('extracts bearer tokens and compares secrets in constant time', () => {
    expect(bearerToken(post({}))).toBe('good-token');
    expect(bearerToken(post({}, { authorization: 'Basic abc' }))).toBeNull();
    expect(timingSafeEqual('abc', 'abc')).toBe(true);
    expect(timingSafeEqual('abc', 'abd')).toBe(false);
    expect(timingSafeEqual('abc', 'abcd')).toBe(false);
  });
  it('maps typed database errors', () => {
    expect(toDbError('STARSTUFF:NOT_OWNER: not the provisioned owner')).toMatchObject({ code: 'NOT_OWNER' });
    expect(toDbError('duplicate key value violates ...')).toMatchObject({ code: 'INTERNAL', message: 'database error' });
  });
  it('accepts only known push services', () => {
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com/fcm/send/abc')).toBe(true);
    expect(isAllowedPushEndpoint('https://web.push.apple.com/QX')).toBe(true);
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com.evil.test/x')).toBe(false);
    expect(isAllowedPushEndpoint('http://fcm.googleapis.com/x')).toBe(false);
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com:8443/x')).toBe(false);
    expect(isAllowedPushEndpoint('https://127.0.0.1/x')).toBe(false);
  });
});

describe('game-api pipeline (fake ports)', () => {
  const make = (rpcImpl = vi.fn(async () => ({ today: '2026-12-21', serverNow: '2026-12-21T05:00:00.000Z', activity: [] }))) => {
    const getUserId = vi.fn(async (t: string) => (t === 'good-token' ? '00000000-0000-4000-8000-000000000001' : null));
    const logs: Record<string, unknown>[] = [];
    const api = createGameApi({ rpc: rpcImpl, getUserId, allowedOrigins: [ORIGIN], log: (e) => logs.push(e) });
    return { api, rpc: rpcImpl, getUserId, logs };
  };

  it('answers preflight for allowed origins and rejects others', async () => {
    const { api } = make();
    const pre = await api(new Request('http://x', { method: 'OPTIONS', headers: { origin: ORIGIN } }));
    expect(pre.status).toBe(204);
    expect(pre.headers.get('access-control-allow-origin')).toBe(ORIGIN);
    const bad = await api(post({ action: 'activity', payload: {} }, { origin: 'https://evil.example' }));
    expect(bad.status).toBe(403);
  });
  it('requires a valid bearer token before reading the body', async () => {
    const { api, rpc } = make();
    const none = await api(post({ action: 'activity', payload: {} }, { authorization: '' }));
    expect(none.status).toBe(401);
    expect(await none.json()).toEqual({ ok: false, error: { code: 'UNAUTHENTICATED', message: 'sign in required', retryable: false } });
    expect((await api(post({ action: 'activity', payload: {} }, { authorization: 'Bearer expired' }))).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });
  it('passes only the authenticated user id to the database', async () => {
    const { api, rpc } = make();
    const res = await api(post({ action: 'activity', payload: {} }));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('vary')).toBe('Origin');
    expect(rpc).toHaveBeenCalledWith('api_activity', { p_owner_id: '00000000-0000-4000-8000-000000000001' });
  });
  it('maps validation and database errors to the envelope without echoing input', async () => {
    const { api, logs } = make(vi.fn(async () => {
      throw new DbError('NOT_OWNER', 'not the provisioned owner');
    }));
    const forbidden = await api(post({ action: 'activity', payload: {} }));
    expect(forbidden.status).toBe(403);
    const invalid = await api(post({ action: 'get_date', payload: { date: 'secret-guess' } }));
    expect(invalid.status).toBe(400);
    expect(JSON.stringify(await invalid.json())).not.toContain('secret-guess');
    expect((await api(post('{not json'))).status).toBe(400);
    expect(JSON.stringify(logs)).not.toMatch(/good-token|secret-guess/);
  });
  it('hides internal error details', async () => {
    const { api } = make(vi.fn(async () => {
      throw new Error('connection string postgres://user:pw@host');
    }));
    const res = await api(post({ action: 'activity', payload: {} }));
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain('postgres://');
  });
});

describe('send-reminders pipeline (fake ports)', () => {
  const secret = 'x'.repeat(40);
  const claim = {
    playDate: '2026-12-21',
    skipped: null,
    deliveries: [
      { subscriptionId: 's1', endpoint: 'https://fcm.googleapis.com/fcm/send/1', p256dh: 'p', auth: 'a' },
      { subscriptionId: 's2', endpoint: 'https://fcm.googleapis.com/fcm/send/2', p256dh: 'p', auth: 'a' },
      { subscriptionId: 's3', endpoint: 'https://evil.example/3', p256dh: 'p', auth: 'a' },
    ],
  };
  const req = (s: string) => new Request('http://x', { method: 'POST', headers: { 'x-cron-secret': s } });

  it('rejects a missing or wrong secret before touching the database', async () => {
    const rpc = vi.fn();
    const h = createReminderHandler({ rpc, send: vi.fn(), cronSecret: secret, log: () => undefined });
    expect((await h(req('wrong'))).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });
  it('sends the fixed payload, records outcomes and removes gone subscriptions', async () => {
    const recorded: unknown[] = [];
    const rpc = vi.fn(async (fn: string, args: Record<string, unknown>) => {
      if (fn === 'reminder_claim') return claim;
      recorded.push(args);
      return { removed: args.p_status_code === 410 };
    });
    const send = vi.fn(async (t: { endpoint: string }, _payload: string) => {
      if (t.endpoint.endsWith('/2')) throw Object.assign(new Error('gone'), { statusCode: 410 });
      return { statusCode: 201 };
    });
    const h = createReminderHandler({ rpc, send, cronSecret: secret, log: () => undefined });
    const res = await h(req(secret));
    expect(await res.json()).toEqual({ ok: true, data: { playDate: '2026-12-21', skipped: null, sent: 1, failed: 1, removed: 1 } });
    expect(send).toHaveBeenCalledTimes(2); // the non-allowlisted endpoint is never contacted
    expect(send.mock.calls[0]![1]).toBe(reminderPayload('2026-12-21'));
    expect(JSON.parse(reminderPayload('2026-12-21'))).toEqual({
      title: 'Starstuff',
      body: 'The universe is waiting. Your daily games are ready.',
      url: '/today',
      tag: 'starstuff-daily-2026-12-21',
    });
    expect(recorded).toHaveLength(3);
  });
});
