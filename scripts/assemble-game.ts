// npm run content:assemble -- --pack initial-v1 --game <gameId>
// Concatenates the passed draft batches the pack declares for this game (content-targets.json)
// in numeric ID order, writes the pack's game array atomically, then runs game validation.
// Never marks the pack manifest reviewed.
import { existsSync } from 'node:fs';
import type { ContentRecord } from '../supabase/functions/_shared/domain/types.ts';
import {
  argString,
  batchFile,
  gameFile,
  idNumber,
  parseArgs,
  parseGame,
  readJson,
  sha256File,
  writeJsonAtomic,
} from './lib/content.ts';
import { batchPassed, loadProgress } from './lib/progress.ts';
import { packBatches, packIds } from './lib/targets.ts';
import { runGame } from './validate-content.ts';

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  const pack = argString(args, 'pack');
  const game = parseGame(argString(args, 'game'));
  if (!pack || !game) throw new Error('--pack and --game are required');
  const progress = loadProgress();
  const batches = packBatches(pack, game);
  if (batches.length === 0) throw new Error(`pack ${pack} declares no ${game} batches`);
  const records: ContentRecord[] = [];
  const problems: string[] = [];
  for (const b of batches) {
    const f = batchFile(pack, game, b);
    if (!existsSync(f)) {
      problems.push(`batch ${b} missing (${f})`);
      continue;
    }
    if (!batchPassed(progress, game, b, sha256File(f))) {
      problems.push(`batch ${b} has not passed validation in its current form; run content:validate --batch ${b}`);
      continue;
    }
    records.push(...readJson<ContentRecord[]>(f));
  }
  if (problems.length) {
    for (const p of problems) console.error(`  ${p}`);
    throw new Error(`Cannot assemble ${game}: ${problems.length} batch problem(s)`);
  }
  records.sort((a, b) => idNumber(a.id) - idNumber(b.id));
  const expected = packIds(pack, game).length;
  if (records.length !== expected) throw new Error(`Expected ${expected} records, got ${records.length}`);
  const out = gameFile(pack, game);
  writeJsonAtomic(out, records);
  console.log(`Wrote ${records.length} records to ${out}`);
  const ok = runGame(pack, game);
  process.exitCode = ok ? 0 : 1;
}

try {
  main();
} catch (e) {
  console.error(`ERROR: ${(e as Error).message}`);
  process.exitCode = 1;
}
