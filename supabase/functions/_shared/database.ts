// Database port used by the Edge handlers. Production binds it to supabase-js (service role, via
// PostgREST RPC: see supabase.ts); integration tests bind it to a pg connection running as
// service_role against the same SQL functions. Handlers never see credentials or SQL.

/** Calls a public SQL function with named arguments and returns its JSON result. */
export type Rpc = (fn: RpcName, args: Record<string, unknown>) => Promise<unknown>;

/** Resolves a bearer access token to a user id, or null when it is invalid or expired. */
export type GetUserId = (accessToken: string) => Promise<string | null>;

export type RpcName =
  | 'api_bootstrap'
  | 'api_get_date'
  | 'api_activity'
  | 'api_sync_context'
  | 'merge_attempt'
  | 'push_register'
  | 'push_unregister'
  | 'push_status'
  | 'reminder_claim'
  | 'reminder_record'
  | 'import_pack'
  | 'content_status'
  | 'provision_owner'
  | 'owner_status'
  | 'ensure_schedule';

/** A typed error raised by SQL as `STARSTUFF:<CODE>: <detail>`. */
export class DbError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'DbError';
    this.code = code;
  }
}

const TYPED = /^STARSTUFF:([A-Z_]+): ([\s\S]*)$/;

/** Converts a raw database error message into a DbError (code INTERNAL when untyped). */
export function toDbError(message: string, sqlState?: string): DbError {
  const match = TYPED.exec(message);
  if (match) return new DbError(match[1] ?? 'INTERNAL', match[2] ?? '');
  if (sqlState === '42501') return new DbError('FORBIDDEN', 'database permission denied');
  return new DbError('INTERNAL', 'database error');
}
