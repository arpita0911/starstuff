// npm run content:audit -- --pack initial-v1
// Writes content/audit-summary.json (machine-readable counts, hashes, duplicate candidates)
// and refreshes the generated section of docs/CONTENT_AUDIT.md. Hand-written semantic review
// sections outside the generated markers are preserved verbatim; nothing is signed off here.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { answerWords } from '../supabase/functions/_shared/domain/normalize.ts';
import { GAME_IDS, TOPICS, type ContentRecord, type GameId } from '../supabase/functions/_shared/domain/types.ts';
import {
  ROOT,
  argString,
  batchFile,
  countDifficulties,
  gameFile,
  parseArgs,
  readJson,
  sha256File,
  writeAtomic,
  writeJsonAtomic,
} from './lib/content.ts';
import { loadProgress, saveProgress } from './lib/progress.ts';
import { declaredBatches, loadTargets, packIds } from './lib/targets.ts';
import { crossRecordFindings, type DuplicateCandidate } from './lib/validate.ts';

const BEGIN = '<!-- AUTO-GENERATED:BEGIN (npm run content:audit) -->';
const END = '<!-- AUTO-GENERATED:END -->';

/** All drafted batches of a game across every declared pack (the game's whole content pool). */
function loadGameRecords(game: GameId): ContentRecord[] {
  const recs: ContentRecord[] = [];
  for (const { pack, batch } of declaredBatches(game)) {
    const bf = batchFile(pack, game, batch);
    if (existsSync(bf)) recs.push(...readJson<ContentRecord[]>(bf));
  }
  return recs;
}

function countLines(path: string): number {
  return existsSync(path) ? readFileSync(path, 'utf8').split('\n').filter((l) => l.trim()).length : 0;
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  const pack = argString(args, 'pack');
  if (!pack) throw new Error('--pack is required');
  const progress = loadProgress();
  const targets = loadTargets();
  const manifestPath = join(ROOT, 'content', 'packs', pack, 'manifest.json');
  const manifest = existsSync(manifestPath) ? readJson<{ status: string }>(manifestPath) : null;
  const summary: Record<string, unknown> = { pack, generatedAt: new Date().toISOString(), games: {} };
  const md: string[] = [];
  md.push(`Generated ${summary.generatedAt as string} for pack \`${pack}\`.`, '');
  md.push(
    `Pack target (content/content-targets.json) and eventual per-game target. Manifest status: \`${manifest?.status ?? 'missing'}\`.`,
    '',
    '| Game | Drafted records | Easy | Medium | Hard | Passed batches | In this pack | Pack file | Eventual target | Status vs eventual | Pack file SHA-256 |',
    '|---|---:|---:|---:|---:|---:|---:|---|---:|---|---|',
  );
  let packReady = manifest?.status === 'reviewed';
  let packTotal = 0;
  let eventualTotal = 0;
  let drafted = 0;

  const dupSections: string[] = [];
  for (const g of GAME_IDS) {
    const records = loadGameRecords(g);
    const inPack = packIds(pack, g).length;
    packTotal += inPack;
    eventualTotal += targets.eventualTotals[g];
    const p = progress.games[g];
    const q = countDifficulties(records);
    const topics = Object.fromEntries(TOPICS.map((t) => [t, records.filter((r) => r.topic === t).length]).filter(([, n]) => (n as number) > 0));
    const passed = p.batches.filter((b) => b.validation.result === 'passed').length;
    drafted += p.passedRecords;
    const finalPath = gameFile(pack, g);
    const finalSha = existsSync(finalPath) ? sha256File(finalPath) : null;
    const packFileOk = !!finalSha && p.packFiles[pack]?.sha256 === finalSha && p.packFiles[pack]?.count === inPack;
    if (!packFileOk) packReady = false;
    let dups: DuplicateCandidate[] = [];
    if (records.length) dups = crossRecordFindings(g, records, []).dups;
    const entry: Record<string, unknown> = {
      status: p.status,
      records: records.length,
      packRecords: inPack,
      packFileValidated: packFileOk,
      eventualTotal: targets.eventualTotals[g],
      difficulty: q,
      topics,
      passedBatches: passed,
      batchHashes: p.batches.map((b) => ({ batch: b.batch, sha256: b.sha256, result: b.validation.result })),
      finalSha256: finalSha,
      remainingIds: p.remainingIds,
      duplicateCandidates: dups,
      sourcesCited: new Set(records.flatMap((r) => r.review.sources.map((s) => s.url))).size,
    };
    if (g === 'cosmic_mystery' && records.length) {
      const wc = { one: 0, two: 0, other: 0 };
      for (const r of records) {
        if (r.gameId !== 'cosmic_mystery') continue;
        const n = answerWords(r.canonicalAnswer).length;
        if (n === 1) wc.one++;
        else if (n === 2) wc.two++;
        else wc.other++;
      }
      entry.answerWordCounts = wc;
    }
    (summary.games as Record<string, unknown>)[g] = entry;
    md.push(
      `| ${g} | ${records.length} | ${q.easy} | ${q.medium} | ${q.hard} | ${passed}/${targets.eventualTotals[g] / 20} | ${inPack} | ${packFileOk ? 'validated' : finalSha ? 'stale or failed' : 'not assembled'} | ${targets.eventualTotals[g]} | ${p.status} | ${finalSha ? `\`${finalSha.slice(0, 16)}…\`` : '—'} |`,
    );
    if (records.length) {
      const topicLine = Object.entries(topics).map(([t, n]) => `${t} ${n}`).join(', ');
      dupSections.push(`### ${g}`, '', `Topics: ${topicLine}.`, '');
      if (entry.answerWordCounts) {
        const wc = entry.answerWordCounts as { one: number; two: number; other: number };
        dupSections.push(`Answer word counts: one-word ${wc.one}, two-word ${wc.two}, other ${wc.other}.`, '');
      }
      dupSections.push(`Mechanical near-duplicate candidates (token Jaccard; for semantic review): ${dups.length}.`, '');
      for (const d of dups.slice(0, 40)) dupSections.push(`- ${d.kind}: ${d.a} ~ ${d.b} (${d.similarity})`);
      if (dups.length) dupSections.push('');
    }
  }
  const readiness = {
    engineering: {
      pack,
      ready: packReady,
      records: packTotal,
      rule: 'Every game file in the pack assembled from passed batches, validated against its declared counts, media and dictionary gates passed, manifest reviewed.',
    },
    fullBank: {
      ready: drafted >= eventualTotal,
      records: drafted,
      target: eventualTotal,
      rule: 'Every game reaches its eventual target in content/content-targets.json.',
    },
  };
  summary.readiness = readiness;
  progress.readiness = readiness;
  saveProgress(progress);
  md.push(
    '',
    `Engineering readiness (pack \`${pack}\`, ${packTotal} records): **${packReady ? 'READY' : 'NOT READY'}**. Full question bank: **${drafted}/${eventualTotal}** (${drafted >= eventualTotal ? 'complete' : 'incomplete'}).`,
  );
  const ledger = join(ROOT, 'content', 'evidence', 'source-ledger.jsonl');
  const assets = join(ROOT, 'content', 'evidence', 'asset-ledger.jsonl');
  summary.ledgers = { sourceLedgerEntries: countLines(ledger), assetLedgerEntries: countLines(assets) };
  md.push('', `Source ledger entries: ${countLines(ledger)}. Asset ledger entries: ${countLines(assets)}.`, '', ...dupSections);

  writeJsonAtomic(join(ROOT, 'content', 'audit-summary.json'), summary);
  const auditPath = join(ROOT, 'docs', 'CONTENT_AUDIT.md');
  const block = `${BEGIN}\n${md.join('\n').trimEnd()}\n${END}`;
  let doc = existsSync(auditPath) ? readFileSync(auditPath, 'utf8') : '# Content audit\n\n## Generated summary\n\n';
  if (doc.includes(BEGIN) && doc.includes(END)) {
    doc = doc.slice(0, doc.indexOf(BEGIN)) + block + doc.slice(doc.indexOf(END) + END.length);
  } else {
    doc = `${doc.trimEnd()}\n\n${block}\n`;
  }
  writeAtomic(auditPath, doc.endsWith('\n') ? doc : `${doc}\n`);
  console.log(`Audit written: content/audit-summary.json and docs/CONTENT_AUDIT.md`);
}

try {
  main();
} catch (e) {
  console.error(`ERROR: ${(e as Error).message}`);
  process.exitCode = 1;
}
