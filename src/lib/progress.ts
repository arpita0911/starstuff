// Pure helpers that relate local attempts, canonical attempts and activity summaries.
// The overlay never double counts: it feeds the shared domain's dedupeActivity, which keeps one
// summary per (date, game) with the server's merge preference (terminal over draft, earlier
// completion between two terminal results).
import { dedupeActivity } from '@domain/statistics.ts';
import type { ActivitySummary, Assignment, AttemptAction, CanonicalAttempt, Result } from '@domain/types.ts';
import type { LocalAttempt, OutboxEntry } from './db.ts';

/** Activity summary for an attempt on an assignment (null when nothing has been played). */
export function summarize(assignment: Assignment, actions: readonly AttemptAction[], result: Result | null): ActivitySummary | null {
  if (actions.length === 0) return null;
  const q = assignment.question;
  return {
    date: assignment.date,
    gameId: assignment.gameId,
    questionId: assignment.questionId,
    difficulty: q.difficulty,
    topic: q.topic,
    status: result ? result.outcome : 'in_progress',
    completionDate: result?.completionDate ?? null,
    streakEligible: result?.streakEligible ?? false,
    completedAt: result?.completedAt ?? null,
    answerLabel: result ? q.answerLabel : null,
    fact: result ? q.fact : null,
  };
}

/** Canonical activity plus unsynced local attempts. Local summaries come first so that, between two drafts, the local one is kept. */
export function overlayActivity(canonical: readonly ActivitySummary[], attempts: readonly LocalAttempt[]): ActivitySummary[] {
  const local = attempts.filter((a) => a.pending && a.summary).map((a) => a.summary as ActivitySummary);
  return dedupeActivity([...local, ...canonical.map(stripOwner)]);
}

function stripOwner(s: ActivitySummary & { ownerId?: string }): ActivitySummary {
  const { ownerId: _ownerId, ...rest } = s;
  return rest;
}

export const isPrefix = (prefix: readonly AttemptAction[], full: readonly AttemptAction[]): boolean =>
  prefix.length <= full.length && prefix.every((a, i) => JSON.stringify(a) === JSON.stringify(full[i]));

export const sameActions = (a: readonly AttemptAction[], b: readonly AttemptAction[]): boolean =>
  a.length === b.length && isPrefix(a, b);

/** A local attempt that mirrors a canonical one exactly (nothing pending). */
export function fromCanonical(ownerId: string, assignment: Assignment, remote: CanonicalAttempt): LocalAttempt {
  return {
    ownerId,
    date: remote.date,
    gameId: remote.gameId,
    questionId: remote.questionId,
    actions: remote.actions,
    result: remote.result,
    baseRevision: remote.revision,
    pending: false,
    remote,
    summary: summarize(assignment, remote.actions, remote.result),
    syncError: null,
    updatedAt: remote.updatedAt,
  };
}

export type Reconciled = {
  attempt: LocalAttempt | null;
  /** 'keep' leaves the outbox entry, 'drop' deletes it, or a replacement entry (rebased). */
  outbox: 'keep' | 'drop' | OutboxEntry;
};

/**
 * Merges a canonical attempt received from bootstrap/get_date into local state, following the
 * server's merge semantics so the UI never shows a result the server will not keep:
 *   - nothing pending: adopt the canonical attempt;
 *   - canonical finished but local draft pending: the server keeps the finished one, adopt it;
 *   - identical actions: adopt and clear the outbox;
 *   - canonical draft is a prefix of the local actions: rebase the pending snapshot on it;
 *   - otherwise keep the pending snapshot; the next sync settles it (earlier completion wins).
 */
export function reconcileWithRemote(
  ownerId: string,
  assignment: Assignment,
  local: LocalAttempt | undefined,
  remote: CanonicalAttempt | null,
  outbox: OutboxEntry | undefined,
): Reconciled {
  if (!remote) return { attempt: local ?? null, outbox: 'keep' };
  if (!local || !local.pending) {
    if (local && local.baseRevision > remote.revision) return { attempt: local, outbox: 'keep' };
    return { attempt: fromCanonical(ownerId, assignment, remote), outbox: outbox && !outbox.failed ? 'drop' : 'keep' };
  }
  if (sameActions(local.actions, remote.actions) || (remote.result && !local.result)) {
    return { attempt: fromCanonical(ownerId, assignment, remote), outbox: 'drop' };
  }
  if (!remote.result && isPrefix(remote.actions, local.actions) && outbox) {
    return {
      attempt: { ...local, baseRevision: remote.revision, remote },
      outbox: { ...outbox, snapshot: { ...outbox.snapshot, baseRevision: remote.revision } },
    };
  }
  return { attempt: { ...local, remote }, outbox: 'keep' };
}
