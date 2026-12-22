// Local, Docker-free PostgreSQL 17 harness for database and integration tests.
// Uses the pinned `embedded-postgres` binaries (devDependency), installs pinned pgTAP 1.3.3 from
// .local/pgtap-src, applies a test-only Supabase shim plus every migration into a template DB,
// and clones one fresh database per test file. Listens on 127.0.0.1 only.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LOCAL = join(ROOT, '.local');
// STARSTUFF_PG_DATA_DIR + STARSTUFF_TEST_PG_PORT run a second, isolated cluster (e.g. tests while
// `npm run dev:stack` keeps the default cluster busy).
const DATA_DIR = process.env.STARSTUFF_PG_DATA_DIR ? resolve(ROOT, process.env.STARSTUFF_PG_DATA_DIR) : join(LOCAL, 'pg-data');
export const PORT = Number(process.env.STARSTUFF_TEST_PG_PORT ?? 54339);
const USER = 'postgres';
const PASSWORD = 'local-test-only';
export const TEMPLATE_DB = 'starstuff_template';
const MIGRATIONS_DIR = join(ROOT, 'supabase', 'migrations');
const SHIM = join(ROOT, 'scripts', 'dev', 'supabase-shim.sql');
const PGTAP_SRC = join(LOCAL, 'pgtap-src', 'pgtap-1.3.3');
const PGTAP_SHA256 = '325ea79d0d2515bce96bce43f6823dcd3effbd6c54cb2a4d6c2384fffa3a14c7';

export const connectionString = (database: string): string =>
  `postgres://${USER}:${PASSWORD}@127.0.0.1:${PORT}/${database}`;

const nativeDir = (): string => {
  const base = join(ROOT, 'node_modules', '@embedded-postgres');
  const platform = readdirSync(base).find((d) => existsSync(join(base, d, 'native', 'share')));
  if (!platform) throw new Error('embedded-postgres native binaries are not installed (run npm ci)');
  return join(base, platform, 'native');
};

/** Installs pinned pgTAP SQL into the embedded server's extension directory (idempotent). */
export const installPgtap = (): void => {
  const tarball = join(LOCAL, 'dl', 'pgtap-1.3.3.tar.gz');
  if (!existsSync(join(PGTAP_SRC, 'sql', 'pgtap.sql.in'))) {
    throw new Error('pgTAP source missing: run `npm run db:setup` first (downloads the pinned pgTAP 1.3.3 release)');
  }
  if (existsSync(tarball)) {
    const digest = createHash('sha256').update(readFileSync(tarball)).digest('hex');
    if (digest !== PGTAP_SHA256) throw new Error(`pgTAP tarball checksum mismatch: ${digest}`);
  }
  const ext = join(nativeDir(), 'share', 'extension');
  const sql = readFileSync(join(PGTAP_SRC, 'sql', 'pgtap.sql.in'), 'utf8')
    .replaceAll('MODULE_PATHNAME', '$libdir/pgtap')
    .replaceAll('__OS__', process.platform)
    .replaceAll('__VERSION__', '1.3');
  writeFileSync(join(ext, 'pgtap--1.3.3.sql'), sql);
  writeFileSync(join(ext, 'pgtap.control'), readFileSync(join(PGTAP_SRC, 'pgtap.control')));
};

let server: EmbeddedPostgres | undefined;

const quiet = (): void => undefined;

/** Starts (initialising on first use) the local cluster. */
export const startCluster = async (): Promise<void> => {
  mkdirSync(LOCAL, { recursive: true });
  server = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    port: PORT,
    user: USER,
    password: PASSWORD,
    persistent: true,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    postgresFlags: ['-c', 'listen_addresses=127.0.0.1', '-c', 'max_connections=200', '-c', 'fsync=off',
      '-c', 'TimeZone=UTC'],
    onLog: quiet,
    onError: quiet,
  });
  if (!existsSync(join(DATA_DIR, 'PG_VERSION'))) await server.initialise();
  await server.start();
};

export const stopCluster = async (): Promise<void> => {
  await server?.stop();
  server = undefined;
};

export const withClient = async <T>(database: string, fn: (client: pg.Client) => Promise<T>): Promise<T> => {
  const client = new pg.Client({ connectionString: connectionString(database) });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
};

const quoteIdent = (name: string): string => {
  if (!/^[a-z_][a-z0-9_]{0,62}$/.test(name)) throw new Error(`unsafe database name ${name}`);
  return `"${name}"`;
};

export const migrationFiles = (): string[] =>
  readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort().map((f) => join(MIGRATIONS_DIR, f));

/** Recreates the template DB: shim + pgTAP + all migrations, in filename order. */
export const buildTemplate = async (): Promise<void> => {
  installPgtap();
  await withClient('postgres', async (c) => {
    await c.query(`update pg_database set datistemplate = false where datname = '${TEMPLATE_DB}'`);
    await c.query(`drop database if exists ${quoteIdent(TEMPLATE_DB)} with (force)`);
    await c.query(`create database ${quoteIdent(TEMPLATE_DB)}`);
  });
  await withClient(TEMPLATE_DB, async (c) => {
    await c.query(readFileSync(SHIM, 'utf8'));
    await c.query('create extension if not exists pgtap with schema extensions');
    for (const file of migrationFiles()) {
      try {
        await c.query(readFileSync(file, 'utf8'));
      } catch (error) {
        throw new Error(`migration ${file} failed: ${(error as Error).message}`, { cause: error });
      }
    }
  });
  await withClient('postgres', (c) => c.query(`update pg_database set datistemplate = true where datname = '${TEMPLATE_DB}'`));
};

/** Creates a fresh database cloned from the template. */
export const createTestDb = async (name: string): Promise<string> => {
  await withClient('postgres', async (c) => {
    await c.query(`drop database if exists ${quoteIdent(name)} with (force)`);
    await c.query(`create database ${quoteIdent(name)} template ${quoteIdent(TEMPLATE_DB)}`);
  });
  return connectionString(name);
};

export const dropTestDb = async (name: string): Promise<void> => {
  await withClient('postgres', (c) => c.query(`drop database if exists ${quoteIdent(name)} with (force)`));
};

export const isClusterUp = async (): Promise<boolean> => {
  try {
    await withClient('postgres', (c) => c.query('select 1'));
    return true;
  } catch {
    return false;
  }
};
