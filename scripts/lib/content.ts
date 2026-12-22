// Node-side helpers shared by the Stage 0 content scripts.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GAME_FILE_STEMS,
  GAME_ID_PREFIXES,
  GAME_IDS,
  type ContentRecord,
  type Difficulty,
  type DifficultyQuota,
  type GameId,
} from '../../supabase/functions/_shared/domain/types.ts';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

// Every batch is exactly 20 records with 6 Easy, 9 Medium and 5 Hard. How many batches each
// game and pack holds is configured in content/content-targets.json (see lib/targets.ts).
export const BATCH_SIZE = 20;
export const BATCH_QUOTA: DifficultyQuota = { easy: 6, medium: 9, hard: 5 };

export function parseArgs(argv: string[]): Record<string, string | true> {
  const out: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith('--')) throw new Error(`Unexpected argument "${a}"`);
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) {
      out[key] = next;
      i++;
    } else {
      out[key] = true;
    }
  }
  return out;
}

export function argString(args: Record<string, string | true>, key: string): string | undefined {
  const v = args[key];
  if (v === true) throw new Error(`--${key} requires a value`);
  return v;
}

export function parseGame(value: string | undefined): GameId | undefined {
  if (value === undefined) return undefined;
  if (!(GAME_IDS as readonly string[]).includes(value)) {
    throw new Error(`Unknown game "${value}". Use one of: ${GAME_IDS.join(', ')} (game IDs, not file stems).`);
  }
  return value as GameId;
}

/** Parse --batch. Upper bounds per game are checked against content-targets.json by callers. */
export function parseBatch(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new Error("--batch must be a positive integer");
  return n;
}

export const packDir = (pack: string) => join(ROOT, 'content', 'packs', pack);
export const gameFile = (pack: string, game: GameId) => join(packDir(pack), `${GAME_FILE_STEMS[game]}.json`);
export const draftDir = (pack: string, game: GameId) => join(ROOT, 'content', 'drafts', pack, GAME_FILE_STEMS[game]);
export const batchFile = (pack: string, game: GameId, batch: number) =>
  join(draftDir(pack, game), `batch-${String(batch).padStart(2, '0')}.json`);
export const progressFile = () => join(ROOT, 'content', 'progress.json');

export function recordId(game: GameId, n: number): string {
  return `${GAME_ID_PREFIXES[game]}-${String(n).padStart(4, '0')}`;
}

export function batchIds(game: GameId, batch: number): string[] {
  const start = (batch - 1) * BATCH_SIZE + 1;
  return Array.from({ length: BATCH_SIZE }, (_, i) => recordId(game, start + i));
}

export function idNumber(id: string): number {
  const m = /-(\d+)$/.exec(id);
  if (!m) throw new Error(`Bad id ${id}`);
  return Number(m[1]);
}

export function readJson<T = unknown>(path: string): T {
  const text = readFileSync(path, 'utf8');
  if (text.charCodeAt(0) === 0xfeff) throw new Error(`${path} has a UTF-8 BOM; write plain UTF-8`);
  return JSON.parse(text) as T;
}

/** Write a file atomically (temp file in the same directory, then rename). */
export function writeAtomic(path: string, data: string | Buffer): void {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.tmp-${process.pid}`;
  writeFileSync(tmp, data);
  renameSync(tmp, path);
}

export function writeJsonAtomic(path: string, value: unknown): void {
  writeAtomic(path, `${JSON.stringify(value, null, 2)}\n`);
}

export function sha256(data: string | Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

export function sha256File(path: string): string {
  return sha256(readFileSync(path));
}

export function countDifficulties(records: { difficulty: Difficulty }[]): DifficultyQuota {
  const q: DifficultyQuota = { easy: 0, medium: 0, hard: 0 };
  for (const r of records) q[r.difficulty]++;
  return q;
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function loadBatchIfExists(pack: string, game: GameId, batch: number): ContentRecord[] | undefined {
  const f = batchFile(pack, game, batch);
  return existsSync(f) ? readJson<ContentRecord[]>(f) : undefined;
}
