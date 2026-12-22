// npm run db:local — runs the Docker-free local PostgreSQL 17 (embedded, 127.0.0.1 only) with the
// test-only Supabase shim and all migrations in a database named `starstuff_dev`, then stays up
// until Ctrl+C. Use it to try the real content import without Docker:
//   npm run content:import -- --pack initial-v1 --db-url postgres://postgres:local-test-only@127.0.0.1:54339/starstuff_dev
// It has no Auth/PostgREST/Edge runtime; for the full stack use `npm run supabase:start` (Docker).
// --reset recreates starstuff_dev from the freshly migrated template (destroys local dev data).
import { buildTemplate, connectionString, createTestDb, startCluster, stopCluster, withClient } from './local-db.ts';

const DB = 'starstuff_dev';

async function main(): Promise<void> {
  await startCluster();
  await buildTemplate();
  const exists = await withClient('postgres', async (c) => (await c.query('select 1 from pg_database where datname = $1', [DB])).rowCount === 1);
  if (!exists || process.argv.includes('--reset')) await createTestDb(DB);
  console.log(`local database ready: ${connectionString(DB)}`);
  console.log('press Ctrl+C to stop');
  const stop = async (): Promise<void> => {
    await stopCluster();
    process.exit(0);
  };
  process.on('SIGINT', () => void stop());
  process.on('SIGTERM', () => void stop());
  setInterval(() => undefined, 1 << 30);
}

main().catch(async (e: unknown) => {
  console.error(`ERROR: ${(e as Error).message}`);
  await stopCluster();
  process.exitCode = 1;
});
