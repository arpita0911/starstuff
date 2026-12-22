// npm run content:validate -- --pack initial-v1 [--game <gameId> [--batch N]] [--mark-reviewed]
//
// --game --batch : one 20-record draft batch + collisions with every other passed batch of the game
//                  (all packs), so extension batches cannot duplicate earlier content.
// --game         : the pack's assembled game array, with the IDs/quotas the pack declares in
//                  content/content-targets.json (games may hold different counts).
// (no --game)    : the whole pack: manifest counts = declared batches, five arrays, media and
//                  dictionary. --mark-reviewed sets manifest status "reviewed" only if all pass.
// Mechanical checks only; semantic review is recorded separately in review fields and the audit.
import { existsSync } from 'node:fs';
import { manifestSchema } from '../supabase/functions/_shared/domain/schemas.ts';
import { GAME_IDS, type ContentRecord, type GameId } from '../supabase/functions/_shared/domain/types.ts';
import {
  argString,
  batchFile,
  countDifficulties,
  gameFile,
  packDir,
  parseArgs,
  parseBatch,
  parseGame,
  readJson,
  sha256File,
  writeJsonAtomic,
} from './lib/content.ts';
import { mediaFindings } from './lib/media.ts';
import { batchPassed, loadProgress, rangeLabel, recordBatch, saveProgress } from './lib/progress.ts';
import { crossGameFindings, validateBatch, validateGame, type Finding, type GameExpectation, type ValidationReport } from './lib/validate.ts';
import { declaredBatches, maxBatch, packBatches, packForBatch, packIds, packQuota } from './lib/targets.ts';
import { join } from 'node:path';

function print(report: ValidationReport, label: string): void {
  const show = (f: Finding) => `  ${f.level.toUpperCase()}${f.id ? ` ${f.id}` : ''}: ${f.message}`;
  for (const e of report.errors.slice(0, 200)) console.error(show(e));
  if (report.errors.length > 200) console.error(`  ... ${report.errors.length - 200} more errors`);
  for (const w of report.warnings) console.warn(show(w));
  if (report.duplicateCandidates.length) {
    console.log(`  Near-duplicate candidates for semantic review (${report.duplicateCandidates.length}):`);
    for (const d of report.duplicateCandidates.slice(0, 50)) console.log(`    ${d.kind}: ${d.a} ~ ${d.b} (${d.similarity})`);
  }
  const ok = report.errors.length === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}: ${report.errors.length} errors, ${report.warnings.length} warnings`);
}

/** Every passed batch of the other games (all packs), for cross-game duplicate checks. */
function otherGamesPassed(game: GameId): ContentRecord[] {
  const progress = loadProgress();
  const out: ContentRecord[] = [];
  for (const g of GAME_IDS) {
    if (g === game) continue;
    for (const { pack, batch } of declaredBatches(g)) {
      const f = batchFile(pack, g, batch);
      if (existsSync(f) && batchPassed(progress, g, batch, sha256File(f))) out.push(...readJson<ContentRecord[]>(f));
    }
  }
  return out;
}

export function expectationFor(pack: string, game: GameId): GameExpectation {
  return { ids: packIds(pack, game), quota: packQuota(pack, game), batches: packBatches(pack, game) };
}

export function runBatch(pack: string, game: GameId, batch: number, record = true): boolean {
  const file = batchFile(pack, game, batch);
  if (!existsSync(file)) {
    console.error(`Missing batch file ${file}`);
    return false;
  }
  if (batch > maxBatch(game)) throw new Error(`${game} batch ${batch} is beyond the eventual target (${maxBatch(game)} batches)`);
  const owner = packForBatch(game, batch);
  if (owner !== pack) {
    throw new Error(`${game} batch ${batch} is ${owner ? `declared in pack ${owner}` : 'not declared in any pack'}; add it to content/content-targets.json first`);
  }
  const progress = loadProgress();
  const prior: ContentRecord[] = [];
  for (const { pack: p, batch: b } of declaredBatches(game)) {
    if (b === batch) continue;
    const f = batchFile(p, game, b);
    if (existsSync(f) && batchPassed(progress, game, b, sha256File(f))) prior.push(...readJson<ContentRecord[]>(f));
  }
  const records = readJson<unknown[]>(file);
  const report = validateBatch(game, batch, records, prior);
  if (report.errors.length === 0 && Array.isArray(records)) {
    // Cross-game: no recycled facts, near-duplicate facts/stems flagged for review.
    const xg = crossGameFindings(records as ContentRecord[], otherGamesPassed(game));
    report.errors.push(...xg.findings);
    report.duplicateCandidates.push(...xg.dups);
  }
  print(report, `${game} batch ${batch} (${rangeLabel(game, batch)}), checked against ${prior.length} previously passed records`);
  const ok = report.errors.length === 0;
  if (record) {
    recordBatch(progress, game, {
      batch,
      pack,
      range: rangeLabel(game, batch),
      count: Array.isArray(records) ? records.length : 0,
      quotas: Array.isArray(records) ? countDifficulties(records as ContentRecord[]) : { easy: 0, medium: 0, hard: 0 },
      sha256: sha256File(file),
      validation: {
        result: ok ? 'passed' : 'failed',
        checkedAt: new Date().toISOString(),
        errors: report.errors.length,
        warnings: report.warnings.length,
      },
    });
    saveProgress(progress);
  }
  return ok;
}

export function runGame(pack: string, game: GameId): boolean {
  const file = gameFile(pack, game);
  if (!existsSync(file)) {
    console.error(`Missing assembled game file ${file}; run content:assemble first.`);
    return false;
  }
  const records = readJson<unknown[]>(file);
  const report = validateGame(game, records, otherGamesPassed(game), expectationFor(pack, game));
  print(report, `${game} (${file})`);
  const ok = report.errors.length === 0;
  const progress = loadProgress();
  const g = progress.games[game];
  if (ok) {
    g.packFiles[pack] = {
      file: `content/packs/${pack}/${file.split(/[\\/]/).pop()}`,
      count: (records as ContentRecord[]).length,
      quotas: countDifficulties(records as ContentRecord[]),
      sha256: sha256File(file),
      validatedAt: new Date().toISOString(),
    };
  } else {
    delete g.packFiles[pack];
  }
  saveProgress(progress);
  return ok;
}

async function runPack(pack: string, markReviewed: boolean): Promise<boolean> {
  let ok = true;
  const mf = join(packDir(pack), 'manifest.json');
  if (!existsSync(mf)) {
    console.error('Missing manifest.json');
    return false;
  }
  const manifest = manifestSchema.safeParse(readJson(mf));
  if (!manifest.success) {
    console.error(`manifest.json invalid: ${manifest.error.issues.map((i) => i.message).join('; ')}`);
    ok = false;
  } else {
    if (manifest.data.id !== pack) {
      console.error(`FAIL manifest id ${manifest.data.id} != ${pack}`);
      ok = false;
    }
    if (manifest.data.status !== 'reviewed' && !markReviewed) {
      console.error('FAIL manifest status must be "reviewed" (use --mark-reviewed once every gate passes)');
      ok = false;
    }
    for (const g of GAME_IDS) {
      const q = manifest.data.games[g];
      const want = packQuota(pack, g);
      if (q.easy !== want.easy || q.medium !== want.medium || q.hard !== want.hard) {
        console.error(`FAIL manifest counts for ${g} (${q.easy}/${q.medium}/${q.hard}) != declared batches (${want.easy}/${want.medium}/${want.hard})`);
        ok = false;
      }
    }
  }
  const all: Record<string, ContentRecord[]> = {};
  for (const g of GAME_IDS) {
    const f = gameFile(pack, g);
    if (!existsSync(f)) {
      console.error(`FAIL missing ${f}`);
      ok = false;
      continue;
    }
    all[g] = readJson<ContentRecord[]>(f);
  }
  for (const g of GAME_IDS) {
    if (!all[g]) continue;
    const others = GAME_IDS.filter((o) => o !== g).flatMap((o) => all[o] ?? []);
    const report = validateGame(g, all[g]!, others, expectationFor(pack, g));
    print(report, g);
    if (report.errors.length) ok = false;
  }
  if (all.name_that_space) {
    const media = await mediaFindings(all.name_that_space);
    for (const f of media) console.error(`  ERROR ${f.id ?? ''}: ${f.message}`);
    console.log(`${media.length ? 'FAIL' : 'PASS'} media: ${media.length} errors`);
    if (media.length) ok = false;
  }
  if (ok && markReviewed && manifest.success && manifest.data.status !== 'reviewed') {
    writeJsonAtomic(mf, { ...manifest.data, status: 'reviewed' });
    console.log(`Manifest ${pack} marked reviewed.`);
  }
  console.log(`${ok ? 'PASS' : 'FAIL'} pack ${pack}`);
  return ok;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const pack = argString(args, 'pack');
  if (!pack) throw new Error('--pack is required');
  const game = parseGame(argString(args, 'game'));
  const batch = parseBatch(argString(args, 'batch'));
  if (batch !== undefined && !game) throw new Error('--batch requires --game');
  let ok: boolean;
  if (game && batch !== undefined) ok = runBatch(pack, game, batch);
  else if (game) ok = runGame(pack, game);
  else ok = await runPack(pack, args['mark-reviewed'] === true);
  process.exitCode = ok ? 0 : 1;
}

const invokedDirectly = process.argv[1] && /validate-content\.ts$/.test(process.argv[1]);
if (invokedDirectly) {
  main().catch((e: unknown) => {
    console.error(`ERROR: ${(e as Error).message}`);
    process.exitCode = 1;
  });
}
