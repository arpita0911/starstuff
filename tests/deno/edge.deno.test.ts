// Deno-runtime smoke tests (npm run test:edge). Verifies, under Deno itself rather than Node:
// 1. the shared handlers run with the npm:zod import map;
// 2. npm:web-push can generate VAPID keys and encrypt a payload (aes128gcm) under Deno;
// 3. the real game-api/index.ts entrypoint boots and answers OPTIONS / bad origin / no token
//    without needing a database (no Supabase is contacted on those paths).
import * as webpush from 'web-push';
import { createGameApi } from '../../supabase/functions/game-api/handlers.ts';
import { createReminderHandler } from '../../supabase/functions/send-reminders/deliver.ts';

function assertEquals(actual: unknown, expected: unknown, msg = ''): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${msg} expected ${JSON.stringify(expected)} got ${JSON.stringify(actual)}`);
  }
}

const ORIGIN = 'http://localhost:5173';

Deno.test('game-api handlers under Deno', async () => {
  const api = createGameApi({
    rpc: () => Promise.resolve({ today: '2026-12-21', serverNow: '2026-12-21T05:00:00.000Z', activity: [] }),
    getUserId: (t) => Promise.resolve(t === 'ok' ? '00000000-0000-4000-8000-000000000001' : null),
    allowedOrigins: [ORIGIN],
    log: () => undefined,
  });
  const res = await api(
    new Request('http://x', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ok', origin: ORIGIN },
      body: JSON.stringify({ action: 'activity', payload: {} }),
    }),
  );
  assertEquals(res.status, 200);
  assertEquals((await res.json()).ok, true);
});

Deno.test('reminder handler rejects a wrong secret under Deno', async () => {
  const h = createReminderHandler({ rpc: () => Promise.reject(new Error('must not be called')), send: () => Promise.resolve({ statusCode: 201 }), cronSecret: 'x'.repeat(40), log: () => undefined });
  assertEquals((await h(new Request('http://x', { method: 'POST', headers: { 'x-cron-secret': 'nope' } }))).status, 401);
});

Deno.test('web-push VAPID + payload encryption works under Deno', async () => {
  const vapid = webpush.generateVAPIDKeys();
  // A throwaway P-256 subscriber key pair, as a browser would create.
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  const details = webpush.generateRequestDetails(
    { endpoint: 'https://fcm.googleapis.com/fcm/send/deno-smoke', keys: { p256dh: b64url(raw), auth: b64url(crypto.getRandomValues(new Uint8Array(16))) } },
    JSON.stringify({ title: 'Starstuff' }),
    { vapidDetails: { subject: 'mailto:test@example.test', publicKey: vapid.publicKey, privateKey: vapid.privateKey }, TTL: 60 },
  );
  assertEquals(details.headers['Content-Encoding'], 'aes128gcm');
  assertEquals(typeof details.headers.Authorization, 'string');
  if (!details.body || (details.body as Uint8Array).length < 100) throw new Error('payload was not encrypted');
});

Deno.test('game-api/index.ts boots and enforces origin and auth', async () => {
  const port = 18731;
  const child = new Deno.Command(Deno.execPath(), {
    args: ['run', '--allow-env', '--allow-net', '--allow-read', '--config', 'supabase/functions/deno.json', 'supabase/functions/game-api/index.ts'],
    env: {
      SUPABASE_URL: 'http://127.0.0.1:9',
      SUPABASE_SERVICE_ROLE_KEY: 'local-smoke-test-not-a-key',
      ALLOWED_ORIGINS: ORIGIN,
      DENO_SERVE_ADDRESS: `tcp:127.0.0.1:${port}`,
    },
    stdout: 'null',
    stderr: 'null',
  }).spawn();
  try {
    const url = `http://127.0.0.1:${port}/`;
    let up = false;
    for (let i = 0; i < 100 && !up; i += 1) {
      try {
        await (await fetch(url, { method: 'OPTIONS', headers: { origin: ORIGIN } })).body?.cancel();
        up = true;
      } catch {
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    if (!up) throw new Error('server did not start');
    const pre = await fetch(url, { method: 'OPTIONS', headers: { origin: ORIGIN } });
    await pre.body?.cancel();
    assertEquals([pre.status, pre.headers.get('access-control-allow-origin')], [204, ORIGIN], 'preflight');
    const bad = await fetch(url, { method: 'POST', headers: { origin: 'https://evil.example', 'content-type': 'application/json' }, body: '{}' });
    await bad.body?.cancel();
    assertEquals(bad.status, 403, 'bad origin');
    const anon = await fetch(url, { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json' }, body: JSON.stringify({ action: 'bootstrap', payload: {} }) });
    assertEquals([anon.status, (await anon.json()).error.code], [401, 'UNAUTHENTICATED'], 'no token');
  } finally {
    child.kill('SIGTERM');
    await child.status;
  }
});
