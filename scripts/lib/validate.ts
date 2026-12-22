// Mechanical content validation shared by validate-content, assemble-game, audit and tests.
// This checks structure, quotas, uniqueness and answer-key safety. It is NOT fact verification.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { contentRecordSchemas } from '../../supabase/functions/_shared/domain/schemas.ts';
import { normalizeAnswer, osaDistance, isFuzzyEligible } from '../../supabase/functions/_shared/domain/normalize.ts';
import type { ContentRecord, DifficultyQuota, GameId } from '../../supabase/functions/_shared/domain/types.ts';
import { BATCH_QUOTA, BATCH_SIZE, ROOT, batchIds, countDifficulties } from './content.ts';
import { batchOfId, calculationDifficulty, fofBatchPattern } from './targets.ts';

export type Finding = { level: 'error' | 'warning'; id?: string; message: string };

export type ValidationReport = { errors: Finding[]; warnings: Finding[]; duplicateCandidates: DuplicateCandidate[] };

export type DuplicateCandidate = { kind: string; a: string; b: string; similarity: number };

const STOPWORDS = new Set(
  'a an the of to in on and or is are was were be been it its this that these those as at by for from with into than then their there they which who whom what when where while can could may might will would has have had not no but so such very more most also about over under between our your his her'.split(
    ' ',
  ),
);

export function tokens(text: string): Set<string> {
  return new Set(
    normalizeAnswer(text)
      .replace(/[^\p{L}\p{N} ]+/gu, ' ')
      .split(' ')
      .filter((w) => w.length > 2 && !STOPWORDS.has(w)),
  );
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

/** The gameplay "stem" of a record, used for duplicate detection. */
export function stemText(r: ContentRecord): string {
  switch (r.gameId) {
    case 'cosmic_mystery':
      return r.clues.join(' ');
    case 'name_that_space':
    case 'space_trivia':
      return r.prompt;
    case 'fact_or_fiction':
      return r.statement;
    case 'starspell':
      return r.word;
  }
}

/** Primary answer key text used for per-game uniqueness. */
export function targetKey(r: ContentRecord): string | null {
  switch (r.gameId) {
    case 'cosmic_mystery':
      return normalizeAnswer(r.canonicalAnswer);
    case 'starspell':
      return r.word;
    case 'name_that_space':
      return `${r.image.sha256}`;
    default:
      return null;
  }
}

function fmtZodPath(path: PropertyKey[]): string {
  return path.map((p) => (typeof p === 'number' ? `[${p}]` : `.${String(p)}`)).join('');
}

/** Validate each record's shape and record-level rules. */
export function shapeFindings(game: GameId, records: unknown[]): Finding[] {
  const out: Finding[] = [];
  const schema = contentRecordSchemas[game];
  records.forEach((rec, i) => {
    const id = typeof rec === 'object' && rec && 'id' in rec ? String((rec as { id: unknown }).id) : `#${i}`;
    if (typeof rec === 'object' && rec && (rec as { gameId?: unknown }).gameId !== game) {
      out.push({ level: 'error', id, message: `gameId must be "${game}"` });
      return;
    }
    const res = schema.safeParse(rec);
    if (!res.success) {
      for (const issue of res.error.issues) {
        out.push({ level: 'error', id, message: `${fmtZodPath(issue.path)}: ${issue.message}`.replace(/^: /, '') });
      }
    }
  });
  return out;
}

function quotaFindings(actual: DifficultyQuota, expected: DifficultyQuota, label: string): Finding[] {
  const out: Finding[] = [];
  for (const k of ['easy', 'medium', 'hard'] as const) {
    if (actual[k] !== expected[k]) {
      out.push({ level: 'error', message: `${label}: ${k} count ${actual[k]} != required ${expected[k]}` });
    }
  }
  return out;
}

/** Exact ID set / order checks. */
export function idFindings(records: ContentRecord[], expectedIds: string[], label: string): Finding[] {
  const out: Finding[] = [];
  const ids = records.map((r) => r.id);
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) out.push({ level: 'error', id, message: `duplicate id in ${label}` });
    seen.add(id);
  }
  const expected = new Set(expectedIds);
  for (const id of ids) if (!expected.has(id)) out.push({ level: 'error', id, message: `unexpected id for ${label}` });
  for (const id of expectedIds) if (!seen.has(id)) out.push({ level: 'error', id, message: `missing id in ${label}` });
  if (records.length !== expectedIds.length) {
    out.push({ level: 'error', message: `${label}: expected ${expectedIds.length} records, found ${records.length}` });
  }
  return out;
}

/**
 * Cross-record checks within one game. `current` are the records under validation;
 * `prior` are already-passed records they must not collide with.
 */
export function crossRecordFindings(
  game: GameId,
  current: ContentRecord[],
  prior: ContentRecord[],
): { findings: Finding[]; dups: DuplicateCandidate[] } {
  const findings: Finding[] = [];
  const dups: DuplicateCandidate[] = [];
  const all = [...prior, ...current];
  const currentIds = new Set(current.map((r) => r.id));

  const exactField = (name: string, get: (r: ContentRecord) => string | null) => {
    const seen = new Map<string, string>();
    for (const r of all) {
      const v = get(r);
      if (v === null) continue;
      const k = normalizeAnswer(v);
      const prev = seen.get(k);
      if (prev && (currentIds.has(r.id) || currentIds.has(prev))) {
        findings.push({ level: 'error', id: r.id, message: `duplicate ${name} with ${prev}` });
      } else if (!prev) seen.set(k, r.id);
    }
  };
  exactField('target', targetKey);
  exactField('fact', (r) => r.fact);
  exactField('explanation', (r) => r.explanation);
  exactField('stem', stemText);

  // Near duplicates (reported for semantic review, not automatic failures).
  const near = (kind: string, get: (r: ContentRecord) => string, threshold: number) => {
    const toks = all.map((r) => [r.id, tokens(get(r))] as const);
    for (let i = 0; i < toks.length; i++) {
      for (let j = i + 1; j < toks.length; j++) {
        const [ia, ta] = toks[i]!;
        const [ib, tb] = toks[j]!;
        if (!currentIds.has(ia) && !currentIds.has(ib)) continue;
        const s = jaccard(ta, tb);
        if (s >= threshold) dups.push({ kind, a: ia, b: ib, similarity: Math.round(s * 100) / 100 });
      }
    }
  };
  near('fact', (r) => r.fact, 0.5);
  near('stem', stemText, 0.5);
  near('explanation', (r) => r.explanation, 0.55);

  if (game === 'cosmic_mystery') {
    const mysteries = all.filter((r) => r.gameId === 'cosmic_mystery');
    const owner = new Map<string, string>();
    for (const r of mysteries) {
      for (const a of r.acceptedAnswers) {
        const k = normalizeAnswer(a);
        const prev = owner.get(k);
        if (prev && prev !== r.id && (currentIds.has(r.id) || currentIds.has(prev))) {
          findings.push({ level: 'error', id: r.id, message: `accepted answer "${k}" also accepted by ${prev}` });
        }
        if (!prev) owner.set(k, r.id);
      }
    }
    // A typo alias must not be one edit away from a different record's accepted answer.
    for (const r of mysteries) {
      for (const t of r.typoTolerantAliases.map(normalizeAnswer)) {
        for (const o of mysteries) {
          if (o.id === r.id || (!currentIds.has(r.id) && !currentIds.has(o.id))) continue;
          for (const a of o.acceptedAnswers.map(normalizeAnswer)) {
            if (isFuzzyEligible(a) && osaDistance(t, a) <= 1) {
              findings.push({ level: 'error', id: r.id, message: `typo alias "${t}" is within one edit of ${o.id}'s answer "${a}"` });
            }
          }
        }
      }
    }
  }
  return { findings, dups };
}

/**
 * Game-specific balance rules. `batches` are the global batch numbers the records cover; the
 * expected totals are the sum of the per-batch rules, so any number of batches validates exactly
 * (one batch = 10 true/10 false, 5 of each option, one calculation; ten batches = 100/100, 50 each, 10).
 */
export function balanceFindings(game: GameId, records: ContentRecord[], batches: number[]): Finding[] {
  const out: Finding[] = [];
  if (game === 'fact_or_fiction') {
    const fof = records.filter((r) => r.gameId === 'fact_or_fiction');
    const count = (d: string, t: boolean) => fof.filter((r) => r.difficulty === d && r.isTrue === t).length;
    const expected: Record<string, [number, number]> = { easy: [0, 0], medium: [0, 0], hard: [0, 0] };
    for (const b of batches) {
      for (const [d, [t, f]] of Object.entries(fofBatchPattern(b))) expected[d] = [expected[d]![0] + t, expected[d]![1] + f];
    }
    for (const [d, [t, f]] of Object.entries(expected)) {
      if (count(d, true) !== t || count(d, false) !== f) {
        out.push({ level: 'error', message: `fact_or_fiction ${d}: true/false ${count(d, true)}/${count(d, false)} != ${t}/${f}` });
      }
    }
    for (const b of batches) {
      const inBatch = fof.filter((r) => batchOfId(r.id) === b);
      const t = inBatch.filter((r) => r.isTrue).length;
      if (inBatch.length === BATCH_SIZE && t !== BATCH_SIZE / 2) out.push({ level: 'error', message: `fact_or_fiction batch ${b}: ${t} true, need 10` });
    }
  }
  if (game === 'space_trivia' || game === 'name_that_space') {
    const per = 5 * batches.length;
    for (const o of ['a', 'b', 'c', 'd'] as const) {
      const n = records.filter((r) => 'correctOptionId' in r && r.correctOptionId === o).length;
      if (n !== per) out.push({ level: 'error', message: `${game}: correct option "${o}" used ${n} times, need ${per}` });
    }
  }
  if (game === 'space_trivia') {
    for (const b of batches) {
      const calc = records.filter((r) => r.gameId === 'space_trivia' && r.calculation && batchOfId(r.id) === b);
      const want = calculationDifficulty(b);
      if (calc.length !== 1 || calc[0]!.difficulty !== want) {
        out.push({
          level: 'error',
          message: `space_trivia batch ${b}: ${calc.length} calculation record(s) (${calc.map((r) => r.difficulty).join(', ') || 'none'}); need exactly 1, ${want}`,
        });
      }
    }
  }
  return out;
}

/** Starspell membership in the frozen (or provisional) dictionary. */
export function dictionaryFindings(records: ContentRecord[], allowProvisional: boolean): Finding[] {
  const out: Finding[] = [];
  const words = records.filter((r) => r.gameId === 'starspell');
  if (words.length === 0) return out;
  const cache = new Map<number, Set<string> | null>();
  for (const r of words) {
    const len = r.word.length;
    if (!cache.has(len)) {
      const f = join(ROOT, 'content', 'wordlists', `guesses-${len}.txt`);
      cache.set(len, existsSync(f) ? new Set(readFileSync(f, 'utf8').split('\n').filter(Boolean)) : null);
    }
    const set = cache.get(len) ?? null;
    if (!set) {
      if (!allowProvisional) out.push({ level: 'error', id: r.id, message: `dictionary guesses-${len}.txt missing (frozen list required)` });
    } else if (!set.has(r.word) && !allowProvisional) {
      out.push({ level: 'error', id: r.id, message: `"${r.word}" not in frozen dictionary` });
    }
  }
  return out;
}

/** Cross-game exact/near duplicate facts and stems (other games' assembled arrays). */
export function crossGameFindings(current: ContentRecord[], others: ContentRecord[]): { findings: Finding[]; dups: DuplicateCandidate[] } {
  const findings: Finding[] = [];
  const dups: DuplicateCandidate[] = [];
  const otherFacts = new Map(others.map((o) => [normalizeAnswer(o.fact), o.id]));
  const otherTok = others.map((o) => [o.id, tokens(o.fact), tokens(stemText(o))] as const);
  for (const r of current) {
    const exact = otherFacts.get(normalizeAnswer(r.fact));
    if (exact) findings.push({ level: 'error', id: r.id, message: `fact duplicates ${exact}` });
    const tf = tokens(r.fact);
    const ts = tokens(stemText(r));
    for (const [oid, of, os] of otherTok) {
      const s1 = jaccard(tf, of);
      if (s1 >= 0.5) dups.push({ kind: 'cross-game fact', a: r.id, b: oid, similarity: Math.round(s1 * 100) / 100 });
      const s2 = jaccard(ts, os);
      if (s2 >= 0.6) dups.push({ kind: 'cross-game stem', a: r.id, b: oid, similarity: Math.round(s2 * 100) / 100 });
    }
  }
  return { findings, dups };
}

export function validateBatch(
  game: GameId,
  batch: number,
  records: unknown[],
  prior: ContentRecord[],
): ValidationReport {
  const errors: Finding[] = [];
  const warnings: Finding[] = [];
  if (!Array.isArray(records)) return { errors: [{ level: 'error', message: 'batch file must be a JSON array' }], warnings, duplicateCandidates: [] };
  const shape = shapeFindings(game, records);
  errors.push(...shape);
  const recs = records as ContentRecord[];
  errors.push(...idFindings(recs, batchIds(game, batch), `batch ${batch}`));
  if (records.length === BATCH_SIZE) errors.push(...quotaFindings(countDifficulties(recs), BATCH_QUOTA, `batch ${batch}`));
  if (shape.length === 0) {
    const cross = crossRecordFindings(game, recs, prior);
    errors.push(...cross.findings.filter((f) => f.level === 'error'));
    warnings.push(...cross.findings.filter((f) => f.level === 'warning'));
    errors.push(...balanceFindings(game, recs, [batch]));
    errors.push(...dictionaryFindings(recs, true));
    return { errors, warnings, duplicateCandidates: cross.dups };
  }
  return { errors, warnings, duplicateCandidates: [] };
}

export type GameExpectation = { ids: string[]; quota: DifficultyQuota; batches: number[] };

/** Validate an assembled game array against what its pack declares (any number of batches). */
export function validateGame(game: GameId, records: unknown[], others: ContentRecord[], expect: GameExpectation): ValidationReport {
  const errors: Finding[] = [];
  const warnings: Finding[] = [];
  if (!Array.isArray(records)) return { errors: [{ level: 'error', message: 'game file must be a JSON array' }], warnings, duplicateCandidates: [] };
  const shape = shapeFindings(game, records);
  errors.push(...shape);
  const recs = records as ContentRecord[];
  errors.push(...idFindings(recs, expect.ids, game));
  const order = recs.map((r) => r.id).join(',');
  if (order !== [...recs.map((r) => r.id)].sort().join(',')) errors.push({ level: 'error', message: 'records must be sorted by numeric id' });
  errors.push(...quotaFindings(countDifficulties(recs), expect.quota, game));
  for (const b of expect.batches) {
    const inBatch = recs.filter((r) => typeof r?.id === 'string' && /-\d+$/.test(r.id) && batchOfId(r.id) === b);
    if (inBatch.length === BATCH_SIZE) errors.push(...quotaFindings(countDifficulties(inBatch), BATCH_QUOTA, `${game} batch ${b}`));
  }
  if (shape.length > 0) return { errors, warnings, duplicateCandidates: [] };
  const cross = crossRecordFindings(game, recs, []);
  errors.push(...cross.findings);
  errors.push(...balanceFindings(game, recs, expect.batches));
  errors.push(...dictionaryFindings(recs, false));
  const xg = crossGameFindings(recs, others);
  errors.push(...xg.findings);
  return { errors, warnings, duplicateCandidates: [...cross.dups, ...xg.dups] };
}
