// Typed client for the game-api Edge Function (docs/API.md). Every response envelope is validated
// with the shared Zod contracts; transport failures, timeouts and HTTP error envelopes are mapped to
// one ApiFailure type. Credentials and request bodies are never logged.
import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js';
import type { z } from 'zod';
import {
  activityDataSchema,
  apiErrorSchema,
  apiSuccessSchema,
  bootstrapDataSchema,
  getDateDataSchema,
  pushDataSchema,
  syncDataSchema,
  type ActivityData,
  type ApiErrorCode,
  type BootstrapData,
  type GetDateData,
  type SyncData,
} from '@domain/contracts.ts';
import type { AttemptSnapshot, DateKey } from '@domain/types.ts';
import { calibrate } from './clock.ts';
import { getSupabase } from './supabase.ts';

export type FailureKind = 'http' | 'network' | 'timeout' | 'aborted' | 'invalid_response' | 'no_session';

export class ApiFailure extends Error {
  readonly kind: FailureKind;
  readonly code: ApiErrorCode | null;
  readonly status: number | null;
  readonly retryable: boolean;
  constructor(kind: FailureKind, message: string, opts: { code?: ApiErrorCode | null; status?: number | null; retryable?: boolean } = {}) {
    super(message);
    this.name = 'ApiFailure';
    this.kind = kind;
    this.code = opts.code ?? null;
    this.status = opts.status ?? null;
    this.retryable = opts.retryable ?? (kind === 'network' || kind === 'timeout');
  }
  /** The session is missing, invalid or expired: sign in again (local data is kept). */
  get needsReauth(): boolean {
    return this.kind === 'no_session' || this.code === 'UNAUTHENTICATED';
  }
}

const DEFAULT_TIMEOUT_MS = 20_000;

type CallOptions = { signal?: AbortSignal; timeoutMs?: number };

async function errorFromResponse(response: Response): Promise<ApiFailure> {
  try {
    const parsed = apiErrorSchema.safeParse(await response.json());
    if (parsed.success) {
      const { code, message, retryable } = parsed.data.error;
      return new ApiFailure('http', message, { code, status: response.status, retryable });
    }
  } catch {
    // fall through: not a JSON envelope (for example a gateway page while the project is paused)
  }
  const retryable = response.status >= 500 || response.status === 429;
  return new ApiFailure('http', `server responded ${response.status}`, { status: response.status, retryable });
}

/** Invokes one game-api action and validates the success envelope. */
async function call<S extends z.ZodType>(action: string, payload: unknown, schema: S, opts: CallOptions = {}): Promise<z.infer<S>> {
  const supabase = getSupabase();
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) throw new ApiFailure('no_session', 'sign in required', { retryable: false });
  const sentAt = Date.now();
  const { data, error } = await supabase.functions.invoke('game-api', {
    body: { action, payload },
    ...(opts.signal ? { signal: opts.signal } : {}),
    timeout: opts.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  });
  const receivedAt = Date.now();
  if (error) {
    if (error instanceof FunctionsHttpError) throw await errorFromResponse(error.context as Response);
    if (error instanceof FunctionsRelayError) throw new ApiFailure('http', 'relay error', { status: 502, retryable: true });
    if (error instanceof FunctionsFetchError) {
      if (opts.signal?.aborted) throw new ApiFailure('aborted', 'request cancelled', { retryable: false });
      const cause = (error.context as { name?: string } | undefined)?.name;
      if (cause === 'AbortError' || cause === 'TimeoutError') throw new ApiFailure('timeout', 'the server took too long to respond');
      throw new ApiFailure('network', 'could not reach the server');
    }
    throw new ApiFailure('network', 'could not reach the server');
  }
  const parsed = apiSuccessSchema(schema).safeParse(data);
  if (!parsed.success) throw new ApiFailure('invalid_response', 'unexpected response from the server', { retryable: true });
  const result = (parsed.data as { data: z.infer<S> }).data;
  const serverNow = (result as { serverNow?: unknown }).serverNow;
  if (typeof serverNow === 'string') calibrate(serverNow, sentAt, receivedAt);
  return result;
}

export const api = {
  bootstrap: (opts?: CallOptions): Promise<BootstrapData> => call('bootstrap', {}, bootstrapDataSchema, { timeoutMs: 30_000, ...opts }),
  getDate: (date: DateKey, opts?: CallOptions): Promise<GetDateData> => call('get_date', { date }, getDateDataSchema, opts),
  sync: (snapshots: AttemptSnapshot[], opts?: CallOptions): Promise<SyncData> => call('sync', { snapshots }, syncDataSchema, opts),
  activity: (opts?: CallOptions): Promise<ActivityData> => call('activity', {}, activityDataSchema, opts),
  registerPush: (deviceId: string, subscription: { endpoint: string; keys: { p256dh: string; auth: string } }, opts?: CallOptions) =>
    call('register_push', { deviceId, subscription }, pushDataSchema, opts),
  unregisterPush: (deviceId: string, opts?: CallOptions) => call('unregister_push', { deviceId }, pushDataSchema, opts),
  pushStatus: (deviceId: string, opts?: CallOptions) => call('push_status', { deviceId }, pushDataSchema, opts),
};

export function describeFailure(e: unknown): string {
  if (e instanceof ApiFailure) {
    if (e.needsReauth) return 'Sign in again to sync your progress.';
    if (e.kind === 'network') return "Couldn't reach Starstuff. Check your connection.";
    if (e.kind === 'timeout') return 'The server is taking too long. Try again in a moment.';
    if (e.code === 'TEMPORARILY_UNAVAILABLE' || e.code === 'INTERNAL' || (e.status ?? 0) >= 500) {
      return 'Starstuff is temporarily unavailable. Try again in a moment.';
    }
    if (e.code === 'DATE_NOT_AVAILABLE') return 'This day isn’t available.';
    if (e.code === 'NOT_OWNER') return 'This app is private.';
  }
  return 'Something went wrong. Try again.';
}
