// Route helpers: validation of route params and safe same-origin return paths.
import { GAME_IDS, type GameId } from '@domain/types.ts';
import { isDateKey } from '@domain/dates.ts';

export const isGameId = (v: unknown): v is GameId => typeof v === 'string' && (GAME_IDS as readonly string[]).includes(v);

const SAFE_PATH = /^\/(today|calendar|journal|stats|settings|play\/\d{4}-\d{2}-\d{2}\/[a-z_]+)(\?[a-z0-9=&_-]*)?$/i;

/** Only known in-app paths are accepted as a return target (no open redirects). */
export function safeReturnPath(v: unknown, fallback = '/today'): string {
  if (typeof v !== 'string' || !SAFE_PATH.test(v)) return fallback;
  const play = /^\/play\/(\d{4}-\d{2}-\d{2})\/([a-z_]+)/.exec(v);
  if (play && (!isDateKey(play[1]) || !isGameId(play[2]))) return fallback;
  return v;
}
