// @vitest-environment jsdom
// IndexedDB persistence (fake-indexeddb): a finished move is stored together with its outbox entry,
// owners are isolated, and purging one owner leaves another untouched.
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import type { AttemptSnapshot } from '@domain/types.ts';
import { commitAttempt, getAttempt, listOutbox, openDatabase, purgeOwner, resetDatabaseHandle, type LocalAttempt } from '@/lib/db.ts';

const A = '00000000-0000-4000-8000-0000000000a1';
const B = '00000000-0000-4000-8000-0000000000b2';

function attempt(ownerId: string): LocalAttempt {
  return {
    ownerId, date: '2026-12-22', gameId: 'fact_or_fiction', questionId: 'fof-0001', actions: [], result: null,
    baseRevision: 0, pending: true, remote: null, summary: null, syncError: null, updatedAt: '2026-12-22T10:00:00Z',
  } as LocalAttempt;
}
const snapshot = { date: '2026-12-22', gameId: 'fact_or_fiction', questionId: 'fof-0001', baseRevision: 0, actions: [] } as unknown as AttemptSnapshot;

beforeEach(async () => {
  (await openDatabase()).close();
  resetDatabaseHandle();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase('starstuff-v1');
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
});

describe('local database', () => {
  it('writes the attempt and its outbox entry together, one entry per game day', async () => {
    await commitAttempt(attempt(A), snapshot);
    await commitAttempt({ ...attempt(A), updatedAt: '2026-12-22T10:00:05Z' }, snapshot);
    expect(await getAttempt(A, '2026-12-22', 'fact_or_fiction')).toMatchObject({ pending: true, updatedAt: '2026-12-22T10:00:05Z' });
    const out = await listOutbox(A);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ failed: false, snapshot: { baseRevision: 0 } });
  });

  it('purging one owner keeps another owner’s unsynced work', async () => {
    await commitAttempt(attempt(A), snapshot);
    await commitAttempt(attempt(B), snapshot);
    await purgeOwner(A);
    expect(await getAttempt(A, '2026-12-22', 'fact_or_fiction')).toBeUndefined();
    expect(await listOutbox(A)).toHaveLength(0);
    expect(await listOutbox(B)).toHaveLength(1);
  });
});
