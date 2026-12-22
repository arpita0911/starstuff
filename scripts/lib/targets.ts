// Per-game content targets (content/content-targets.json).
//
// Each game has its own pool. A pack declares which numbered 20-record batches of each game it
// contains, so games can hold different counts (initial-v1: Cosmic Mystery 100, the rest 20 each),
// and a later extension pack continues the same global batch/ID sequence (for example
// name_that_space batches 2-5 = nts-0021..nts-0100) without renumbering or touching earlier records.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { GAME_IDS, type DifficultyQuota, type GameId } from '../../supabase/functions/_shared/domain/types.ts';
import { BATCH_QUOTA, BATCH_SIZE, ROOT, batchIds, readJson } from './content.ts';

export type PackTargets = { purpose: string; batches: Record<GameId, number[]> };
export type ContentTargets = {
  schemaVersion: 1;
  authority: string;
  batchSize: number;
  batchQuota: DifficultyQuota;
  eventualTotals: Record<GameId, number>;
  /** First Event Horizon batch whose calculation record is Hard (default 7: batches 1-6 Medium). */
  calculationHardFromBatch?: number;
  packs: Record<string, PackTargets>;
};

export const targetsFile = () => join(ROOT, 'content', 'content-targets.json');

let cached: ContentTargets | undefined;

export function loadTargets(): ContentTargets {
  if (cached) return cached;
  if (!existsSync(targetsFile())) throw new Error('content/content-targets.json is missing');
  const t = readJson<ContentTargets>(targetsFile());
  checkTargets(t);
  cached = t;
  return t;
}

/** Structural checks on the targets file; throws with every problem found. */
export function checkTargets(t: ContentTargets): void {
  const problems: string[] = [];
  if (t.batchSize !== BATCH_SIZE) problems.push(`batchSize must be ${BATCH_SIZE}`);
  for (const k of ['easy', 'medium', 'hard'] as const) {
    if (t.batchQuota?.[k] !== BATCH_QUOTA[k]) problems.push(`batchQuota.${k} must be ${BATCH_QUOTA[k]}`);
  }
  for (const g of GAME_IDS) {
    const total = t.eventualTotals?.[g];
    if (!Number.isInteger(total) || total! <= 0 || total! % BATCH_SIZE !== 0) problems.push(`eventualTotals.${g} must be a positive multiple of ${BATCH_SIZE}`);
  }
  const hardFrom = t.calculationHardFromBatch;
  if (hardFrom !== undefined && (!Number.isInteger(hardFrom) || hardFrom < 1)) problems.push('calculationHardFromBatch must be a positive integer');
  const owner = new Map<string, string>();
  for (const [pack, p] of Object.entries(t.packs ?? {})) {
    for (const g of GAME_IDS) {
      const list = p.batches?.[g];
      if (!Array.isArray(list)) {
        problems.push(`packs.${pack}.batches.${g} must be an array (may be empty)`);
        continue;
      }
      const max = (t.eventualTotals?.[g] ?? 0) / BATCH_SIZE;
      list.forEach((b, i) => {
        if (!Number.isInteger(b) || b < 1 || b > max) problems.push(`packs.${pack}.batches.${g}: ${b} outside 1..${max}`);
        if (i > 0 && b <= list[i - 1]!) problems.push(`packs.${pack}.batches.${g} must be strictly increasing`);
        const key = `${g}#${b}`;
        const prev = owner.get(key);
        if (prev) problems.push(`${g} batch ${b} is in both ${prev} and ${pack}`);
        owner.set(key, pack);
      });
    }
  }
  if (problems.length) throw new Error(`content-targets.json invalid:\n  ${problems.join('\n  ')}`);
}

export function maxBatch(game: GameId): number {
  return loadTargets().eventualTotals[game] / BATCH_SIZE;
}

export function packTargets(pack: string): PackTargets {
  const p = loadTargets().packs[pack];
  if (!p) throw new Error(`pack "${pack}" is not declared in content/content-targets.json`);
  return p;
}

export function packBatches(pack: string, game: GameId): number[] {
  return [...packTargets(pack).batches[game]];
}

/** Exact difficulty counts a pack must hold for one game (batches x 6/9/5). */
export function packQuota(pack: string, game: GameId): DifficultyQuota {
  const n = packBatches(pack, game).length;
  return { easy: BATCH_QUOTA.easy * n, medium: BATCH_QUOTA.medium * n, hard: BATCH_QUOTA.hard * n };
}

export function packIds(pack: string, game: GameId): string[] {
  return packBatches(pack, game).flatMap((b) => batchIds(game, b));
}

/** The pack that owns a game's batch number, if any. */
export function packForBatch(game: GameId, batch: number): string | undefined {
  for (const [pack, p] of Object.entries(loadTargets().packs)) if (p.batches[game].includes(batch)) return pack;
  return undefined;
}

/** Every declared (pack, batch) pair for a game, in batch order. */
export function declaredBatches(game: GameId): { pack: string; batch: number }[] {
  const out: { pack: string; batch: number }[] = [];
  for (const [pack, p] of Object.entries(loadTargets().packs)) for (const batch of p.batches[game]) out.push({ pack, batch });
  return out.sort((a, b) => a.batch - b.batch);
}

/** Fact or Fiction true/false split for a batch (odd/even pattern from the bank spec). */
export function fofBatchPattern(batch: number): Record<'easy' | 'medium' | 'hard', [number, number]> {
  const odd = batch % 2 === 1;
  return { easy: [3, 3], medium: odd ? [5, 4] : [4, 5], hard: odd ? [2, 3] : [3, 2] };
}

/**
 * Event Horizon calculation record difficulty for a batch: Medium before
 * content-targets.json calculationHardFromBatch (default 7, the spec's batches 1-6), Hard from it.
 */
export function calculationDifficulty(batch: number, hardFrom: number = loadTargets().calculationHardFromBatch ?? 7): 'medium' | 'hard' {
  return batch < hardFrom ? 'medium' : 'hard';
}

/** Batch number of a record id (20 IDs per batch). */
export function batchOfId(id: string): number {
  const m = /-(\d+)$/.exec(id);
  if (!m) throw new Error(`Bad id ${id}`);
  return Math.ceil(Number(m[1]) / BATCH_SIZE);
}
