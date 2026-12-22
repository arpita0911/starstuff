// content/progress.json: persistent per-game checkpoints across all packs.
//
// Batch numbers are global per game (batch N = IDs (N-1)*20+1 .. N*20) and each checkpoint records
// the pack it belongs to, so later extension batches resume from the same ID sequence, quotas and
// duplicate history. `status` is measured against the game's eventual target in
// content/content-targets.json; per-pack assembled files are tracked in `packFiles`.
import { existsSync } from 'node:fs';
import { GAME_IDS, type DifficultyQuota, type GameId } from '../../supabase/functions/_shared/domain/types.ts';
import { BATCH_QUOTA, batchIds, progressFile, readJson, recordId, writeJsonAtomic } from './content.ts';
import { loadTargets, maxBatch, packForBatch } from './targets.ts';

export type BatchCheckpoint = {
  batch: number;
  pack: string;
  range: string;
  count: number;
  quotas: DifficultyQuota;
  sha256: string;
  validation: { result: 'passed' | 'failed'; checkedAt: string; errors: number; warnings: number };
};

export type PackFile = { file: string; count: number; quotas: DifficultyQuota; sha256: string; validatedAt: string };

export type GameProgress = {
  status: 'pending' | 'in_progress' | 'complete';
  eventualTotal: number;
  eventualQuotas: DifficultyQuota;
  passedRecords: number;
  batches: BatchCheckpoint[];
  remainingIds: string[];
  packFiles: Record<string, PackFile>;
  notes: string[];
};

export type Progress = {
  lastChecked: string;
  targetsFile: 'content/content-targets.json';
  games: Record<GameId, GameProgress>;
  readiness?: unknown;
};

function eventualQuotas(game: GameId): DifficultyQuota {
  const n = maxBatch(game);
  return { easy: BATCH_QUOTA.easy * n, medium: BATCH_QUOTA.medium * n, hard: BATCH_QUOTA.hard * n };
}

function emptyGame(game: GameId): GameProgress {
  return {
    status: 'pending',
    eventualTotal: loadTargets().eventualTotals[game],
    eventualQuotas: eventualQuotas(game),
    passedRecords: 0,
    batches: [],
    remainingIds: remainingRanges(game, new Set()),
    packFiles: {},
    notes: [],
  };
}

/** Compress the IDs of batches not yet passed (up to the eventual target) into readable ranges. */
export function remainingRanges(game: GameId, passed: Set<number>): string[] {
  const max = maxBatch(game);
  const out: string[] = [];
  let start: number | null = null;
  for (let b = 1; b <= max + 1; b++) {
    const open = b <= max && !passed.has(b);
    if (open && start === null) start = b;
    if (!open && start !== null) {
      out.push(`${batchIds(game, start)[0]!}..${batchIds(game, b - 1).at(-1)!}`);
      start = null;
    }
  }
  return out;
}

/** Recompute derived fields (status, remaining IDs, counts) from the checkpoints and targets. */
export function refreshGame(game: GameId, g: GameProgress): void {
  g.eventualTotal = loadTargets().eventualTotals[game];
  g.eventualQuotas = eventualQuotas(game);
  const passed = new Set(g.batches.filter((b) => b.validation.result === 'passed').map((b) => b.batch));
  g.passedRecords = g.batches.filter((b) => passed.has(b.batch)).reduce((n, b) => n + b.count, 0);
  g.remainingIds = remainingRanges(game, passed);
  const max = maxBatch(game);
  const all = Array.from({ length: max }, (_, i) => i + 1).every((b) => passed.has(b));
  g.status = all ? 'complete' : g.batches.length ? 'in_progress' : 'pending';
}

type LegacyGame = { status?: string; batches?: (Omit<BatchCheckpoint, 'pack'> & { pack?: string })[]; final?: PackFile | null; notes?: string[] };

/** Load progress; migrates the earlier single-pack format (packId/final/quotas) in memory. */
export function loadProgress(_pack?: string): Progress {
  const f = progressFile();
  const games = Object.fromEntries(GAME_IDS.map((g) => [g, emptyGame(g)])) as Record<GameId, GameProgress>;
  if (!existsSync(f)) return { lastChecked: new Date().toISOString(), targetsFile: 'content/content-targets.json', games };
  const raw = readJson<{ packId?: string; games: Record<string, LegacyGame & Partial<GameProgress>>; readiness?: unknown }>(f);
  for (const game of GAME_IDS) {
    const src = raw.games[game];
    if (!src) continue;
    const g = games[game];
    g.notes = src.notes ?? [];
    g.batches = (src.batches ?? []).map((b) => ({ ...b, pack: b.pack ?? packForBatch(game, b.batch) ?? raw.packId ?? 'unassigned' }) as BatchCheckpoint);
    g.packFiles = src.packFiles ?? {};
    if (src.final && raw.packId) g.packFiles[raw.packId] = src.final;
    refreshGame(game, g);
  }
  return { lastChecked: new Date().toISOString(), targetsFile: 'content/content-targets.json', games, readiness: raw.readiness };
}

export function saveProgress(p: Progress): void {
  p.lastChecked = new Date().toISOString();
  for (const g of GAME_IDS) refreshGame(g, p.games[g]);
  const ordered = { lastChecked: p.lastChecked, targetsFile: p.targetsFile, readiness: p.readiness, games: p.games };
  writeJsonAtomic(progressFile(), ordered);
}

export function recordBatch(p: Progress, game: GameId, cp: BatchCheckpoint): void {
  const g = p.games[game];
  g.batches = g.batches.filter((b) => b.batch !== cp.batch);
  g.batches.push(cp);
  g.batches.sort((a, b) => a.batch - b.batch);
  refreshGame(game, g);
}

export function batchPassed(p: Progress, game: GameId, batch: number, sha: string): boolean {
  const cp = p.games[game].batches.find((b) => b.batch === batch);
  return !!cp && cp.validation.result === 'passed' && cp.sha256 === sha;
}

export const rangeLabel = (game: GameId, batch: number) => {
  const ids = batchIds(game, batch);
  return `${ids[0]}..${ids[ids.length - 1]}`;
};

export { recordId };
