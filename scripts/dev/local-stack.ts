// DEVELOPMENT AND TEST ONLY — never deployed, never bundled into the web app.
//
// npm run dev:stack [-- --e2e] [--port 54321]
//
// A Docker-free stand-in for the two Supabase services the Starstuff web app talks to:
//   * /functions/v1/game-api  -> the REAL production handlers (supabase/functions/game-api/handlers.ts)
//                                 over the REAL migrations and the real initial-v1 bank, on the embedded
//                                 PostgreSQL 17 harness (scripts/dev/local-db.ts), called as service_role.
//   * /auth/v1/*              -> a minimal GoTrue-compatible emulator (password + refresh_token grants,
//                                 /user, /logout) so the unmodified supabase-js client in the browser
//                                 signs in exactly as it would against Supabase Auth.
// Only the Auth service is emulated; it exists because Docker (and so `supabase start`) is not
// available on this machine. With Docker, use `npm run supabase:start` + `functions:serve` instead.
//
// Accounts (local only): the provisioned owner and one non-owner Auth user ("stranger").
//   STARSTUFF_DEV_OWNER_EMAIL / STARSTUFF_DEV_OWNER_PASSWORD (defaults below, for local use only)
// --e2e additionally enables test-control routes under /__dev/ and uses a disposable database.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';
import { createGameApi } from '../../supabase/functions/game-api/handlers.ts';
import { toDbError, type GetUserId, type Rpc } from '../../supabase/functions/_shared/database.ts';
import { buildPackPayload } from '../import-pack.ts';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { buildTemplate, connectionString, migrationFiles, startCluster, stopCluster, withClient } from './local-db.ts';

const args = process.argv.slice(2);
const E2E = args.includes('--e2e');
const PORT = Number(argValue('--port') ?? process.env.STARSTUFF_DEV_API_PORT ?? 54321);
const DB = E2E ? 'starstuff_e2e' : 'starstuff_dev';
const SEED_DB = 'starstuff_seed';
const ALLOWED_ORIGINS = (process.env.STARSTUFF_DEV_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

export const DEV_OWNER = {
  id: '00000000-0000-4000-8000-0000000000a1',
  email: process.env.STARSTUFF_DEV_OWNER_EMAIL ?? 'owner@starstuff.test',
  password: process.env.STARSTUFF_DEV_OWNER_PASSWORD ?? 'local-dev-only-password',
};
export const DEV_STRANGER = { id: '00000000-0000-4000-8000-0000000000b2', email: 'stranger@starstuff.test', password: DEV_OWNER.password };

function argValue(name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

// ------------------------------------------------------------------ database
let pool: pg.Pool | undefined;

const quoteDb = (name: string): string => {
  if (!/^[a-z_][a-z0-9_]{0,62}$/.test(name)) throw new Error('unsafe db name');
  return `"${name}"`;
};

async function seedDatabase(name: string): Promise<void> {
  await withClient('postgres', async (c) => {
    await c.query('update pg_database set datistemplate = false where datname = $1', [name]);
    await c.query(`drop database if exists ${quoteDb(name)} with (force)`);
    await c.query(`create database ${quoteDb(name)} template starstuff_template`);
  });
  await withClient(name, async (c) => {
    await c.query('insert into auth.users (id, email) values ($1, $2), ($3, $4) on conflict do nothing', [
      DEV_OWNER.id, DEV_OWNER.email, DEV_STRANGER.id, DEV_STRANGER.email,
    ]);
    await c.query('select public.provision_owner($1)', [DEV_OWNER.id]);
    const { manifest, records } = buildPackPayload('initial-v1');
    await c.query('begin');
    await c.query('set local role service_role');
    await c.query('select public.import_pack(p_manifest => $1, p_records => $2)', [JSON.stringify(manifest), JSON.stringify(records)]);
    await c.query('commit');
    await c.query(TRACKING_DDL);
    await c.query('insert into starstuff_dev.applied_migrations (name) select unnest($1::text[]) on conflict do nothing', [migrationFiles().map((f) => basename(f))]);
  });
}

// Dev-only bookkeeping: which migrations the persistent local database (starstuff_dev) has. A
// database created before this tracking existed was built from the four Phase 1 migrations.
const TRACKING_DDL = 'create schema if not exists starstuff_dev; create table if not exists starstuff_dev.applied_migrations (name text primary key)';
const LEGACY_LAST_MIGRATION = '202612210004_reminders.sql';

/** Applies migrations added since the persistent local database was created, keeping its data. */
async function applyPendingMigrations(): Promise<void> {
  await withClient(DB, async (c) => {
    const tracked = (await c.query("select to_regclass('starstuff_dev.applied_migrations') as t")).rows[0]?.t;
    if (!tracked) {
      await c.query(TRACKING_DDL);
      const legacy = migrationFiles().map((f) => basename(f)).filter((n) => n <= LEGACY_LAST_MIGRATION);
      await c.query('insert into starstuff_dev.applied_migrations (name) select unnest($1::text[])', [legacy]);
    }
    const applied = new Set((await c.query<{ name: string }>('select name from starstuff_dev.applied_migrations')).rows.map((r) => r.name));
    for (const file of migrationFiles()) {
      const name = basename(file);
      if (applied.has(name)) continue;
      await c.query('begin');
      try {
        await c.query(readFileSync(file, 'utf8'));
        await c.query('insert into starstuff_dev.applied_migrations (name) values ($1)', [name]);
        await c.query('commit');
        console.log(`dev stack: applied new migration ${name} to ${DB}`);
      } catch (e) {
        await c.query('rollback');
        throw new Error(`migration ${name} failed on ${DB}: ${(e as Error).message}`, { cause: e });
      }
    }
  });
}

/** Recreates the working database from the seeded template (bank imported, owner provisioned). */
/** Idle clients of a dropped database emit 'error'; log instead of crashing the dev server. */
function newPool(): pg.Pool {
  const p = new pg.Pool({ connectionString: connectionString(DB), max: 20 });
  p.on('error', (e) => console.warn('dev stack: idle pg client error:', e.message));
  return p;
}

async function resetDatabase(launchOffsetDays: number | null): Promise<void> {
  await pool?.end();
  await withClient('postgres', async (c) => {
    await c.query(`drop database if exists ${quoteDb(DB)} with (force)`);
    await c.query(`create database ${quoteDb(DB)} template ${quoteDb(SEED_DB)}`);
  });
  pool = newPool();
  if (launchOffsetDays !== null) {
    await pool.query('update public.owner_profile set launch_date = starstuff_private.ist_today() - $1::int', [launchOffsetDays]);
  }
}

const toParam = (v: unknown): unknown => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v);

/** Same transport shape as PostgREST RPC with the service role: named args, JSON result. */
const rpc: Rpc = async (fn, rpcArgs) => {
  const keys = Object.keys(rpcArgs);
  for (const k of keys) if (!/^p_[a-z0-9_]+$/.test(k)) throw new Error(`bad arg ${k}`);
  const client = await pool!.connect();
  try {
    await client.query('begin');
    await client.query('set local role service_role');
    const res = await client.query(`select public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')}) as r`, keys.map((k) => toParam(rpcArgs[k])));
    await client.query('commit');
    return res.rows[0]?.r ?? null;
  } catch (e) {
    await client.query('rollback').catch(() => undefined);
    const err = e as { message?: string; code?: string };
    throw toDbError(err.message ?? '', err.code);
  } finally {
    client.release();
  }
};

// ------------------------------------------------------------------ auth emulator
type Account = { id: string; email: string; password: string };
const ACCOUNTS: Account[] = [DEV_OWNER, DEV_STRANGER];
const JWT_SECRET = randomBytes(32);
const accessTokens = new Map<string, { userId: string; exp: number }>();
const refreshTokens = new Map<string, string>();
let accessTtlSeconds = 3600;

const b64url = (v: Buffer | string): string => Buffer.from(v).toString('base64url');

function issueSession(account: Account): Record<string, unknown> {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + accessTtlSeconds;
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64url(
    JSON.stringify({ sub: account.id, email: account.email, aud: 'authenticated', role: 'authenticated', iat: now, exp, session_id: randomUUID() }),
  );
  const signature = createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64url');
  const accessToken = `${header}.${payload}.${signature}`;
  const refreshToken = randomBytes(24).toString('base64url');
  accessTokens.set(accessToken, { userId: account.id, exp });
  refreshTokens.set(refreshToken, account.id);
  return {
    access_token: accessToken,
    token_type: 'bearer',
    expires_in: accessTtlSeconds,
    expires_at: exp,
    refresh_token: refreshToken,
    user: userJson(account),
  };
}

function userJson(account: Account): Record<string, unknown> {
  return {
    id: account.id,
    aud: 'authenticated',
    role: 'authenticated',
    email: account.email,
    email_confirmed_at: '2026-12-01T00:00:00.000Z',
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: {},
    identities: [],
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
  };
}

/** Production-equivalent token check: the token must be one this Auth service issued and unexpired. */
const getUserId: GetUserId = async (token) => {
  const entry = accessTokens.get(token);
  if (!entry || entry.exp * 1000 <= Date.now()) return null;
  return entry.userId;
};

const authError = (status: number, code: string, msg: string) => ({ status, body: { code: status, error_code: code, msg } });

function handleAuth(path: string, url: URL, method: string, headers: IncomingMessage['headers'], body: unknown): { status: number; body: unknown } {
  if (path === '/auth/v1/token' && method === 'POST') {
    const grant = url.searchParams.get('grant_type');
    const b = (body ?? {}) as Record<string, unknown>;
    if (grant === 'password') {
      const account = ACCOUNTS.find((a) => a.email.toLowerCase() === String(b.email ?? '').toLowerCase());
      if (!account || account.password !== b.password) return authError(400, 'invalid_credentials', 'Invalid login credentials');
      return { status: 200, body: issueSession(account) };
    }
    if (grant === 'refresh_token') {
      const userId = refreshTokens.get(String(b.refresh_token ?? ''));
      if (!userId) return authError(400, 'refresh_token_not_found', 'Invalid Refresh Token: Refresh Token Not Found');
      refreshTokens.delete(String(b.refresh_token));
      return { status: 200, body: issueSession(ACCOUNTS.find((a) => a.id === userId)!) };
    }
    return authError(400, 'validation_failed', 'unsupported grant_type');
  }
  const token = /^Bearer (.+)$/.exec(String(headers.authorization ?? ''))?.[1] ?? '';
  if (path === '/auth/v1/user' && method === 'GET') {
    const entry = accessTokens.get(token);
    if (!entry || entry.exp * 1000 <= Date.now()) return authError(401, 'bad_jwt', 'invalid JWT');
    return { status: 200, body: userJson(ACCOUNTS.find((a) => a.id === entry.userId)!) };
  }
  if (path === '/auth/v1/logout' && method === 'POST') {
    accessTokens.delete(token);
    return { status: 204, body: null };
  }
  return authError(404, 'not_found', 'not found');
}

// ------------------------------------------------------------------ HTTP
let gameApi = createGameApi({ rpc, getUserId, allowedOrigins: ALLOWED_ORIGINS, log: () => undefined });

function cors(origin: string | undefined): Record<string, string> {
  if (!origin || !ALLOWED_ORIGINS.includes(origin)) return { Vary: 'Origin' };
  return {
    Vary: 'Origin',
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-api-version',
  };
}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

function send(res: ServerResponse, status: number, body: unknown, headers: Record<string, string>): void {
  if (body === null) {
    res.writeHead(status, headers).end();
    return;
  }
  res.writeHead(status, { ...headers, 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(body));
}

async function handleDev(path: string, body: unknown): Promise<{ status: number; body: unknown }> {
  const b = (body ?? {}) as Record<string, unknown>;
  switch (path) {
    case '/__dev/reset':
      accessTokens.clear();
      refreshTokens.clear();
      accessTtlSeconds = 3600;
      await resetDatabase(typeof b.launchOffsetDays === 'number' ? b.launchOffsetDays : null);
      return { status: 200, body: { ok: true } };
    case '/__dev/revoke-sessions':
      accessTokens.clear();
      refreshTokens.clear();
      return { status: 200, body: { ok: true } };
    case '/__dev/expire-access-tokens':
      for (const v of accessTokens.values()) v.exp = 0;
      return { status: 200, body: { ok: true } };
    case '/__dev/attempts': {
      const rows = await pool!.query(
        `select play_date::text as date, game::text as "gameId", question_id as "questionId", revision, actions, result
           from public.game_attempts order by play_date, game`,
      );
      return { status: 200, body: { attempts: rows.rows } };
    }
    case '/__dev/schedule': {
      const rows = await pool!.query(
        `select play_date::text as date, game::text as "gameId", question_id as "questionId", option_order as "optionOrder"
           from public.challenge_schedule order by play_date, game`,
      );
      return { status: 200, body: { schedule: rows.rows } };
    }
    case '/__dev/info': {
      const r = await pool!.query('select launch_date::text as "launchDate", starstuff_private.ist_today()::text as today from public.owner_profile');
      return { status: 200, body: r.rows[0] ?? {} };
    }
    default:
      return { status: 404, body: { error: 'unknown dev route' } };
  }
}

const server = createServer((req, res) => {
  void (async () => {
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`);
    const origin = req.headers.origin;
    const method = req.method ?? 'GET';
    try {
      if (url.pathname === '/functions/v1/game-api') {
        const body = method === 'POST' ? await readBody(req) : undefined;
        const headers = new Headers();
        for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
        const response = await gameApi(new Request(url, { method, headers, body: body && body.length ? body : undefined }));
        const out: Record<string, string> = {};
        response.headers.forEach((v, k) => (out[k] = v));
        res.writeHead(response.status, out).end(Buffer.from(await response.arrayBuffer()));
        return;
      }
      if (url.pathname === '/healthz') {
        send(res, 200, { ok: true }, cors(origin));
        return;
      }
      if (method === 'OPTIONS') {
        res.writeHead(204, cors(origin)).end();
        return;
      }
      const raw = await readBody(req);
      const json = raw.length ? (JSON.parse(raw.toString('utf8')) as unknown) : undefined;
      if (url.pathname.startsWith('/auth/v1/')) {
        const r = handleAuth(url.pathname, url, method, req.headers, json);
        send(res, r.status, r.body, cors(origin));
        return;
      }
      if (E2E && url.pathname.startsWith('/__dev/')) {
        const r = await handleDev(url.pathname, json);
        send(res, r.status, r.body, cors(origin));
        return;
      }
      send(res, 404, { error: 'not found' }, cors(origin));
    } catch (e) {
      console.error('dev stack error:', (e as Error).message);
      send(res, 500, { error: 'dev stack error' }, cors(origin));
    }
  })();
});

async function main(): Promise<void> {
  await startCluster();
  await buildTemplate();
  await seedDatabase(SEED_DB);
  await withClient('postgres', (c) => c.query(`update pg_database set datistemplate = true where datname = '${SEED_DB}'`));
  const exists = await withClient('postgres', async (c) => (await c.query('select 1 from pg_database where datname = $1', [DB])).rowCount === 1);
  if (E2E || !exists || args.includes('--reset')) await resetDatabase(null);
  else {
    pool = newPool();
    const owner = await pool.query('select owner_id::text as id from public.owner_profile');
    if (owner.rows[0]?.id !== DEV_OWNER.id) {
      console.warn(`${DB} exists but is not bound to the local dev owner; recreating it (local data only).`);
      await resetDatabase(null);
    } else {
      await applyPendingMigrations();
    }
  }
  gameApi = createGameApi({ rpc, getUserId, allowedOrigins: ALLOWED_ORIGINS, log: () => undefined });
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`Starstuff local stack (DEV/TEST ONLY) on http://127.0.0.1:${PORT}  db=${DB}${E2E ? '  [e2e control routes on]' : ''}`);
    console.log(`  VITE_SUPABASE_URL=http://127.0.0.1:${PORT}`);
    console.log('  VITE_SUPABASE_PUBLISHABLE_KEY=local-dev-publishable-key');
    console.log(`  owner: ${DEV_OWNER.email} (password from STARSTUFF_DEV_OWNER_PASSWORD or the local default)`);
  });
  const stop = async (): Promise<void> => {
    server.close();
    await pool?.end().catch(() => undefined);
    await stopCluster();
    process.exit(0);
  };
  process.on('SIGINT', () => void stop());
  process.on('SIGTERM', () => void stop());
}

main().catch(async (e: unknown) => {
  console.error(`ERROR: ${(e as Error).message}`);
  await stopCluster().catch(() => undefined);
  process.exitCode = 1;
});
