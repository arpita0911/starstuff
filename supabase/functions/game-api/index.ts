// Supabase Edge Function entry point: POST /functions/v1/game-api.
// verify_jwt is disabled in supabase/config.jsonc because handlers.ts validates every bearer token
// with supabase.auth.getUser(token) and the SQL layer re-checks the provisioned owner.
import { parseAllowedOrigins } from '../_shared/http.ts';
import { createServiceClient, requireEnv, supabaseGetUserId, supabaseRpc } from '../_shared/supabase.ts';
import { createGameApi } from './handlers.ts';

const client = createServiceClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'));

const handler = createGameApi({
  rpc: supabaseRpc(client),
  getUserId: supabaseGetUserId(client),
  allowedOrigins: parseAllowedOrigins(Deno.env.get('ALLOWED_ORIGINS')),
});

Deno.serve(handler);
