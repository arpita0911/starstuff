// Portable HTTP helpers (Web Request/Response only): CORS with an exact-origin allow-list,
// bounded JSON bodies, bearer tokens and the {ok,data}|{ok,error} envelope.
// Spec: STARSTUFF_MASTER_SPECIFICATION.md §10.
import { LIMITS } from './domain/constants.ts';
import type { ApiErrorCode } from './domain/contracts.ts';

export const STATUS: Record<ApiErrorCode, number> = {
  INVALID_REQUEST: 400,
  INVALID_ACTION: 400,
  DATE_NOT_AVAILABLE: 400,
  UNAUTHENTICATED: 401,
  NOT_OWNER: 403,
  CONTENT_NOT_READY: 409,
  INTERNAL: 500,
  TEMPORARILY_UNAVAILABLE: 503,
};

const RETRYABLE: ReadonlySet<ApiErrorCode> = new Set(['INTERNAL', 'TEMPORARILY_UNAVAILABLE']);

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

/** Parses ALLOWED_ORIGINS: comma-separated exact origins, no wildcards, no paths. */
export function parseAllowedOrigins(value: string | undefined): string[] {
  const origins = (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  for (const origin of origins) {
    if (origin.includes('*') || !/^https?:\/\/[^/\s]+$/.test(origin)) {
      throw new Error(`ALLOWED_ORIGINS entry is not an exact origin: ${origin}`);
    }
  }
  return origins;
}

export function corsHeaders(origin: string | null, allowed: readonly string[]): Record<string, string> {
  const headers: Record<string, string> = { Vary: 'Origin' };
  if (origin && allowed.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'authorization, x-client-info, apikey, content-type';
    headers['Access-Control-Max-Age'] = '600';
  }
  return headers;
}

/** Browsers send Origin; non-browser clients (CLI, tests) may omit it and are allowed. */
export function isOriginAllowed(origin: string | null, allowed: readonly string[]): boolean {
  return origin === null || allowed.includes(origin);
}

const baseHeaders = (cors: Record<string, string>): Record<string, string> => ({
  ...cors,
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
});

export function jsonOk(data: unknown, cors: Record<string, string>): Response {
  return new Response(JSON.stringify({ ok: true, data }), { status: 200, headers: baseHeaders(cors) });
}

export function jsonError(code: ApiErrorCode, message: string, cors: Record<string, string>): Response {
  return new Response(JSON.stringify({ ok: false, error: { code, message, retryable: RETRYABLE.has(code) } }), {
    status: STATUS[code],
    headers: baseHeaders(cors),
  });
}

/** Reads a JSON body of at most LIMITS.maxBodyBytes. */
export async function readJsonBody(req: Request): Promise<unknown> {
  const type = req.headers.get('content-type') ?? '';
  if (!/^application\/json\b/i.test(type)) throw new ApiError('INVALID_REQUEST', 'Content-Type must be application/json');
  const declared = Number(req.headers.get('content-length') ?? '0');
  if (declared > LIMITS.maxBodyBytes) throw new ApiError('INVALID_REQUEST', 'request body is too large');
  const reader = req.body?.getReader();
  if (!reader) throw new ApiError('INVALID_REQUEST', 'request body is required');
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > LIMITS.maxBodyBytes) {
      await reader.cancel();
      throw new ApiError('INVALID_REQUEST', 'request body is too large');
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw new ApiError('INVALID_REQUEST', 'request body must be valid UTF-8 JSON');
  }
}

/** Extracts `Authorization: Bearer <token>`; null when absent or malformed. */
export function bearerToken(req: Request): string | null {
  const match = /^Bearer ([A-Za-z0-9._~+/-]+=*)$/.exec(req.headers.get('authorization') ?? '');
  return match?.[1] ?? null;
}

/** Constant-time string comparison for shared secrets. */
export function timingSafeEqual(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let diff = ea.length ^ eb.length;
  const n = Math.max(ea.length, eb.length);
  for (let i = 0; i < n; i += 1) diff |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
  return diff === 0;
}
