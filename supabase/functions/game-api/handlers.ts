// game-api request pipeline and the seven actions (STARSTUFF_MASTER_SPECIFICATION.md §10–§12).
// Portable: depends only on Web Request/Response and the Rpc/GetUserId ports, so the same code runs
// in the Supabase Edge Runtime (index.ts) and in the Node integration tests.
//
// Trust model: the owner id always comes from Supabase Auth (getUserId), never from the request;
// every SQL RPC re-checks it against the provisioned owner. Outcomes are never accepted from the
// client: each snapshot is replayed with the shared engine against the scheduled question.
import { z } from 'zod';
import { DbError, type GetUserId, type Rpc } from '../_shared/database.ts';
import {
  ApiError,
  bearerToken,
  corsHeaders,
  isOriginAllowed,
  jsonError,
  jsonOk,
  readJsonBody,
} from '../_shared/http.ts';
import { isAllowedPushEndpoint, isValidAuthSecret, isValidP256dh } from '../_shared/push.ts';
import { LIMITS, MCQ_GAMES } from '../_shared/domain/constants.ts';
import {
  activityDataSchema,
  apiRequestSchema,
  bootstrapDataSchema,
  canonicalAttemptSchema,
  getDateDataSchema,
  pushDataSchema,
  syncDataSchema,
  toPlayQuestion,
  type ApiErrorCode,
  type ApiRequest,
  type SyncData,
} from '../_shared/domain/contracts.ts';
import { dateInIst } from '../_shared/domain/dates.ts';
import { replay } from '../_shared/domain/engine.ts';
import { isDomainError } from '../_shared/domain/errors.ts';
import { OPTION_IDS } from '../_shared/domain/types.ts';
import type { AttemptAction, ContentRecord, GameId } from '../_shared/domain/types.ts';

export interface GameApiDeps {
  rpc: Rpc;
  getUserId: GetUserId;
  allowedOrigins: readonly string[];
  /** Structured, credential-free log line. Defaults to console.log JSON. */
  log?: (entry: Record<string, unknown>) => void;
}

type Payload<A extends ApiRequest['action']> = Extract<ApiRequest, { action: A }>['payload'];
type Ctx = { rpc: Rpc; ownerId: string };

const DB_TO_API: Record<string, ApiErrorCode> = {
  NOT_OWNER: 'NOT_OWNER',
  CONTENT_NOT_READY: 'CONTENT_NOT_READY',
  DATE_NOT_AVAILABLE: 'DATE_NOT_AVAILABLE',
  INVALID_REQUEST: 'INVALID_REQUEST',
  INVALID_ACTION: 'INVALID_ACTION',
  PUSH_LIMIT: 'INVALID_REQUEST',
  SCHEDULE_LIMIT: 'TEMPORARILY_UNAVAILABLE',
  MAINTENANCE: 'TEMPORARILY_UNAVAILABLE',
};

const SAFE_DB_MESSAGES: ReadonlySet<string> = new Set(Object.keys(DB_TO_API));

function apiErrorFromDb(e: DbError): ApiError {
  const code = DB_TO_API[e.code] ?? 'INTERNAL';
  return new ApiError(code, SAFE_DB_MESSAGES.has(e.code) ? e.message : 'internal error');
}

// ---------------------------------------------------------------- projection
const rawAssignmentSchema = z.object({
  date: z.string(),
  gameId: z.string(),
  questionId: z.string(),
  optionOrder: z.array(z.string()).nullable(),
  question: z.record(z.string(), z.unknown()),
  attempt: z.unknown().nullable(),
});

/** Projects a DB assignment (raw reviewed record) to the public Assignment shape. */
export function projectAssignment(raw: unknown) {
  const a = rawAssignmentSchema.parse(raw);
  const record = a.question as unknown as ContentRecord;
  if (record.id !== a.questionId || record.gameId !== a.gameId) throw new Error('assignment/question mismatch');
  const mcq = MCQ_GAMES.includes(a.gameId as GameId);
  if (mcq !== (a.optionOrder !== null)) throw new Error('option order presence mismatch');
  if (a.optionOrder && [...a.optionOrder].sort().join() !== OPTION_IDS.join()) throw new Error('invalid option order');
  return {
    date: a.date,
    gameId: a.gameId,
    questionId: a.questionId,
    optionOrder: a.optionOrder,
    question: toPlayQuestion(record),
    attempt: a.attempt === null ? null : canonicalAttemptSchema.parse(a.attempt),
  };
}

const asRecord = (v: unknown): Record<string, unknown> => z.record(z.string(), z.unknown()).parse(v);

// ---------------------------------------------------------------- actions
async function bootstrap({ rpc, ownerId }: Ctx) {
  const raw = asRecord(await rpc('api_bootstrap', { p_owner_id: ownerId }));
  return bootstrapDataSchema.parse({ ...raw, assignments: z.array(z.unknown()).parse(raw.assignments).map(projectAssignment) });
}

async function getDate({ rpc, ownerId }: Ctx, p: Payload<'get_date'>) {
  const raw = asRecord(await rpc('api_get_date', { p_owner_id: ownerId, p_date: p.date }));
  return getDateDataSchema.parse({ ...raw, assignments: z.array(z.unknown()).parse(raw.assignments).map(projectAssignment) });
}

async function activity({ rpc, ownerId }: Ctx) {
  return activityDataSchema.parse(await rpc('api_activity', { p_owner_id: ownerId }));
}

const syncContextSchema = z.object({
  today: z.string(),
  serverNow: z.string(),
  items: z.array(
    z.object({
      date: z.string(),
      gameId: z.string(),
      questionId: z.string(),
      question: z.record(z.string(), z.unknown()),
      attempt: z.unknown().nullable(),
    }),
  ),
});

const mergeResultSchema = z.object({
  status: z.enum(['applied', 'unchanged', 'remote_current', 'rejected']),
  attempt: z.unknown().nullable(),
  error: z.object({ code: z.string(), message: z.string() }).optional(),
});

type SyncResult = SyncData['results'][number];
type Snapshot = Payload<'sync'>['snapshots'][number];

const rejected = (s: Snapshot, code: string, message: string): SyncResult => ({
  date: s.date,
  gameId: s.gameId,
  mutationId: s.mutationId,
  status: 'rejected',
  attempt: null,
  error: { code, message },
});

/** Validates one snapshot against the scheduled question; returns the replayed result or a rejection. */
function validateSnapshot(
  s: Snapshot,
  ctx: z.infer<typeof syncContextSchema>,
): { ok: true; result: unknown } | { ok: false; rejection: SyncResult } {
  if (s.date > ctx.today) {
    return { ok: false, rejection: rejected(s, 'TEMPORARILY_UNAVAILABLE', 'this date has not started on the server yet; retry later') };
  }
  const item = ctx.items.find((i) => i.date === s.date && i.gameId === s.gameId);
  if (!item) return { ok: false, rejection: rejected(s, 'DATE_NOT_AVAILABLE', 'no assignment exists for this date and game') };
  if (item.questionId !== s.questionId) {
    return { ok: false, rejection: rejected(s, 'INVALID_ACTION', 'question does not match the assignment') };
  }
  const limit = Date.parse(ctx.serverNow) + LIMITS.futureSkewMs;
  for (const action of s.actions) {
    if (Date.parse(action.at) > limit) {
      return { ok: false, rejection: rejected(s, 'INVALID_ACTION', 'action time is too far in the future') };
    }
    if (dateInIst(action.at) > ctx.today) {
      return { ok: false, rejection: rejected(s, 'TEMPORARILY_UNAVAILABLE', 'action is dated after the server day; retry later') };
    }
  }
  try {
    const state = replay(toPlayQuestion(item.question as unknown as ContentRecord), s.actions as AttemptAction[], s.date);
    return { ok: true, result: state.result };
  } catch (e) {
    if (isDomainError(e)) return { ok: false, rejection: rejected(s, 'INVALID_ACTION', `${e.code}: ${e.message}`) };
    throw e;
  }
}

async function sync({ rpc, ownerId }: Ctx, p: Payload<'sync'>) {
  const keys = p.snapshots.map((s) => `${s.date}|${s.gameId}`);
  if (new Set(keys).size !== keys.length) throw new ApiError('INVALID_REQUEST', 'each date/game may appear only once per sync');
  const ctx = syncContextSchema.parse(
    await rpc('api_sync_context', { p_owner_id: ownerId, p_keys: p.snapshots.map((s) => ({ date: s.date, gameId: s.gameId })) }),
  );
  const results: SyncResult[] = [];
  for (const s of p.snapshots) {
    const checked = validateSnapshot(s, ctx);
    if (!checked.ok) {
      results.push(checked.rejection);
      continue;
    }
    try {
      const merged = mergeResultSchema.parse(
        await rpc('merge_attempt', {
          p_owner_id: ownerId,
          p_play_date: s.date,
          p_game: s.gameId,
          p_question_id: s.questionId,
          p_base_revision: s.baseRevision,
          p_mutation_id: s.mutationId,
          p_actions: s.actions,
          p_result: checked.result,
        }),
      );
      results.push({
        date: s.date,
        gameId: s.gameId,
        mutationId: s.mutationId,
        status: merged.status,
        attempt: merged.attempt === null ? null : canonicalAttemptSchema.parse(merged.attempt),
        ...(merged.error ? { error: merged.error } : {}),
      });
    } catch (e) {
      if (!(e instanceof DbError) || e.code === 'NOT_OWNER') throw e;
      const api = apiErrorFromDb(e);
      results.push(rejected(s, api.code, api.message));
    }
  }
  // Final read: today/serverNow/activity come from one transaction, so the payload is consistent
  // even if IST midnight passed while the items were merged.
  const after = activityDataSchema.parse(await rpc('api_activity', { p_owner_id: ownerId }));
  return syncDataSchema.parse({ serverNow: after.serverNow, today: after.today, results, activity: after.activity });
}

async function registerPush({ rpc, ownerId }: Ctx, p: Payload<'register_push'>) {
  const { endpoint, keys } = p.subscription;
  if (!isAllowedPushEndpoint(endpoint)) throw new ApiError('INVALID_REQUEST', 'unsupported push service endpoint');
  if (!isValidP256dh(keys.p256dh) || !isValidAuthSecret(keys.auth)) throw new ApiError('INVALID_REQUEST', 'malformed push keys');
  return pushDataSchema.parse(
    await rpc('push_register', { p_owner_id: ownerId, p_device_id: p.deviceId, p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth }),
  );
}

async function unregisterPush({ rpc, ownerId }: Ctx, p: Payload<'unregister_push'>) {
  return pushDataSchema.parse(await rpc('push_unregister', { p_owner_id: ownerId, p_device_id: p.deviceId }));
}

async function pushStatus({ rpc, ownerId }: Ctx, p: Payload<'push_status'>) {
  return pushDataSchema.parse(await rpc('push_status', { p_owner_id: ownerId, p_device_id: p.deviceId }));
}

function dispatch(ctx: Ctx, request: ApiRequest): Promise<unknown> {
  switch (request.action) {
    case 'bootstrap':
      return bootstrap(ctx);
    case 'get_date':
      return getDate(ctx, request.payload);
    case 'sync':
      return sync(ctx, request.payload);
    case 'activity':
      return activity(ctx);
    case 'register_push':
      return registerPush(ctx, request.payload);
    case 'unregister_push':
      return unregisterPush(ctx, request.payload);
    case 'push_status':
      return pushStatus(ctx, request.payload);
  }
}

/** Summarises validation issues by path only (never echoes submitted values such as guesses). */
const describeIssues = (error: z.ZodError): string =>
  error.issues
    .slice(0, 5)
    .map((i) => `${i.path.join('.') || '(root)'}: ${i.code}`)
    .join('; ');

// ---------------------------------------------------------------- pipeline
export function createGameApi(deps: GameApiDeps): (req: Request) => Promise<Response> {
  const log = deps.log ?? ((entry) => console.log(JSON.stringify(entry)));
  return async (req) => {
    const started = Date.now();
    const origin = req.headers.get('origin');
    const cors = corsHeaders(origin, deps.allowedOrigins);
    let action = 'unknown';
    const finish = (res: Response, code?: string): Response => {
      log({ fn: 'game-api', action, status: res.status, code: code ?? null, ms: Date.now() - started });
      return res;
    };
    if (!isOriginAllowed(origin, deps.allowedOrigins)) {
      const res = jsonError('INVALID_REQUEST', 'origin not allowed', {});
      return finish(new Response(res.body, { status: 403, headers: res.headers }), 'ORIGIN');
    }
    if (req.method === 'OPTIONS') return finish(new Response(null, { status: 204, headers: cors }));
    if (req.method !== 'POST') {
      const res = jsonError('INVALID_REQUEST', 'use POST', cors);
      return finish(new Response(res.body, { status: 405, headers: res.headers }), 'METHOD');
    }
    try {
      const token = bearerToken(req);
      if (!token) throw new ApiError('UNAUTHENTICATED', 'sign in required');
      let ownerId: string | null;
      try {
        ownerId = await deps.getUserId(token);
      } catch {
        throw new ApiError('TEMPORARILY_UNAVAILABLE', 'authentication service unavailable');
      }
      if (!ownerId) throw new ApiError('UNAUTHENTICATED', 'session is invalid or expired');
      const parsed = apiRequestSchema.safeParse(await readJsonBody(req));
      if (!parsed.success) throw new ApiError('INVALID_REQUEST', `invalid request: ${describeIssues(parsed.error)}`);
      action = parsed.data.action;
      const data = await dispatch({ rpc: deps.rpc, ownerId }, parsed.data);
      return finish(jsonOk(data, cors));
    } catch (e) {
      const err = e instanceof ApiError ? e : e instanceof DbError ? apiErrorFromDb(e) : new ApiError('INTERNAL', 'internal error');
      if (!(e instanceof ApiError) && !(e instanceof DbError)) {
        log({ fn: 'game-api', action, internal: e instanceof Error ? e.name : 'unknown' });
      }
      return finish(jsonError(err.code, err.message, cors), err.code);
    }
  };
}
