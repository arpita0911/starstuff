// One game on one date. Gameplay rules come only from the shared engine (applyAction/replay):
// the UI submits an action, the engine validates it (invalid input throws and consumes nothing),
// then the new action list is committed to IndexedDB (attempt + outbox, one transaction) BEFORE the
// view updates, and a sync is requested. Unsubmitted input lives in a separate draft record.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { applyAction, getInitialState, replay, type GameState } from '@domain/engine.ts';
import { isDomainError, type DomainErrorCode } from '@domain/errors.ts';
import type { Assignment, AttemptAction, DateKey, GameId } from '@domain/types.ts';
import { ApiFailure, describeFailure } from '@/lib/api.ts';
import { nowIso } from '@/lib/clock.ts';
import { commitAttempt, getAssignment, getAttempt, getDraft, putDraft, type Draft, type LocalAttempt } from '@/lib/db.ts';
import { emit } from '@/lib/events.ts';
import { fetchDate } from '@/lib/offline.ts';
import { summarize } from '@/lib/progress.ts';
import { requestSync } from '@/lib/sync.ts';
import { useApp } from './useApp.ts';

export type NewAction =
  | { type: 'reveal_clue' }
  | { type: 'guess'; value: string }
  | { type: 'answer_option'; optionId: 'a' | 'b' | 'c' | 'd' }
  | { type: 'answer_boolean'; value: boolean }
  | { type: 'submit_word'; value: string }
  | { type: 'reveal_answer' };

export type ActOutcome = { ok: true; state: GameState } | { ok: false; code: DomainErrorCode | 'BUSY' | 'STORAGE'; message: string };

export type GameLoad =
  | { status: 'loading' }
  | { status: 'needs_connection' }
  | { status: 'unavailable'; message: string }
  | { status: 'error'; message: string }
  | { status: 'ready' };

export type DraftValue = Pick<Draft, 'text' | 'optionId' | 'booleanValue'>;

const DRAFT_DEBOUNCE_MS = 150;

/** Keeps actions in nondecreasing time order even if the trusted clock moved backwards. */
function nextAt(actions: readonly AttemptAction[]): string {
  const at = nowIso();
  const last = actions[actions.length - 1]?.at;
  return last && last > at ? last : at;
}

export function useGame(date: DateKey, gameId: GameId) {
  const { owner, online, hasSession, dataVersion } = useApp();
  const [load, setLoad] = useState<GameLoad>({ status: 'loading' });
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [local, setLocal] = useState<LocalAttempt | null>(null);
  const [draft, setDraftState] = useState<DraftValue>({});
  const busy = useRef(false);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingDraft = useRef<Draft | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Load assignment + attempt (+ draft once); fetch an uncached archive day when online.
  const draftLoaded = useRef(false);
  useEffect(() => {
    if (!owner) return;
    let cancelled = false;
    void (async () => {
      let stored = await getAssignment(owner.ownerId, date, gameId);
      if (!stored) {
        if (!online || !hasSession) {
          if (!cancelled) setLoad({ status: 'needs_connection' });
          return;
        }
        try {
          await fetchDate(owner.ownerId, date);
          stored = await getAssignment(owner.ownerId, date, gameId);
        } catch (e) {
          if (!cancelled) {
            setLoad(
              e instanceof ApiFailure && e.code === 'DATE_NOT_AVAILABLE'
                ? { status: 'unavailable', message: 'This day isn’t available.' }
                : { status: 'error', message: describeFailure(e) },
            );
          }
          return;
        }
        if (!stored) {
          if (!cancelled) setLoad({ status: 'unavailable', message: 'No challenge is scheduled for this game on this day.' });
          return;
        }
      }
      const attempt = await getAttempt(owner.ownerId, date, gameId);
      if (cancelled) return;
      setAssignment(stored.assignment);
      setLocal(attempt ?? null);
      if (!draftLoaded.current) {
        draftLoaded.current = true;
        const d = await getDraft(owner.ownerId, date, gameId);
        if (!cancelled && d) setDraftState({ text: d.text, optionId: d.optionId, booleanValue: d.booleanValue });
      }
      setLoad({ status: 'ready' });
    })();
    return () => {
      cancelled = true;
    };
  }, [owner, date, gameId, online, hasSession, dataVersion, reloadKey]);

  const actions = useMemo(() => local?.actions ?? [], [local]);

  const state = useMemo<GameState | null>(() => {
    if (!assignment) return null;
    try {
      return replay(assignment.question, actions, date);
    } catch {
      // A stored history that no longer replays (should not happen) is shown as not started rather than crashing.
      return getInitialState(assignment.question);
    }
  }, [assignment, actions, date]);

  const flushDraft = useCallback(async () => {
    if (draftTimer.current) clearTimeout(draftTimer.current);
    draftTimer.current = null;
    const d = pendingDraft.current;
    pendingDraft.current = null;
    if (d) await putDraft(d).catch(() => undefined);
  }, []);

  const setDraft = useCallback(
    (patch: DraftValue | ((prev: DraftValue) => DraftValue)) => {
      if (!owner) return;
      setDraftState((prev) => {
        const next = { ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) };
        pendingDraft.current = { ownerId: owner.ownerId, date, gameId, ...next, updatedAt: new Date().toISOString() };
        return next;
      });
      if (draftTimer.current) clearTimeout(draftTimer.current);
      draftTimer.current = setTimeout(() => void flushDraft(), DRAFT_DEBOUNCE_MS);
    },
    [owner, date, gameId, flushDraft],
  );

  // Flush drafts on navigation, tab hide and before a service-worker update reload.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flushDraft();
    };
    const onFlush = () => void flushDraft();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onFlush);
    window.addEventListener('starstuff:flush', onFlush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onFlush);
      window.removeEventListener('starstuff:flush', onFlush);
      void flushDraft();
    };
  }, [flushDraft]);

  const act = useCallback(
    async (input: NewAction): Promise<ActOutcome> => {
      if (!owner || !assignment) return { ok: false, code: 'BUSY', message: 'Still loading.' };
      if (busy.current) return { ok: false, code: 'BUSY', message: 'Saving…' };
      busy.current = true;
      try {
        const current = (await getAttempt(owner.ownerId, date, gameId)) ?? null;
        const previous = current?.actions ?? [];
        const action = { ...input, at: nextAt(previous) } as AttemptAction;
        let next: { state: GameState; actions: AttemptAction[] };
        try {
          next = applyAction(assignment.question, previous, action, date);
        } catch (e) {
          if (isDomainError(e)) return { ok: false, code: e.code, message: e.message };
          throw e;
        }
        const attempt: LocalAttempt = {
          ownerId: owner.ownerId,
          date,
          gameId,
          questionId: assignment.questionId,
          actions: next.actions,
          result: next.state.result,
          baseRevision: current?.baseRevision ?? 0,
          pending: true,
          remote: current?.remote ?? null,
          summary: summarize(assignment, next.actions, next.state.result),
          syncError: null,
          updatedAt: new Date().toISOString(),
        };
        // Revealing a clue keeps the typed (unsubmitted) guess; any answer clears it.
        const clearDraft = input.type !== 'reveal_clue';
        try {
          if (clearDraft) {
            if (draftTimer.current) clearTimeout(draftTimer.current);
            pendingDraft.current = null;
          } else await flushDraft();
          await commitAttempt(attempt, {
            date,
            gameId,
            questionId: assignment.questionId,
            baseRevision: attempt.baseRevision,
            mutationId: crypto.randomUUID(),
            actions: next.actions,
          }, clearDraft);
        } catch {
          return { ok: false, code: 'STORAGE', message: 'Couldn’t save on this device. Check browser storage and try again.' };
        }
        setLocal(attempt);
        if (clearDraft) setDraftState({});
        emit('data');
        requestSync();
        return { ok: true, state: next.state };
      } finally {
        busy.current = false;
      }
    },
    [owner, assignment, date, gameId, flushDraft],
  );

  return {
    load,
    assignment,
    state,
    actions,
    local,
    draft,
    setDraft,
    act,
    retry: () => setReloadKey((k) => k + 1),
  };
}
