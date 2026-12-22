// The only Supabase client in the browser: publishable key + Auth session. There is no direct
// table access (RLS has no client policies); all data goes through the game-api Edge Function.
// The session is persisted in localStorage under the namespaced key `starstuff-auth-v1` and
// refreshed automatically while online. Spec: master §11, P2.4.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getConfig } from './env.ts';

export const AUTH_STORAGE_KEY = 'starstuff-auth-v1';

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (client) return client;
  const config = getConfig();
  if (!config) throw new Error('Starstuff is not configured');
  client = createClient(config.supabaseUrl, config.supabaseKey, {
    auth: {
      storageKey: AUTH_STORAGE_KEY,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}
