// One date's five games: stored assignment, local attempt and draft per game, fetched on demand
// (online only) for archive days that are not cached. No placeholder challenges are ever made up.
import { useCallback, useEffect, useState } from 'react';
import { GAME_ORDER } from '@domain/constants.ts';
import type { Assignment, DateKey, GameId } from '@domain/types.ts';
import { ApiFailure, describeFailure } from '@/lib/api.ts';
import { getAssignmentsForDate, getAttempt, getDraft, type LocalAttempt } from '@/lib/db.ts';
import { fetchDate } from '@/lib/offline.ts';
import type { ChallengeStatus } from '@/lib/status.ts';
import { useApp } from './useApp.ts';

export type GameEntry = {
  gameId: GameId;
  assignment: Assignment | null;
  attempt: LocalAttempt | null;
  hasDraft: boolean;
  status: ChallengeStatus;
};

export type DayState =
  | { status: 'loading'; games: GameEntry[] }
  | { status: 'ready'; games: GameEntry[]; partial: boolean }
  | { status: 'needs_connection'; games: GameEntry[] }
  | { status: 'error'; games: GameEntry[]; message: string; unavailable: boolean };

// Dates fetched recently in this tab, so a day the server cannot complete is not refetched in a loop.
const recentlyFetched = new Map<string, number>();
const REFETCH_AFTER_MS = 60_000;

export async function readDay(ownerId: string, date: DateKey): Promise<GameEntry[]> {
  const stored = await getAssignmentsForDate(ownerId, date);
  return Promise.all(
    GAME_ORDER.map(async (gameId) => {
      const assignment = stored.find((s) => s.gameId === gameId)?.assignment ?? null;
      const [attempt, draft] = await Promise.all([getAttempt(ownerId, date, gameId), getDraft(ownerId, date, gameId)]);
      const hasDraft = !!draft && (!!draft.text?.trim() || draft.optionId != null || draft.booleanValue != null);
      const result = attempt?.result ?? null;
      const status: GameEntry['status'] = result ? result.outcome : attempt && attempt.actions.length > 0 ? 'in_progress' : hasDraft ? 'in_progress' : 'not_started';
      return { gameId, assignment, attempt: attempt ?? null, hasDraft, status };
    }),
  );
}

/** Loads a date; when `fetchIfMissing`, an incomplete archive day is requested from the server. */
export function useDay(date: DateKey | null, fetchIfMissing = true): DayState & { retry: () => void } {
  const { owner, dataVersion, online, hasSession } = useApp();
  const [state, setState] = useState<DayState>({ status: 'loading', games: [] });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    if (!owner || !date) return;
    let cancelled = false;
    void (async () => {
      let games = await readDay(owner.ownerId, date);
      const missing = games.some((g) => !g.assignment);
      const fetchKey = `${owner.ownerId}|${date}`;
      const fetchedAt = recentlyFetched.get(fetchKey) ?? 0;
      const allowFetch = attempt > 0 || Date.now() - fetchedAt > REFETCH_AFTER_MS;
      if (missing && fetchIfMissing && allowFetch) {
        if (!online || !hasSession) {
          if (!cancelled) setState(games.every((g) => !g.assignment) ? { status: 'needs_connection', games } : { status: 'ready', games, partial: true });
          return;
        }
        if (!cancelled) setState((s) => (s.games.length ? s : { status: 'loading', games }));
        try {
          recentlyFetched.set(fetchKey, Date.now());
          await fetchDate(owner.ownerId, date);
          games = await readDay(owner.ownerId, date);
        } catch (e) {
          if (!cancelled) {
            setState({
              status: 'error',
              games,
              message: describeFailure(e),
              unavailable: e instanceof ApiFailure && e.code === 'DATE_NOT_AVAILABLE',
            });
          }
          return;
        }
      }
      if (cancelled) return;
      if (fetchIfMissing && games.every((g) => !g.assignment) && (!online || !hasSession)) setState({ status: 'needs_connection', games });
      else setState({ status: 'ready', games, partial: games.some((g) => !g.assignment) });
    })();
    return () => {
      cancelled = true;
    };
    // dataVersion re-reads after syncs/downloads; attempt is the manual retry.
  }, [owner, date, dataVersion, online, hasSession, fetchIfMissing, attempt]);

  return { ...state, retry };
}
