// Integration harness: per-file database cloned from the migrated template (embedded PG17, see
// scripts/dev/local-db.ts), a pg-backed Rpc port that calls the SAME public SQL functions as
// PostgREST would, as service_role, and a fake Auth port (token -> user id).
// Production uses supabase-js for these ports; that transport is not exercised here (no Docker).
import pg from 'pg';
import { createTestDb, dropTestDb } from '../../scripts/dev/local-db.ts';
import { toDbError, type GetUserId, type Rpc } from '../../supabase/functions/_shared/database.ts';
import { createGameApi } from '../../supabase/functions/game-api/handlers.ts';
import { buildPackPayload } from '../../scripts/import-pack.ts';

export const OWNER_ID = '00000000-0000-4000-8000-00000000c0de';
export const STRANGER_ID = '00000000-0000-4000-8000-00000000beef';
export const OWNER_TOKEN = 'owner-token';
export const STRANGER_TOKEN = 'stranger-token';
export const ORIGIN = 'http://localhost:5173';

const toParam = (v: unknown): unknown => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v);

export function pgRpc(pool: pg.Pool): Rpc {
  return async (fn, args) => {
    const keys = Object.keys(args);
    for (const k of keys) if (!/^p_[a-z0-9_]+$/.test(k)) throw new Error(`bad arg ${k}`);
    const client = await pool.connect();
    try {
      await client.query('begin');
      await client.query('set local role service_role');
      const sql = `select public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')}) as r`;
      const res = await client.query(sql, keys.map((k) => toParam(args[k])));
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
}

export const fakeAuth: GetUserId = async (token) =>
  token === OWNER_TOKEN ? OWNER_ID : token === STRANGER_TOKEN ? STRANGER_ID : null;

export interface Env {
  pool: pg.Pool;
  rpc: Rpc;
  api: (req: Request) => Promise<Response>;
  call: <T = unknown>(action: string, payload?: unknown, token?: string) => Promise<{ status: number; body: { ok: boolean; data: T; error: { code: string; message: string } } }>;
  sql: <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;
  close: () => Promise<void>;
}

/** Fresh database with owner (and a second Auth user) provisioned; optional real-bank import. */
export async function setupEnv(name: string, opts: { importInitial?: boolean; launchOffsetDays?: number } = {}): Promise<Env> {
  const url = await createTestDb(name);
  const pool = new pg.Pool({ connectionString: url, max: 20 });
  const rpc = pgRpc(pool);
  const sql = async <T>(text: string, params: unknown[] = []): Promise<T[]> => (await pool.query(text, params)).rows as T[];
  await sql('insert into auth.users (id, email) values ($1, $2), ($3, $4)', [OWNER_ID, 'owner@example.test', STRANGER_ID, 'stranger@example.test']);
  await sql('select public.provision_owner($1)', [OWNER_ID]);
  if (opts.importInitial) {
    const { manifest, records } = buildPackPayload('initial-v1');
    await rpc('import_pack', { p_manifest: manifest, p_records: records });
  }
  if (opts.launchOffsetDays !== undefined) {
    await sql(`update public.owner_profile set launch_date = starstuff_private.ist_today() - $1::int`, [opts.launchOffsetDays]);
  }
  const api = createGameApi({ rpc, getUserId: fakeAuth, allowedOrigins: [ORIGIN], log: () => undefined });
  const call: Env['call'] = async (action, payload = {}, token = OWNER_TOKEN) => {
    const res = await api(
      new Request('http://127.0.0.1/functions/v1/game-api', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, origin: ORIGIN },
        body: JSON.stringify({ action, payload }),
      }),
    );
    return { status: res.status, body: (await res.json()) as never };
  };
  return {
    pool,
    rpc,
    api,
    call,
    sql,
    close: async () => {
      await pool.end();
      await dropTestDb(name);
    },
  };
}
