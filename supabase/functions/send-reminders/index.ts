// Supabase Edge Function entry point: POST /functions/v1/send-reminders (cron only).
// verify_jwt is disabled in supabase/config.jsonc; access requires the x-cron-secret header.
import * as webpush from 'web-push';
import { createServiceClient, requireEnv, supabaseRpc } from '../_shared/supabase.ts';
import { createReminderHandler, type SendPush } from './deliver.ts';

const client = createServiceClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'));
webpush.setVapidDetails(requireEnv('VAPID_SUBJECT'), requireEnv('VAPID_PUBLIC_KEY'), requireEnv('VAPID_PRIVATE_KEY'));

const send: SendPush = async (target, payload) => {
  const res = await webpush.sendNotification(target, payload, { TTL: 4 * 60 * 60, urgency: 'normal' });
  return { statusCode: res.statusCode };
};

Deno.serve(createReminderHandler({ rpc: supabaseRpc(client), send, cronSecret: requireEnv('CRON_SECRET') }));
