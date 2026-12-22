// Research helper (Stage 0): expands a compact authoring file for Name That Space, Fact or Fiction,
// Event Horizon (space_trivia) or Starspell into full schema records in the pack's draft batch.
//
//   content/drafts/<pack>/<game-stem>/work/authoring/batch-NN.ts  ->  .../<game-stem>/batch-NN.json
//
// Evidence discipline is the same as build-mystery-batch.ts: every evidence item names a fetched
// source key, a section, original paraphrased claims and anchor phrases that MUST occur in the
// cached page text. Source keys resolve in this game's work/sources.json first, then in the
// shared registries listed in SHARED_DIRS (sources already fetched for earlier games).
//
// Name That Space: mechanical image fields (path, width, height, sha256, bytes, modifications)
// are produced only by `npm run content:prepare-media`. They are carried over from the existing
// batch file on rebuild; --pre-media writes placeholders that prepare-media then replaces.
//
// Usage: npx tsx scripts/research/build-batch.ts --game <gameId> --batch N [--pack initial-v1] [--write] [--quiet] [--pre-media]
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { contentRecordSchemas } from '../../supabase/functions/_shared/domain/schemas.ts';
import {
  GAME_FILE_STEMS,
  type ContentRecord,
  type Difficulty,
  type Evidence,
  type FactOrFiction,
  type GameId,
  type NameThatSpace,
  type OptionId,
  type SpaceTrivia,
  type Starspell,
  type Topic,
} from '../../supabase/functions/_shared/domain/types.ts';
import { ROOT, batchFile, batchIds, draftDir, parseArgs, argString, parseGame, readJson, todayIso, writeAtomic, writeJsonAtomic } from '../lib/content.ts';
import { declaredBatches, packForBatch } from '../lib/targets.ts';
import { findAnchor } from './build-mystery-batch.ts';
import type { SourceEntry } from './fetch-source.ts';

export type DraftEvidence = { s: string; sec: string; claims: string[]; q: string[] };

type Base = {
  id: string;
  d: Difficulty;
  t: Topic;
  label: string;
  ex: string;
  f: string;
  why: string;
  notes: string;
  ev: DraftEvidence[];
};
type Choice4 = [string, string, string, string];
type Rationales = Record<OptionId, string>;

export type NtsDraft = Base & {
  prompt: string;
  opts: Choice4;
  ans: OptionId;
  rat: Rationales;
  img: { alt: string; revealedAlt: string; credit: string; sourcePage: string; license: string; licenseUrl: string };
};
export type FofDraft = Base & { st: string; tf: boolean; corr: string | null };
export type EtDraft = Base & { prompt: string; opts: Choice4; ans: OptionId; rat: Rationales; calc: boolean };
export type SsDraft = Base & { word: string };

/** Registries consulted after the game's own (earlier games' fetched sources). */
const SHARED_DIRS = ['cosmic-mystery', 'name-that-space', 'fact-or-fiction', 'space-trivia', 'starspell'];

const workDirFor = (pack: string, stem: string) => join(ROOT, 'content', 'drafts', pack, stem, 'work');

type Resolved = { entry: SourceEntry; text: string; title?: string; publisher?: string };

function resolver(pack: string, game: GameId): (key: string) => Resolved | undefined {
  const own = GAME_FILE_STEMS[game];
  const dirs = [own, ...SHARED_DIRS.filter((d) => d !== own)];
  const packs = [pack, 'initial-v1'].filter((p, i, a) => a.indexOf(p) === i);
  const regs: { dir: string; reg: Record<string, SourceEntry>; over: Record<string, { title?: string; publisher?: string }> }[] = [];
  for (const p of packs) {
    for (const d of dirs) {
      const w = workDirFor(p, d);
      const rf = join(w, 'sources.json');
      if (!existsSync(rf)) continue;
      const of = join(w, 'source-overrides.json');
      regs.push({ dir: w, reg: readJson(rf), over: existsSync(of) ? readJson(of) : {} });
    }
  }
  return (key) => {
    for (const r of regs) {
      const entry = r.reg[key];
      if (!entry) continue;
      const cf = join(r.dir, 'cache', `${key}.txt`);
      const text = existsSync(cf) ? readFileSync(cf, 'utf8') : '';
      return { entry, text, ...r.over[key] };
    }
    return undefined;
  };
}

function buildEvidence(ev: DraftEvidence[], resolve: (k: string) => Resolved | undefined, problems: string[], snippets: string[], reviewedOn: string): Evidence[] {
  return ev.map((e) => {
    const r = resolve(e.s);
    if (!r) {
      problems.push(`unknown source key ${e.s}`);
      return { title: 'missing', publisher: 'missing', url: 'https://invalid.example/missing', accessedOn: reviewedOn, section: e.sec, supportedClaims: e.claims };
    }
    if (!r.text) problems.push(`no cached text for ${e.s}`);
    if (e.q.length === 0) problems.push(`evidence ${e.s} has no anchor phrases`);
    for (const q of e.q) {
      const hit = findAnchor(r.text, q);
      if (!hit) problems.push(`anchor not found in ${e.s}: "${q}"`);
      else snippets.push(`  [${e.s}] …${hit}…`);
    }
    return {
      title: r.title ?? r.entry.title,
      publisher: r.publisher ?? r.entry.publisher,
      url: r.entry.finalUrl,
      accessedOn: r.entry.accessedOn,
      section: e.sec,
      supportedClaims: e.claims,
    };
  });
}

const PLACEHOLDER_SHA = '0'.repeat(64);

function buildRecord(
  game: GameId,
  d: Base,
  sources: Evidence[],
  reviewedOn: string,
  prev: ContentRecord | undefined,
): ContentRecord {
  const common = {
    id: d.id,
    version: 1 as const,
    difficulty: d.d,
    topic: d.t,
    answerLabel: d.label,
    explanation: d.ex,
    fact: d.f,
    review: { status: 'reviewed' as const, reviewedOn, difficultyRationale: d.why, sources, notes: d.notes },
  };
  const options = (o: Choice4) => (['a', 'b', 'c', 'd'] as const).map((id, i) => ({ id, text: o[i]! })) as NameThatSpace['options'];
  switch (game) {
    case 'name_that_space': {
      const n = d as NtsDraft;
      const p = prev?.gameId === 'name_that_space' && prev.image.sourcePage === n.img.sourcePage ? prev.image : undefined;
      const rec: NameThatSpace = {
        ...common,
        gameId: 'name_that_space',
        prompt: n.prompt,
        options: options(n.opts),
        correctOptionId: n.ans,
        distractorRationales: n.rat,
        image: {
          path: p?.path ?? `/astro/${n.id}-00000000.webp`,
          alt: n.img.alt,
          revealedAlt: n.img.revealedAlt,
          width: p?.width ?? 1,
          height: p?.height ?? 1,
          credit: n.img.credit,
          sourcePage: n.img.sourcePage,
          license: n.img.license,
          licenseUrl: n.img.licenseUrl,
          sha256: p?.sha256 ?? PLACEHOLDER_SHA,
          bytes: p?.bytes ?? 1,
          modifications: p?.modifications ?? 'pending media preparation',
        },
      };
      return rec;
    }
    case 'fact_or_fiction': {
      const f = d as FofDraft;
      const rec: FactOrFiction = { ...common, gameId: 'fact_or_fiction', statement: f.st, isTrue: f.tf, correctedStatement: f.corr };
      return rec;
    }
    case 'space_trivia': {
      const t = d as EtDraft;
      const rec: SpaceTrivia = {
        ...common,
        gameId: 'space_trivia',
        prompt: t.prompt,
        options: options(t.opts),
        correctOptionId: t.ans,
        distractorRationales: t.rat,
        calculation: t.calc,
      };
      return rec;
    }
    case 'starspell': {
      const s = d as SsDraft;
      const rec: Starspell = { ...common, gameId: 'starspell', word: s.word, dictionaryVersion: 'guesses-v1' };
      return rec;
    }
    default:
      throw new Error(`build-batch does not handle ${game}; use build-mystery-batch.ts`);
  }
}

/** Rebuild this game's lines in source-ledger.jsonl from every built batch (deduplicated by URL + section). */
export function rebuildLedger(game: GameId): number {
  const ledger = join(ROOT, 'content', 'evidence', 'source-ledger.jsonl');
  const keep = existsSync(ledger) ? readFileSync(ledger, 'utf8').split('\n').filter((l) => l.trim() && (JSON.parse(l) as { game?: string }).game !== game) : [];
  type Entry = { game: string; url: string; title: string; publisher: string; accessedOn: string; section: string; claimIds: string[]; notes: string[] };
  const map = new Map<string, Entry>();
  for (const { pack, batch } of declaredBatches(game)) {
    const f = batchFile(pack, game, batch);
    if (!existsSync(f)) continue;
    for (const r of readJson<ContentRecord[]>(f)) {
      r.review.sources.forEach((s, si) => {
        const k = `${s.url}#${s.section}`;
        const e = map.get(k) ?? { game, url: s.url, title: s.title, publisher: s.publisher, accessedOn: s.accessedOn, section: s.section, claimIds: [], notes: [] };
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
  const args = parseArgs(process.argv.slice(2));
  const game = parseGame(argString(args, 'game'));
  const batch = Number(argString(args, 'batch'));
  const pack = argString(args, 'pack') ?? 'initial-v1';
  if (!game || game === 'cosmic_mystery') throw new Error('--game must be name_that_space, fact_or_fiction, space_trivia or starspell');
  if (!Number.isInteger(batch) || batch < 1) throw new Error('--batch N required');
  if (packForBatch(game, batch) !== pack) throw new Error(`${game} batch ${batch} is not declared in pack ${pack} (content/content-targets.json)`);
  const write = args.write === true;
  const quiet = args.quiet === true;
  const preMedia = args['pre-media'] === true;

  const stem = GAME_FILE_STEMS[game];
  const authoring = join(draftDir(pack, game), 'work', 'authoring', `batch-${String(batch).padStart(2, '0')}.ts`);
  if (!existsSync(authoring)) throw new Error(`Missing authoring file ${authoring}`);
  const drafts = ((await import(`${pathToFileURL(authoring).href}?t=${Date.now()}`)) as { default: Base[] }).default;
  const out = batchFile(pack, game, batch);
  const prevById = new Map((existsSync(out) ? readJson<ContentRecord[]>(out) : []).map((r) => [r.id, r]));
  const resolve = resolver(pack, game);
  const reviewedOn = todayIso();
  const expectedIds = batchIds(game, batch);
  const records: ContentRecord[] = [];
  let failures = 0;

  drafts.forEach((d, i) => {
    const problems: string[] = [];
    const snippets: string[] = [];
    if (d.id !== expectedIds[i]) problems.push(`expected id ${expectedIds[i]} at position ${i + 1}`);
    const sources = buildEvidence(d.ev, resolve, problems, snippets, reviewedOn);
    const rec = buildRecord(game, d, sources, reviewedOn, prevById.get(d.id));
    const parsed = contentRecordSchemas[game].safeParse(rec);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.join('.');
        const mechanical = /^image\.(path|width|height|sha256|bytes|modifications)$/.test(path);
        if (mechanical && preMedia) continue;
        problems.push(`schema ${path}: ${issue.message}`);
      }
    }
    console.log(`${problems.length ? 'XX' : 'ok'} ${d.id} [${d.d}/${d.t}] ${d.label}`);
    if (!quiet) for (const s of snippets) console.log(s);
    for (const p of problems) console.log(`   !! ${p}`);
    failures += problems.length;
    records.push(rec);
  });
  if (drafts.length !== expectedIds.length) {
    console.log(`   !! ${drafts.length} drafts; a batch needs ${expectedIds.length}`);
    failures++;
  }
  console.log(`${records.length} drafts, ${failures} problems`);
  if (!write) {
    if (failures) process.exitCode = 1;
    return;
  }
  if (failures) {
    console.error('Not written: fix problems first.');
    process.exitCode = 1;
    return;
  }
  writeJsonAtomic(out, records);
  const n = rebuildLedger(game);
  console.log(`Wrote ${stem} batch ${batch} (${records.length} records); source ledger has ${n} ${game} source sections.`);
}

const direct = process.argv[1] && /build-batch\.ts$/.test(process.argv[1]);
if (direct) {
  main().catch((e: unknown) => {
    console.error(`ERROR: ${(e as Error).message}`);
    process.exitCode = 1;
  });
}
