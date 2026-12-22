// IndexedDB `starstuff-v1` (schema version 1), via idb. Store layout follows master §11:
//   meta, assignments, attempts, outbox, activity, media, drafts, preferences.
// Private records are keyed by owner id first, so a different account can never read them and
// sign-out can purge them precisely. Submitted actions are written to attempts + outbox in ONE
// transaction before the UI shows success (see commitAttempt).
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { ActivitySummary, Assignment, AttemptSnapshot, CanonicalAttempt, AttemptAction, DateKey, GameId, Result } from '@domain/types.ts';

export const DB_NAME = 'starstuff-v1';
export const DB_VERSION = 1;

type Key3 = [string, DateKey, GameId];

export type TrustedOwner = { ownerId: string; email: string; verifiedAt: string };

/** Per-owner metadata (one record in `meta` under `owner:<id>`). */
export type OwnerMeta = {
  ownerId: string;
  launchDate: DateKey | null;
  windowStart: DateKey | null;
  windowEnd: DateKey | null;
  lastBootstrapAt: string | null;
  lastSyncAt: string | null;
  clockOffsetMs: number;
};

export type StoredAssignment = { ownerId: string; date: DateKey; gameId: GameId; assignment: Assignment; downloadedAt: string };

/** Local view of one date/game attempt: actions (possibly unsynced) plus the last canonical copy. */
export type LocalAttempt = {
  ownerId: string;
  date: DateKey;
  gameId: GameId;
  questionId: string;
  actions: AttemptAction[];
  result: Result | null;
  /** Revision of the canonical attempt these actions build on (0 = none). */
  baseRevision: number;
  /** True while local actions have not been confirmed by the server. */
  pending: boolean;
  /** Last canonical attempt from the server, if any. */
  remote: CanonicalAttempt | null;
  /** Summary for the local activity overlay (null before the first action). */
  summary: ActivitySummary | null;
  /** Set when the server rejected the latest snapshot permanently. */
  syncError: { code: string; message: string } | null;
  updatedAt: string;
};

export type OutboxEntry = {
  ownerId: string;
  date: DateKey;
  gameId: GameId;
  snapshot: AttemptSnapshot;
  queuedAt: string;
  retries: number;
  /** Permanently rejected entries stay for diagnostics but are never retried. */
  failed: boolean;
};

export type StoredActivity = ActivitySummary & { ownerId: string };

export type MediaRecord = { path: string; blob: Blob; sha256: string; bytes: number; lastAccess: string };

export type Draft = {
  ownerId: string;
  date: DateKey;
  gameId: GameId;
  text?: string;
  optionId?: string | null;
  booleanValue?: boolean | null;
  updatedAt: string;
};

export type Preference = { ownerId: string; key: string; value: unknown };

interface StarstuffDB extends DBSchema {
  meta: { key: string; value: { key: string; value: unknown } };
  assignments: { key: Key3; value: StoredAssignment; indexes: { byOwnerDate: [string, DateKey] } };
  attempts: { key: Key3; value: LocalAttempt; indexes: { byOwner: string } };
  outbox: { key: Key3; value: OutboxEntry; indexes: { byOwner: string } };
  activity: { key: Key3; value: StoredActivity; indexes: { byOwner: string } };
  media: { key: string; value: MediaRecord };
  drafts: { key: Key3; value: Draft };
  preferences: { key: [string, string]; value: Preference };
}

export type DB = IDBPDatabase<StarstuffDB>;

let dbPromise: Promise<DB> | null = null;

export function openDatabase(): Promise<DB> {
  if (!dbPromise) {
    dbPromise = openDB<StarstuffDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        db.createObjectStore('meta', { keyPath: 'key' });
        const a = db.createObjectStore('assignments', { keyPath: ['ownerId', 'date', 'gameId'] });
        a.createIndex('byOwnerDate', ['ownerId', 'date']);
        db.createObjectStore('attempts', { keyPath: ['ownerId', 'date', 'gameId'] }).createIndex('byOwner', 'ownerId');
        db.createObjectStore('outbox', { keyPath: ['ownerId', 'date', 'gameId'] }).createIndex('byOwner', 'ownerId');
        db.createObjectStore('activity', { keyPath: ['ownerId', 'date', 'gameId'] }).createIndex('byOwner', 'ownerId');
        db.createObjectStore('media', { keyPath: 'path' });
        db.createObjectStore('drafts', { keyPath: ['ownerId', 'date', 'gameId'] });
        db.createObjectStore('preferences', { keyPath: ['ownerId', 'key'] });
      },
      blocking() {
        // A newer app version wants to upgrade the schema: release our connection.
        void dbPromise?.then((d) => d.close());
        dbPromise = null;
      },
    });
  }
  return dbPromise;
}

/** For tests: forget the cached connection. */
export function resetDatabaseHandle(): void {
  dbPromise = null;
}

// ------------------------------------------------------------------ meta
export async function getMeta<T>(key: string): Promise<T | undefined> {
  const row = await (await openDatabase()).get('meta', key);
  return row?.value as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await (await openDatabase()).put('meta', { key, value });
}

export async function deleteMeta(key: string): Promise<void> {
  await (await openDatabase()).delete('meta', key);
}

export const getTrustedOwner = () => getMeta<TrustedOwner>('trustedOwner');

export async function getOwnerMeta(ownerId: string): Promise<OwnerMeta> {
  return (
    (await getMeta<OwnerMeta>(`owner:${ownerId}`)) ?? {
      ownerId,
      launchDate: null,
      windowStart: null,
      windowEnd: null,
      lastBootstrapAt: null,
      lastSyncAt: null,
      clockOffsetMs: 0,
    }
  );
}

export async function updateOwnerMeta(ownerId: string, patch: Partial<OwnerMeta>): Promise<OwnerMeta> {
  const next = { ...(await getOwnerMeta(ownerId)), ...patch, ownerId };
  await setMeta(`owner:${ownerId}`, next);
  return next;
}

/** Stable per-browser device id (used for push subscriptions). */
export async function getDeviceId(): Promise<string> {
  const existing = await getMeta<string>('deviceId');
  if (existing) return existing;
  const id = crypto.randomUUID();
  await setMeta('deviceId', id);
  return id;
}

// ------------------------------------------------------------------ assignments
export async function getAssignment(ownerId: string, date: DateKey, gameId: GameId): Promise<StoredAssignment | undefined> {
  return (await openDatabase()).get('assignments', [ownerId, date, gameId]);
}

export async function getAssignmentsForDate(ownerId: string, date: DateKey): Promise<StoredAssignment[]> {
  return (await openDatabase()).getAllFromIndex('assignments', 'byOwnerDate', [ownerId, date]);
}

export async function listAssignments(ownerId: string): Promise<StoredAssignment[]> {
  const db = await openDatabase();
  return db.getAll('assignments', IDBKeyRange.bound([ownerId, '', ''], [ownerId, '\uffff', '\uffff']));
}

// ------------------------------------------------------------------ attempts and outbox
export async function getAttempt(ownerId: string, date: DateKey, gameId: GameId): Promise<LocalAttempt | undefined> {
  return (await openDatabase()).get('attempts', [ownerId, date, gameId]);
}

export async function listAttempts(ownerId: string): Promise<LocalAttempt[]> {
  return (await openDatabase()).getAllFromIndex('attempts', 'byOwner', ownerId);
}

export async function listOutbox(ownerId: string): Promise<OutboxEntry[]> {
  return (await openDatabase()).getAllFromIndex('outbox', 'byOwner', ownerId);
}

/**
 * Durably records a submitted action: the local attempt and its outbox snapshot are written in one
 * transaction, so a refresh, crash or service-worker update cannot keep one without the other.
 */
export async function commitAttempt(attempt: LocalAttempt, snapshot: AttemptSnapshot, clearDraft = true): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(['attempts', 'outbox', 'drafts'], 'readwrite');
  const key: Key3 = [attempt.ownerId, attempt.date, attempt.gameId];
  const existing = await tx.objectStore('outbox').get(key);
  await Promise.all([
    tx.objectStore('attempts').put(attempt),
    tx.objectStore('outbox').put({
      ownerId: attempt.ownerId,
      date: attempt.date,
      gameId: attempt.gameId,
      snapshot,
      queuedAt: new Date().toISOString(),
      retries: existing && !existing.failed ? existing.retries : 0,
      failed: false,
    }),
    clearDraft ? tx.objectStore('drafts').delete(key) : Promise.resolve(),
  ]);
  await tx.done;
}

// ------------------------------------------------------------------ activity
export async function listActivity(ownerId: string): Promise<StoredActivity[]> {
  return (await openDatabase()).getAllFromIndex('activity', 'byOwner', ownerId);
}

/** Replaces the canonical activity of an owner with the server's full list. */
export async function replaceActivity(ownerId: string, activity: readonly ActivitySummary[]): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction('activity', 'readwrite');
  const range = IDBKeyRange.bound([ownerId, '', ''], [ownerId, '\uffff', '\uffff']);
  await tx.store.delete(range);
  await Promise.all(activity.map((s) => tx.store.put({ ...s, ownerId })));
  await tx.done;
}

// ------------------------------------------------------------------ drafts and preferences
export async function getDraft(ownerId: string, date: DateKey, gameId: GameId): Promise<Draft | undefined> {
  return (await openDatabase()).get('drafts', [ownerId, date, gameId]);
}

export async function putDraft(draft: Draft): Promise<void> {
  await (await openDatabase()).put('drafts', draft);
}

export async function deleteDraft(ownerId: string, date: DateKey, gameId: GameId): Promise<void> {
  await (await openDatabase()).delete('drafts', [ownerId, date, gameId]);
}

export async function listDrafts(ownerId: string): Promise<Draft[]> {
  const db = await openDatabase();
  return db.getAll('drafts', IDBKeyRange.bound([ownerId, '', ''], [ownerId, '\uffff', '\uffff']));
}

export async function getPreference<T>(ownerId: string, key: string): Promise<T | undefined> {
  return (await (await openDatabase()).get('preferences', [ownerId, key]))?.value as T | undefined;
}

export async function setPreference(ownerId: string, key: string, value: unknown): Promise<void> {
  await (await openDatabase()).put('preferences', { ownerId, key, value });
}

// ------------------------------------------------------------------ media
export async function getMedia(path: string): Promise<MediaRecord | undefined> {
  return (await openDatabase()).get('media', path);
}

export async function putMedia(record: MediaRecord): Promise<void> {
  await (await openDatabase()).put('media', record);
}

export async function listMediaPaths(): Promise<string[]> {
  return (await (await openDatabase()).getAllKeys('media')) as string[];
}

export async function deleteMedia(path: string): Promise<void> {
  await (await openDatabase()).delete('media', path);
}

// ------------------------------------------------------------------ purge
/** Removes every private record of an owner (sign-out). Public media blobs are pruned separately. */
export async function purgeOwner(ownerId: string): Promise<void> {
  const db = await openDatabase();
  const range = IDBKeyRange.bound([ownerId, '', ''], [ownerId, '\uffff', '\uffff']);
  const tx = db.transaction(['assignments', 'attempts', 'outbox', 'activity', 'drafts', 'preferences', 'meta'], 'readwrite');
  await Promise.all([
    tx.objectStore('assignments').delete(range),
    tx.objectStore('attempts').delete(range),
    tx.objectStore('outbox').delete(range),
    tx.objectStore('activity').delete(range),
    tx.objectStore('drafts').delete(range),
    tx.objectStore('preferences').delete(IDBKeyRange.bound([ownerId, ''], [ownerId, '\uffff'])),
    tx.objectStore('meta').delete(`owner:${ownerId}`),
    tx.objectStore('meta').delete('trustedOwner'),
  ]);
  await tx.done;
}
