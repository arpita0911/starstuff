import { describe, expect, it } from 'vitest';
import type { GameId } from '../../supabase/functions/_shared/domain/types.ts';
import { batchIds, sha256 } from '../../scripts/lib/content.ts';
import { checkTargets, loadTargets, packIds, packQuota } from '../../scripts/lib/targets.ts';
import { mediaFindings } from '../../scripts/lib/media.ts';
import { remainingRanges } from '../../scripts/lib/progress.ts';
import {
  balanceFindings,
  crossRecordFindings,
  dictionaryFindings,
  validateBatch,
  validateGame,
  type GameExpectation,
} from '../../scripts/lib/validate.ts';
import { fof, mystery, mysteryBatch, nts, starspell, trivia } from '../fixtures/records.ts';

const msgs = (r: { errors: { message: string }[] }) => r.errors.map((e) => e.message).join('\n');

describe('batch validation', () => {
  it('passes a valid 20-record batch', () => {
    const r = validateBatch('cosmic_mystery', 2, mysteryBatch(2), mysteryBatch(1));
    expect(r.errors).toEqual([]);
  });
  it('detects missing and excess ids', () => {
    const recs = mysteryBatch(1).slice(0, 19);
    expect(msgs(validateBatch('cosmic_mystery', 1, recs, []))).toMatch(/missing id|expected 20/);
    const extra = [...mysteryBatch(1), mystery(21)];
    expect(msgs(validateBatch('cosmic_mystery', 1, extra, []))).toMatch(/unexpected id/);
  });
  it('detects wrong difficulty quotas', () => {
    const recs = mysteryBatch(1).map((r) => ({ ...r, difficulty: 'easy' as const }));
    expect(msgs(validateBatch('cosmic_mystery', 1, recs, []))).toMatch(/medium count 0/);
  });
  it('detects unknown keys and invalid records', () => {
    const recs: unknown[] = mysteryBatch(1);
    recs[0] = { ...(recs[0] as object), bogus: true };
    expect(validateBatch('cosmic_mystery', 1, recs, []).errors.length).toBeGreaterThan(0);
  });
  it('detects duplicates against previously passed batches', () => {
    const b2 = mysteryBatch(2);
    const prior = mysteryBatch(1);
    b2[0] = { ...b2[0]!, fact: prior[0]!.fact };
    expect(msgs(validateBatch('cosmic_mystery', 2, b2, prior))).toMatch(/duplicate fact/);
    b2[1] = { ...b2[1]!, canonicalAnswer: prior[1]!.canonicalAnswer, answerLabel: prior[1]!.canonicalAnswer, acceptedAnswers: [prior[1]!.canonicalAnswer] };
    expect(msgs(validateBatch('cosmic_mystery', 2, b2, prior))).toMatch(/duplicate target/);
  });
});

describe('cross-record answer safety', () => {
  it('rejects an alias accepted by two records', () => {
    const a = mystery(1, { acceptedAnswers: ['Fixturewordba', 'shared alias'] });
    const b = mystery(2, { acceptedAnswers: ['Fixturewordca', 'Shared-alias'] });
    expect(crossRecordFindings('cosmic_mystery', [a, b], []).findings.map((f) => f.message).join()).toMatch(/also accepted/);
  });
  it('rejects a typo alias one edit away from another record answer', () => {
    const a = mystery(1, { canonicalAnswer: 'Pulsar', answerLabel: 'Pulsar', acceptedAnswers: ['Pulsar'], typoTolerantAliases: ['Pulsar'] });
    const b = mystery(2, { canonicalAnswer: 'Pulsars x', answerLabel: 'Pulsars x', acceptedAnswers: ['Pulsars x', 'Pulsa'] });
    const c = mystery(3, { canonicalAnswer: 'Pulsan', answerLabel: 'Pulsan', acceptedAnswers: ['Pulsan'] });
    const f = crossRecordFindings('cosmic_mystery', [a, b, c], []).findings.map((x) => x.message).join();
    expect(f).toMatch(/within one edit of cm-0003/);
  });
  it('reports near-duplicate facts as review candidates', () => {
    const a = mystery(1, { fact: 'Saturn rings are made mostly of water ice chunks and dust.' });
    const b = mystery(2, { fact: 'Saturn rings are made mostly of water ice chunks and rock.' });
    expect(crossRecordFindings('cosmic_mystery', [a, b], []).dups.some((d) => d.kind === 'fact')).toBe(true);
  });
});

const expectBatches = (game: GameId, batches: number[]): GameExpectation => ({
  ids: batches.flatMap((b) => batchIds(game, b)),
  quota: { easy: 6 * batches.length, medium: 9 * batches.length, hard: 5 * batches.length },
  batches,
});

describe('game validation', () => {
  it('validates whatever number of batches the pack declares, sorted, with 6/9/5 per batch', () => {
    const five = Array.from({ length: 5 }, (_, i) => mysteryBatch(i + 1)).flat();
    expect(validateGame('cosmic_mystery', five, [], expectBatches('cosmic_mystery', [1, 2, 3, 4, 5])).errors).toEqual([]);
    expect(msgs(validateGame('cosmic_mystery', five.slice(0, 99), [], expectBatches('cosmic_mystery', [1, 2, 3, 4, 5])))).toMatch(/expected 100/);
    const shuffled = [five[1]!, five[0]!, ...five.slice(2)];
    expect(msgs(validateGame('cosmic_mystery', shuffled, [], expectBatches('cosmic_mystery', [1, 2, 3, 4, 5])))).toMatch(/sorted/);
  });
  it('accepts unequal pools: one batch is a complete 20-record game file', () => {
    const one = mysteryBatch(1);
    expect(validateGame('cosmic_mystery', one, [], expectBatches('cosmic_mystery', [1])).errors).toEqual([]);
    expect(msgs(validateGame('cosmic_mystery', one, [], expectBatches('cosmic_mystery', [1, 2])))).toMatch(/expected 40/);
  });
  it('flags exact cross-game duplicate facts', () => {
    const all = mysteryBatch(1);
    const other = { ...trivia(1), fact: all[0]!.fact };
    expect(msgs(validateGame('cosmic_mystery', all, [other], expectBatches('cosmic_mystery', [1])))).toMatch(/fact duplicates et-0001/);
  });
});

describe('balance rules', () => {
  it('checks Fact or Fiction true/false balance per batch', () => {
    const odd = [
      ...[true, true, true, false, false, false].map((t, i) => fof(i + 1, t, 'easy')),
      ...[true, true, true, true, true, false, false, false, false].map((t, i) => fof(i + 7, t, 'medium')),
      ...[true, true, false, false, false].map((t, i) => fof(i + 16, t, 'hard')),
    ];
    expect(balanceFindings('fact_or_fiction', odd, [1])).toEqual([]);
    expect(balanceFindings('fact_or_fiction', odd, [2]).length).toBeGreaterThan(0);
  });
  it('checks MCQ correct-option balance (5 each per batch)', () => {
    const ids = ['a', 'b', 'c', 'd'] as const;
    const balanced = Array.from({ length: 20 }, (_, i) => trivia(i + 1, ids[i % 4]!));
    const calc = (rs: ReturnType<typeof trivia>[]) => rs.map((r, i) => (i === 7 ? { ...r, calculation: true, difficulty: 'medium' as const } : r));
    expect(balanceFindings('space_trivia', calc(balanced), [1])).toEqual([]);
    const skewed = Array.from({ length: 20 }, (_, i) => trivia(i + 1, 'a'));
    expect(balanceFindings('space_trivia', calc(skewed), [1]).length).toBe(4);
  });
  it('requires exactly one calculation per trivia batch (Medium in batches 1-6, Hard after)', () => {
    const ids = ['a', 'b', 'c', 'd'] as const;
    const recs = Array.from({ length: 20 }, (_, i) => trivia(i + 1, ids[i % 4]!));
    expect(balanceFindings('space_trivia', recs, [1]).map((f) => f.message).join()).toMatch(/batch 1: 0 calculation/);
    const hardCalc = recs.map((r, i) => (i === 0 ? { ...r, calculation: true, difficulty: 'hard' as const } : r));
    expect(balanceFindings('space_trivia', hardCalc, [1]).map((f) => f.message).join()).toMatch(/need exactly 1, medium/);
  });
});

describe('dictionary and media gates', () => {
  it('requires frozen dictionary membership for full validation', () => {
    const f = dictionaryFindings([starspell(1, 'zzzzqq')], false);
    expect(f.length).toBe(1);
    expect(dictionaryFindings([starspell(1, 'zzzzqq')], true)).toEqual([]);
  });
  it('reports missing media files', async () => {
    const f = await mediaFindings([nts(9999)]);
    expect(f.map((x) => x.message).join()).toMatch(/missing media file/);
  });
});

describe('helpers', () => {
  it('hashes deterministically', () => {
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
  it('summarizes remaining id ranges', () => {
    // Eventual target is 100 per game (5 batches) in content/content-targets.json.
    expect(remainingRanges('cosmic_mystery', new Set([1, 2, 5]))).toEqual(['cm-0041..cm-0080']);
    expect(remainingRanges('starspell', new Set([1]))).toEqual(['ss-0021..ss-0100']);
  });
  it('rejects a batch declared in two packs or beyond the eventual target', () => {
    const t = structuredClone(loadTargets());
    t.packs['ext-test'] = { purpose: 'test', batches: { cosmic_mystery: [], name_that_space: [1, 6], fact_or_fiction: [], space_trivia: [], starspell: [] } };
    expect(() => checkTargets(t)).toThrow(/in both initial-v1 and ext-test[\s\S]*outside 1..5/);
  });
  it('declares the staged initial pack: Cosmic Mystery 100, the other games 20 each', () => {
    expect(packIds('initial-v1', 'cosmic_mystery').length).toBe(100);
    for (const g of ['name_that_space', 'fact_or_fiction', 'space_trivia', 'starspell'] as const) {
      expect(packIds('initial-v1', g)).toEqual(batchIds(g, 1));
      expect(packQuota('initial-v1', g)).toEqual({ easy: 6, medium: 9, hard: 5 });
    }
  });
});

describe('frozen guesses-v1 dictionary', async () => {
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { isDictionaryWord, DICTIONARY_VERSION } = await import('../../supabase/functions/_shared/domain/wordlist.generated.ts');
  const root = join(import.meta.dirname, '..', '..');
  const lock = JSON.parse(readFileSync(join(root, 'content', 'wordlists', 'guesses-v1.lock.json'), 'utf8')) as {
    files: Record<string, string>;
  };

  it('matches the lock byte for byte', () => {
    expect(DICTIONARY_VERSION).toBe('guesses-v1');
    for (const [file, hash] of Object.entries(lock.files)) {
      expect(sha256(readFileSync(join(root, file))), file).toBe(hash);
    }
  });
  it('contains every Starspell target in the initial pack', () => {
    const recs = JSON.parse(readFileSync(join(root, 'content', 'packs', 'initial-v1', 'starspell.json'), 'utf8')) as { word: string }[];
    expect(recs.length).toBeGreaterThan(0);
    for (const r of recs) expect(isDictionaryWord(r.word), r.word).toBe(true);
  });
  it('accepts ordinary words case-insensitively and rejects non-words and bad lengths', () => {
    expect(isDictionaryWord('House')).toBe(true);
    expect(isDictionaryWord('zzzzq')).toBe(false);
    expect(isDictionaryWord('cat')).toBe(false);
    expect(isDictionaryWord('astronomers')).toBe(false);
  });
  it('keeps each length file sorted, unique and a-z only', () => {
    for (let n = 4; n <= 9; n++) {
      const words = readFileSync(join(root, 'content', 'wordlists', `guesses-${n}.txt`), 'utf8').trim().split('\n');
      expect(words.every((w) => w.length === n && /^[a-z]+$/.test(w))).toBe(true);
      expect(new Set(words).size).toBe(words.length);
      expect([...words].sort()).toEqual(words);
    }
  });
});
