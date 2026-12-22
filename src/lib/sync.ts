// Outbox synchronisation (master §11, docs/API.md "sync").
//  * One snapshot per date/game (coalesced), at most 50 per request.
//  * One loop per tab; Web Locks serialise tabs when available.
//  * Results are applied against the CURRENT local state: an entry is cleared only if its
//    mutationId still matches, so actions written while a request was in flight are never lost;
//    newer actions that extend the accepted canonical attempt are rebased and sent again.
//  * Retry on network/5xx after 2, 5, 15, 30, 60 s (+ jitter). 401 waits for sign-in. Rejected
//    items keep a local diagnostic and are not retried forever.
import { LIMITS } from '@domain/constants.ts';
import type { CanonicalAttempt, DateKey, GameId } from '@domain/types.ts';
import type { SyncData } from '@domain/contracts.ts';
import { api, ApiFailure } from './api.ts';
import { getOffset } from './clock.ts';
import { getAssignment, listOutbox, openDatabase, replaceActivity, updateOwnerMeta, type LocalAttempt, type OutboxEntry } from './db.ts';
import { emit } from './events.ts';
import { fetchDate } from './offline.ts';
import { fromCanonical, isPrefix, sameActions, summarize } from './progress.ts';

export type SyncStatus = {
  state: 'idle' | 'syncing' | 'waiting' | 'offline' | 'needs_auth' | 'error';
  pending: number;
  failed: number;
  lastSyncedAt: string | null;
  message: string | null;
};

const BACKOFF_S = [2, 5, 15, 30, 60];

let ownerId: string | null = null;
let running: Promise<void> | null = null;
let again = false;
let attempt = 0;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let controller: AbortController | null = null;
let status: SyncStatus = { state: 'idle', pending: 0, failed: 0, lastSyncedAt: null, message: null };
const listeners = new Set<(s: SyncStatus) => void>();

export function getSyncStatus(): SyncStatus {
  return status;
}

export function onSyncStatus(fn: (s: SyncStatus) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function setStatus(patch: Partial<SyncStatus>): void {
  status = { ...status, ...patch };
  for (const fn of listeners) fn(status);
  emit('sync');
}

/** Starts syncing for an owner (after sign-in or restore). */
export function startSync(owner: string): void {
  if (ownerId !== owner) stopSync();
  ownerId = owner;
  void refreshCounts();
  requestSync(0);
}

/** Stops the loop and aborts any in-flight request (sign-out). */
export function stopSync(): void {
  controller?.abort();
  controller = null;
  ownerId = null;
  if (retryTimer) clearTimeout(retryTimer);
  if (debounceTimer) clearTimeout(debounceTimer);
  retryTimer = debounceTimer = null;
  attempt = 0;
  status = { state: 'idle', pending: 0, failed: 0, lastSyncedAt: null, message: null };
}

/** Schedules a sync (debounced). Called after durable local writes, on reconnect, focus and resume. */
export function requestSync(delayMs = 400): void {
  if (!ownerId) return;
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void runSync();
  }, delayMs);
}

/** Runs the loop now and resolves when it has finished (used before sign-out). */
export async function syncNow(): Promise<SyncStatus> {
  if (debounceTimer) clearTimeout(debounceTimer);
  await runSync();
  return status;
}

async function refreshCounts(): Promise<void> {
  if (!ownerId) return;
  const outbox = await listOutbox(ownerId);
  setStatus({ pending: outbox.filter((o) => !o.failed).length, failed: outbox.filter((o) => o.failed).length });
}

function runSync(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    try {
      do {
        again = false;
        await withLock(syncOnce);
      } while (again && ownerId);
    } finally {
      running = null;
    }
  })();
  return running;
}

async function withLock(fn: () => Promise<void>): Promise<void> {
  const locks = (navigator as Navigator & { locks?: LockManager }).locks;
  if (locks?.request) await locks.request('starstuff-sync', fn);
  else await fn();
}

async function syncOnce(): Promise<void> {
  const owner = ownerId;
  if (!owner) return;
  const pending = (await listOutbox(owner)).filter((o) => !o.failed);
  if (pending.length === 0) {
    attempt = 0;
    await refreshCounts();
    setStatus({ state: 'idle', message: null });
    return;
  }
  setStatus({ state: 'syncing', message: null });
  const batch = pending.sort((a, b) => (a.queuedAt < b.queuedAt ? -1 : 1)).slice(0, LIMITS.syncMaxItems);
  controller = new AbortController();
  let data: SyncData;
  try {
    data = await api.sync(
      batch.map((o) => o.snapshot),
      { signal: controller.signal },
    );
  } catch (e) {
    await handleFailure(e);
    return;
  } finally {
    controller = null;
  }
  if (ownerId !== owner) return;
  let retryNeeded = false;
  for (const result of data.results) {
    const sent = batch.find((o) => o.date === result.date && o.gameId === result.gameId);
    if (!sent) continue;
    retryNeeded = (await applyResult(owner, sent, result)) || retryNeeded;
  }
  await replaceActivity(owner, data.activity);
  await updateOwnerMeta(owner, { lastSyncAt: data.serverNow, clockOffsetMs: getOffset() });
  attempt = 0;
  await refreshCounts();
  setStatus({ state: 'idle', lastSyncedAt: data.serverNow, message: null });
  emit('data');
  if (retryNeeded || pending.length > batch.length) again = true;
}

type Result = SyncData['results'][number];

/** Applies one sync result to current local state. Returns true when the entry should be resent now. */
async function applyResult(owner: string, sent: OutboxEntry, result: Result): Promise<boolean> {
  const stored = await getAssignment(owner, sent.date, sent.gameId);
  const db = await openDatabase();
  const tx = db.transaction(['attempts', 'outbox'], 'readwrite');
  const key: [string, DateKey, GameId] = [owner, sent.date, sent.gameId];
  const current = await tx.objectStore('outbox').get(key);
  const local = await tx.objectStore('attempts').get(key);
  const sameMutation = current?.snapshot.mutationId === sent.snapshot.mutationId;
  let resend = false;

  const adopt = async (canonical: CanonicalAttempt) => {
    if (stored) await tx.objectStore('attempts').put(fromCanonical(owner, stored.assignment, canonical));
    await tx.objectStore('outbox').delete(key);
  };
  const rebase = async (canonical: CanonicalAttempt) => {
    if (!current || !local) return;
    await tx.objectStore('attempts').put({ ...local, baseRevision: canonical.revision, remote: canonical, syncError: null });
    await tx.objectStore('outbox').put({
      ...current,
      snapshot: { ...current.snapshot, baseRevision: canonical.revision, mutationId: crypto.randomUUID() },
    });
    resend = true;
  };

  if ((result.status === 'applied' || result.status === 'unchanged') && result.attempt) {
    if (sameMutation || !current) await adopt(result.attempt);
    else if (local && isPrefix(result.attempt.actions, local.actions) && !sameActions(result.attempt.actions, local.actions)) await rebase(result.attempt);
    else await adopt(result.attempt);
  } else if (result.status === 'remote_current' && result.attempt) {
    const canonical = result.attempt;
    const extends_ = local && !canonical.result && isPrefix(canonical.actions, local.actions) && !sameActions(canonical.actions, local.actions);
    if (extends_ && current) await rebase(canonical);
    else await adopt(canonical);
  } else if (result.status === 'rejected') {
    const code = result.error?.code ?? 'REJECTED';
    if (code === 'TEMPORARILY_UNAVAILABLE') {
      if (current) await tx.objectStore('outbox').put({ ...current, retries: current.retries + 1 });
      again = false;
      scheduleRetry();
    } else if (code === 'STALE_BASE' && current && current.snapshot.baseRevision > 0 && sameMutation) {
      // No canonical row exists for this base: resend as a first write.
      await tx.objectStore('outbox').put({ ...current, snapshot: { ...current.snapshot, baseRevision: 0, mutationId: crypto.randomUUID() } });
      if (local) await tx.objectStore('attempts').put({ ...local, baseRevision: 0 });
      resend = true;
    } else if (sameMutation && current) {
      await tx.objectStore('outbox').put({ ...current, failed: true });
      if (local) await tx.objectStore('attempts').put({ ...local, syncError: { code, message: result.error?.message ?? 'rejected' } } satisfies LocalAttempt);
    }
  }
  await tx.done;
  // A stale archive day may need its canonical copy refreshed for display.
  if (result.status === 'rejected' && result.error?.code === 'STALE_BASE' && !resend) await fetchDate(owner, sent.date).catch(() => undefined);
  return resend;
}

async function handleFailure(e: unknown): Promise<void> {
  if (e instanceof ApiFailure && e.kind === 'aborted') return;
  if (e instanceof ApiFailure && e.needsReauth) {
    setStatus({ state: 'needs_auth', message: 'Sign in again to sync your progress.' });
    emit('auth');
    return;
  }
  if (e instanceof ApiFailure && (e.code === 'NOT_OWNER' || e.code === 'INVALID_REQUEST')) {
    setStatus({ state: 'error', message: 'Progress could not be synced.' });
    return;
  }
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  setStatus({ state: offline ? 'offline' : 'waiting', message: null });
  scheduleRetry();
}

function scheduleRetry(): void {
  if (retryTimer) clearTimeout(retryTimer);
  const base = BACKOFF_S[Math.min(attempt, BACKOFF_S.length - 1)]!;
  attempt++;
  const delay = base * 1000 * (0.8 + Math.random() * 0.4);
  retryTimer = setTimeout(() => {
    retryTimer = null;
    if (navigator.onLine !== false && document.visibilityState !== 'hidden') void runSync();
  }, delay);
}

/** Builds a summary for an assignment's attempt (exported for tests). */
export { summarize };
