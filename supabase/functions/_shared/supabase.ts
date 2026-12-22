// Production bindings of the database and auth ports to supabase-js with the service-role key.
// Server-only: the service key is read from the Edge Function environment and never leaves it.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { toDbError, type GetUserId, type Rpc } from './database.ts';

export function createServiceClient(url: string, serviceRoleKey: string): SupabaseClient {
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export function supabaseRpc(client: SupabaseClient): Rpc {
  return async (fn, args) => {
    const { data, error } = await client.rpc(fn, args);
    if (error) throw toDbError(error.message, error.code);
    return data;
  };
}

/** Strict token check through Supabase Auth (`auth.getUser(token)`): no local JWT decoding. */
export function supabaseGetUserId(client: SupabaseClient): GetUserId {
  return async (token) => {
    const { data, error } = await client.auth.getUser(token);
    if (error || !data.user) return null;
    return data.user.id;
  };
}

/** Reads a required environment variable (Deno or Node). */
export function requireEnv(name: string): string {
  const deno = (globalThis as { Deno?: { env: { get(n: string): string | undefined } } }).Deno;
  const value = deno ? deno.env.get(name) : (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env[name];
  if (!value) throw new Error(`missing required environment variable ${name}`);
  return value;
}
