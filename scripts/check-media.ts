// npm run content:media -- --pack initial-v1 [--batch N]
// Verifies Name That Space images: file presence, WebP decoding, real dimensions, size limits,
// SHA-256 and hashed path, uniqueness, stripped EXIF and matching media-credits.json entries.
// With --batch checks that draft batch; without it checks the pack's assembled game file.
import { existsSync } from 'node:fs';
import type { ContentRecord } from '../supabase/functions/_shared/domain/types.ts';
import { argString, batchFile, gameFile, parseArgs, parseBatch, readJson } from './lib/content.ts';
import { mediaFindings } from './lib/media.ts';
import { packForBatch, packIds } from './lib/targets.ts';

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const pack = argString(args, 'pack');
  const batch = parseBatch(argString(args, 'batch'));
  if (!pack) throw new Error('--pack is required');
  if (batch !== undefined && packForBatch('name_that_space', batch) !== pack) throw new Error(`name_that_space batch ${batch} is not declared in pack ${pack}`);
  const file = batch !== undefined ? batchFile(pack, 'name_that_space', batch) : gameFile(pack, 'name_that_space');
  if (!existsSync(file)) throw new Error(`Missing ${file}`);
  const records = readJson<ContentRecord[]>(file);
  const expected = batch !== undefined ? 20 : packIds(pack, 'name_that_space').length;
  const findings = await mediaFindings(records);
  if (records.length !== expected) findings.push({ level: 'error', message: `expected ${expected} records, found ${records.length}` });
  for (const f of findings) console.error(`  ERROR${f.id ? ` ${f.id}` : ''}: ${f.message}`);
  console.log(`${findings.length ? 'FAIL' : 'PASS'} media ${batch !== undefined ? `batch ${batch}` : 'all'}: ${records.length} records, ${findings.length} errors`);
  process.exitCode = findings.length ? 1 : 0;
}

main().catch((e: unknown) => {
  console.error(`ERROR: ${(e as Error).message}`);
  process.exitCode = 1;
});
