// Offline download window and local data lifecycle (master §11, P2.4).
//  * bootstrap: stores the 14-day window (today + 13) of assignments and the full compact activity,
//    reconciling each canonical attempt with local pending work (never overwriting it blindly);
//  * get_date: archive days on demand, cached afterwards;
//  * photos: downloaded into IndexedDB, today first, at most 3 at a time;
//  * prune: keeps the rolling window, the last 30 past days and anything unsynced.
import { dateAdd, dateRange } from '@domain/dates.ts';
import { GAME_ORDER } from '@domain/constants.ts';
import type { Assignment, DateKey } from '@domain/types.ts';
import { api } from './api.ts';
import { getOffset } from './clock.ts';
import {
  deleteMedia,
  getAttempt,
  listAssignments,
  listAttempts,
  listMediaPaths,
  listOutbox,
  openDatabase,
  replaceActivity,
  updateOwnerMeta,
  type OwnerMeta,
} from './db.ts';
import { emit } from './events.ts';
import { ensureImage, hasImage, runLimited } from './media.ts';
import { reconcileWithRemote } from './progress.ts';

export const KEEP_PAST_DAYS = 30;

/** Stores assignments and reconciles their canonical attempts with local state, atomically. */
export async function storeAssignments(ownerId: string, assignments: readonly Assignment[]): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(['assignments', 'attempts', 'outbox'], 'readwrite');
  const now = new Date().toISOString();
  for (const a of assignments) {
    const key: [string, DateKey, typeof a.gameId] = [ownerId, a.date, a.gameId];
    await tx.objectStore('assignments').put({ ownerId, date: a.date, gameId: a.gameId, assignment: a, downloadedAt: now });
    const local = await tx.objectStore('attempts').get(key);
    const outbox = await tx.objectStore('outbox').get(key);
    const merged = reconcileWithRemote(ownerId, a, local, a.attempt, outbox);
    if (merged.attempt && merged.attempt !== local) await tx.objectStore('attempts').put(merged.attempt);
    if (merged.outbox === 'drop' && outbox) await tx.objectStore('outbox').delete(key);
    else if (typeof merged.outbox === 'object') await tx.objectStore('outbox').put(merged.outbox);
  }
  await tx.done;
}

export type BootstrapOutcome = { meta: OwnerMeta; today: DateKey };

/** Runs bootstrap and stores everything it returns. Throws ApiFailure on failure. */
export async function runBootstrap(ownerId: string, signal?: AbortSignal): Promise<BootstrapOutcome> {
  const data = await api.bootstrap(signal ? { signal } : undefined);
  if (data.ownerId !== ownerId) throw new Error('bootstrap returned a different owner');
  await storeAssignments(ownerId, data.assignments);
  await replaceActivity(ownerId, data.activity);
  const meta = await updateOwnerMeta(ownerId, {
    launchDate: data.launchDate,
    windowStart: data.windowStart,
    windowEnd: data.windowEnd,
    lastBootstrapAt: data.serverNow,
    clockOffsetMs: getOffset(),
  });
  await prune(ownerId, data.today);
  emit('data');
  return { meta, today: data.today };
}

/** Fetches one archive day (launch..today) and caches it. */
export async function fetchDate(ownerId: string, date: DateKey, signal?: AbortSignal): Promise<void> {
  const data = await api.getDate(date, signal ? { signal } : undefined);
  await storeAssignments(ownerId, data.assignments);
  await updateOwnerMeta(ownerId, { clockOffsetMs: getOffset() });
  emit('data');
}

/** Deletes assignments older than the retention window unless they hold unsynced work; prunes orphaned photos. */
export async function prune(ownerId: string, today: DateKey): Promise<void> {
  const cutoff = dateAdd(today, -KEEP_PAST_DAYS);
  const [assignments, outbox, attempts] = await Promise.all([listAssignments(ownerId), listOutbox(ownerId), listAttempts(ownerId)]);
  const protectedKeys = new Set([...outbox.map((o) => `${o.date}|${o.gameId}`), ...attempts.filter((a) => a.pending).map((a) => `${a.date}|${a.gameId}`)]);
  const db = await openDatabase();
  const tx = db.transaction('assignments', 'readwrite');
  for (const s of assignments) {
    if (s.date < cutoff && !protectedKeys.has(`${s.date}|${s.gameId}`)) await tx.store.delete([ownerId, s.date, s.gameId]);
  }
  await tx.done;
  const kept = new Set((await listAssignments(ownerId)).flatMap((s) => (s.assignment.question.gameId === 'name_that_space' ? [s.assignment.question.image.path] : [])));
  for (const path of await listMediaPaths()) if (!kept.has(path)) await deleteMedia(path);
}

export type DownloadProgress = { done: number; total: number; failed: number };

/** Downloads every photo of the window that is not stored yet: today first, then in date order. */
export async function downloadWindowMedia(
  ownerId: string,
  today: DateKey,
  onProgress?: (p: DownloadProgress) => void,
  signal?: AbortSignal,
): Promise<DownloadProgress> {
  const images = (await listAssignments(ownerId))
    .filter((s) => s.date >= today && s.assignment.question.gameId === 'name_that_space')
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((s) => (s.assignment.question.gameId === 'name_that_space' ? s.assignment.question.image : null))
    .filter((i): i is NonNullable<typeof i> => i !== null);
  const unique = [...new Map(images.map((i) => [i.path, i])).values()];
  const missing: typeof unique = [];
  for (const image of unique) if (!(await hasImage(image))) missing.push(image);
  const progress: DownloadProgress = { done: unique.length - missing.length, total: unique.length, failed: 0 };
  onProgress?.({ ...progress });
  await runLimited(missing, 3, async (image) => {
    if (signal?.aborted) return;
    try {
      await ensureImage(image, signal);
      progress.done++;
    } catch {
      progress.failed++;
    }
    onProgress?.({ ...progress });
  });
  emit('offline');
  return progress;
}

export type OfflineStatus = {
  /** Last date of the contiguous run, starting today, whose five games and photo are all stored. */
  readyThrough: DateKey | null;
  /** Dates in the downloaded window. */
  windowEnd: DateKey | null;
  missingPhotos: number;
};

/** Computes how far ahead the device can play offline (excluding the service-worker shell check). */
export async function offlineStatus(ownerId: string, today: DateKey, windowEnd: DateKey | null): Promise<OfflineStatus> {
  if (!windowEnd || windowEnd < today) return { readyThrough: null, windowEnd, missingPhotos: 0 };
  const byDate = new Map<DateKey, Assignment[]>();
  for (const s of await listAssignments(ownerId)) {
    if (s.date < today) continue;
    byDate.set(s.date, [...(byDate.get(s.date) ?? []), s.assignment]);
  }
  let readyThrough: DateKey | null = null;
  let missingPhotos = 0;
  let contiguous = true;
  for (const date of dateRange(today, windowEnd)) {
    const list = byDate.get(date) ?? [];
    let ready = GAME_ORDER.every((g) => list.some((a) => a.gameId === g));
    for (const a of list) {
      if (a.question.gameId === 'name_that_space' && !(await hasImage(a.question.image))) {
        ready = false;
        missingPhotos++;
      }
    }
    if (ready && contiguous) readyThrough = date;
    else contiguous = false;
  }
  return { readyThrough, windowEnd, missingPhotos };
}

/** Local attempt for a game, if any (re-exported for hooks). */
export { getAttempt };
