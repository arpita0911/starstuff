// npm run content:import -- --pack <id> [--dry-run] [--db-url postgres://...] [--remote --confirm]
//
// Imports one reviewed, immutable content pack atomically through the service-only
// public.import_pack RPC. Before sending anything it re-runs the full Stage 0 validators
// (content:validate and content:media), so only fully validated packs are ever imported.
// Re-importing an identical pack is a no-op; changed content or reused IDs are refused by SQL.
//
// Targets (never implicit production):
//   --db-url URL    direct PostgreSQL (local embedded/Docker DB; runs as service_role)
//   default         SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY from .env.local / env
//   non-localhost   requires --remote --confirm
// Hosted extension packs: deploy the static media (public/astro) BEFORE importing, because new
// questions can be scheduled for the next unassigned day immediately after import.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';
import { manifestSchema, canonicalJson } from '../supabase/functions/_shared/domain/schemas.ts';
import { GAME_IDS, type ContentRecord } from '../supabase/functions/_shared/domain/types.ts';
import { DICTIONARY_VERSION } from '../supabase/functions/_shared/domain/wordlist.generated.ts';
import { createServiceClient, supabaseRpc } from '../supabase/functions/_shared/supabase.ts';
import { argString, gameFile, packDir, parseArgs, readJson, ROOT, sha256 } from './lib/content.ts';
import { assertTargetAllowed, loadLocalEnv, requireVar } from './lib/admin-env.ts';

export type ImportRecord = {
  id: string;
  game: string;
  difficulty: string;
  topic: string;
  payload: ContentRecord;
  content_hash: string;
};

/** Builds the import payload: the manifest and every record with its canonical SHA-256. */
export function buildPackPayload(pack: string): { manifest: Record<string, unknown>; records: ImportRecord[] } {
  const manifest = manifestSchema.parse(readJson(join(packDir(pack), 'manifest.json')));
  if (manifest.id !== pack) throw new Error(`manifest id ${manifest.id} does not match --pack ${pack}`);
  if (manifest.status !== 'reviewed') throw new Error('only reviewed packs can be imported');
  if (manifest.dictionaryVersion !== DICTIONARY_VERSION) {
    throw new Error(`pack dictionary ${manifest.dictionaryVersion} is not the frozen ${DICTIONARY_VERSION}`);
  }
  const records: ImportRecord[] = [];
  for (const game of GAME_IDS) {
    const file = gameFile(pack, game);
    const list = existsSync(file) ? readJson<ContentRecord[]>(file) : [];
    for (const r of list) {
      records.push({ id: r.id, game: r.gameId, difficulty: r.difficulty, topic: r.topic, payload: r, content_hash: sha256(canonicalJson(r)) });
    }
  }
  return { manifest, records };
}

function runValidator(script: string, pack: string): void {
  const tsx = join(ROOT, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  const res = spawnSync(process.execPath, [tsx, join(ROOT, 'scripts', script), '--pack', pack], { cwd: ROOT, stdio: 'inherit' });
  if (res.status !== 0) throw new Error(`${script} failed for pack ${pack}; nothing was imported`);
}

async function importViaPg(dbUrl: string, manifest: unknown, records: ImportRecord[]): Promise<unknown> {
  const client = new pg.Client({ connectionString: dbUrl });
  await client.connect();
  try {
    await client.query('begin');
    await client.query('set local role service_role');
    const res = await client.query('select public.import_pack($1::jsonb, $2::jsonb) as r', [JSON.stringify(manifest), JSON.stringify(records)]);
    // Separate statement: a stable function in the same SELECT would see the pre-import snapshot.
    const status = await client.query('select public.content_status() as s');
    await client.query('commit');
    return { result: res.rows[0]?.r, contentStatus: status.rows[0]?.s };
  } catch (e) {
    await client.query('rollback').catch(() => undefined);
    throw e;
  } finally {
    await client.end();
  }
}

async function importViaSupabase(manifest: unknown, records: ImportRecord[]): Promise<unknown> {
  const client = createServiceClient(requireVar('SUPABASE_URL'), requireVar('SUPABASE_SERVICE_ROLE_KEY'));
  const rpc = supabaseRpc(client);
  const result = await rpc('import_pack', { p_manifest: manifest, p_records: records });
  return { result, contentStatus: await rpc('content_status', {}) };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const pack = argString(args, 'pack');
  if (!pack) throw new Error('--pack is required');
  loadLocalEnv();
  const dbUrl = argString(args, 'db-url');
  if (args['dry-run'] !== true) assertTargetAllowed(dbUrl ?? requireVar('SUPABASE_URL'), args);

  runValidator('validate-content.ts', pack);
  runValidator('check-media.ts', pack);
  const { manifest, records } = buildPackPayload(pack);
  const perGame = Object.fromEntries(GAME_IDS.map((g) => [g, records.filter((r) => r.game === g).length]));
  console.log(`pack ${pack}: ${records.length} validated records ${JSON.stringify(perGame)}`);
  if (args['dry-run'] === true) {
    console.log('dry run: nothing imported');
    return;
  }
  const out = dbUrl ? await importViaPg(dbUrl, manifest, records) : await importViaSupabase(manifest, records);
  console.log(JSON.stringify(out, null, 2));
}

const invokedDirectly = process.argv[1] && /import-pack\.ts$/.test(process.argv[1]);
if (invokedDirectly) {
  main().catch((e: unknown) => {
    console.error(`ERROR: ${(e as Error).message}`);
    process.exitCode = 1;
  });
}
