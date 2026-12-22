// Research helper (Stage 0): expands a compact Cosmic Mystery authoring file
// (work/authoring/batch-NN.ts) into full schema records in content/drafts/.../batch-NN.json.
//
// Evidence discipline: every evidence item names a fetched source key, a page section, original
// paraphrased claims, and one or more anchor phrases (`q`) that MUST occur in the retrieved page
// text (case/whitespace/quote-insensitive). Missing anchors block writing. Matched context is
// printed so the author re-reads the actual passage during semantic review. This proves the
// cited page says it; it is not a substitute for the human-style semantic review pass.
//
// Usage: npx tsx scripts/research/build-mystery-batch.ts --batch N [--write] [--quiet]
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { cosmicMysterySchema } from '../../supabase/functions/_shared/domain/schemas.ts';
import { normalizeAnswer } from '../../supabase/functions/_shared/domain/normalize.ts';
import type { CosmicMystery, Difficulty, Topic } from '../../supabase/functions/_shared/domain/types.ts';
import { ROOT, batchFile, readJson, todayIso, writeAtomic, writeJsonAtomic } from '../lib/content.ts';
import { declaredBatches, maxBatch } from '../lib/targets.ts';
import { cachedText, loadRegistry, workDir } from './fetch-source.ts';

export type DraftEvidence = { s: string; sec: string; claims: string[]; q: string[] };
export type Draft = {
  id: string;
  a: string;
  acc?: string[];
  typo?: string[];
  rej: string[];
  c: [string, string, string];
  ex: string;
  f: string;
  why: string;
  notes: string;
  ev: DraftEvidence[];
  planChange?: string;
};

const GAME_DIR = 'cosmic-mystery';
const W = workDir(GAME_DIR);

type PlanItem = { id: string; target: string; topic: Topic; difficulty: Difficulty };

function loadPlan(): Map<string, PlanItem> {
  const plan = readJson<{ batches: PlanItem[][] }>(join(W, 'topic-plan.json'));
  return new Map(plan.batches.flat().map((p) => [p.id, p]));
}

function loadOverrides(): Record<string, { title?: string; publisher?: string }> {
  const f = join(W, 'source-overrides.json');
  return existsSync(f) ? readJson(f) : {};
}

const squash = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u2018\u2019\u201B\u2032`]/g, "'")
    .replace(/[\u201C\u201D\u2033]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\s+/g, ' ');

export function findAnchor(text: string, anchor: string): string | null {
  const hay = squash(text);
  const needle = squash(anchor).trim();
  const i = hay.indexOf(needle);
  if (i < 0) return null;
  return hay.slice(Math.max(0, i - 90), i + needle.length + 90);
}

async function loadDrafts(batch: number): Promise<Draft[]> {
  const f = join(W, 'authoring', `batch-${String(batch).padStart(2, '0')}.ts`);
  if (!existsSync(f)) throw new Error(`Missing authoring file ${f}`);
  const mod = (await import(`${pathToFileURL(f).href}?t=${Date.now()}`)) as { default: Draft[] };
  return mod.default;
}

export function buildRecord(d: Draft, plan: PlanItem, reviewedOn: string): { record: CosmicMystery; problems: string[]; snippets: string[] } {
  const reg = loadRegistry(GAME_DIR);
  const overrides = loadOverrides();
  const problems: string[] = [];
  const snippets: string[] = [];
  if (normalizeAnswer(d.a) !== normalizeAnswer(plan.target) && !d.planChange) {
    problems.push(`answer "${d.a}" differs from plan target "${plan.target}" without planChange`);
  }
  const sources = d.ev.map((e) => {
    const src = reg[e.s];
    if (!src) {
      problems.push(`unknown source key ${e.s}`);
      return { title: 'missing', publisher: 'missing', url: 'https://invalid.example/missing', accessedOn: reviewedOn, section: e.sec, supportedClaims: e.claims };
    }
    const text = cachedText(GAME_DIR, e.s) ?? '';
    if (!text) problems.push(`no cached text for ${e.s}`);
    for (const q of e.q) {
      const hit = findAnchor(text, q);
      if (!hit) problems.push(`anchor not found in ${e.s}: "${q}"`);
      else snippets.push(`  [${e.s}] …${hit}…`);
    }
    const o = overrides[e.s] ?? {};
    return {
      title: o.title ?? src.title,
      publisher: o.publisher ?? src.publisher,
      url: src.finalUrl,
      accessedOn: src.accessedOn,
      section: e.sec,
      supportedClaims: e.claims,
    };
  });
  const accepted: string[] = [];
  for (const a of [d.a, ...(d.acc ?? [])]) {
    if (!accepted.some((x) => normalizeAnswer(x) === normalizeAnswer(a))) accepted.push(a);
  }
  const notes = d.planChange ? `${d.notes} Plan change: ${d.planChange}` : d.notes;
  const record: CosmicMystery = {
    id: d.id,
    version: 1,
    gameId: 'cosmic_mystery',
    difficulty: plan.difficulty,
    topic: plan.topic,
    answerLabel: d.a,
    explanation: d.ex,
    fact: d.f,
    review: { status: 'reviewed', reviewedOn, difficultyRationale: d.why, sources, notes },
    clues: d.c,
    canonicalAnswer: d.a,
    acceptedAnswers: accepted,
    typoTolerantAliases: d.typo ?? [],
    rejectedAnswers: d.rej,
  };
  return { record, problems, snippets };
}

/** Rebuild this game's lines in source-ledger.jsonl from all built batches (deduplicated by URL + section). */
export function rebuildLedger(): number {
  const ledger = join(ROOT, 'content', 'evidence', 'source-ledger.jsonl');
  const keep = existsSync(ledger)
    ? readFileSync(ledger, 'utf8').split('\n').filter((l) => l.trim() && (JSON.parse(l) as { game?: string }).game !== 'cosmic_mystery')
    : [];
  const map = new Map<string, { game: string; url: string; title: string; publisher: string; accessedOn: string; section: string; claimIds: string[]; notes: string[] }>();
  for (const { pack, batch: b } of declaredBatches('cosmic_mystery')) {
    const f = batchFile(pack, 'cosmic_mystery', b);
    if (!existsSync(f)) continue;
    for (const r of readJson<CosmicMystery[]>(f)) {
      r.review.sources.forEach((s, si) => {
        const k = `${s.url}#${s.section}`;
        const e = map.get(k) ?? { game: 'cosmic_mystery', url: s.url, title: s.title, publisher: s.publisher, accessedOn: s.accessedOn, section: s.section, claimIds: [], notes: [] };
        s.supportedClaims.forEach((c, ci) => {
          e.claimIds.push(`${r.id}.s${si + 1}.c${ci + 1}`);
          e.notes.push(c);
        });
        map.set(k, e);
      });
    }
  }
  const lines = [...keep, ...[...map.values()].sort((a, b) => (a.url + a.section).localeCompare(b.url + b.section)).map((e) => JSON.stringify(e))];
  writeAtomic(ledger, lines.length ? `${lines.join('\n')}\n` : '');
  return map.size;
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const bi = argv.indexOf('--batch');
  const batch = Number(argv[bi + 1]);
  if (bi < 0 || !Number.isInteger(batch) || batch < 1 || batch > maxBatch('cosmic_mystery')) throw new Error(`--batch 1..${maxBatch('cosmic_mystery')} required`);
  const write = argv.includes('--write');
  const quiet = argv.includes('--quiet');
  const plan = loadPlan();
  const drafts = await loadDrafts(batch);
  const reviewedOn = todayIso();
  const records: CosmicMystery[] = [];
  let failures = 0;
  for (const d of drafts) {
    const p = plan.get(d.id);
    if (!p) {
      console.error(`${d.id}: not in plan`);
      failures++;
      continue;
    }
    const { record, problems, snippets } = buildRecord(d, p, reviewedOn);
    const parsed = cosmicMysterySchema.safeParse(record);
    if (!parsed.success) for (const i of parsed.error.issues) problems.push(`schema ${i.path.join('.')}: ${i.message}`);
    console.log(`${problems.length ? 'XX' : 'ok'} ${d.id} [${p.difficulty}/${p.topic}] ${d.a}`);
    if (!quiet) for (const s of snippets) console.log(s);
    for (const pr of problems) console.log(`   !! ${pr}`);
    failures += problems.length;
    records.push(record);
  }
  console.log(`${records.length} drafts, ${failures} problems`);
  if (write) {
    if (failures) {
      console.error('Not written: fix problems first.');
      process.exitCode = 1;
      return;
    }
    writeJsonAtomic(batchFile('initial-v1', 'cosmic_mystery', batch), records);
    const n = rebuildLedger();
    console.log(`Wrote batch ${batch} (${records.length} records); source ledger now has ${n} cosmic_mystery source sections.`);
  } else if (failures) process.exitCode = 1;
}

const direct = process.argv[1] && /build-mystery-batch\.ts$/.test(process.argv[1]);
if (direct) {
  main().catch((e: unknown) => {
    console.error(`ERROR: ${(e as Error).message}`);
    process.exitCode = 1;
  });
}
