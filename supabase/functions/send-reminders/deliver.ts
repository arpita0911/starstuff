// send-reminders pipeline (STARSTUFF_MASTER_SPECIFICATION.md §13). Portable: Web Request/Response
// plus the Rpc port and a `send` port (web-push in production, a fake in tests).
// Called by Supabase Cron (pg_net) at 13:30 UTC = 19:00 IST with the `x-cron-secret` header.
// No CORS (never called by browsers). The secret is checked in constant time before any DB access.
import { z } from 'zod';
import type { Rpc } from '../_shared/database.ts';
import { timingSafeEqual } from '../_shared/http.ts';
import { isAllowedPushEndpoint } from '../_shared/push.ts';
import { REMINDER } from '../_shared/domain/constants.ts';

export interface PushTarget {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

/** Sends one encrypted Web Push message; resolves with the push service status code. */
export type SendPush = (target: PushTarget, payload: string) => Promise<{ statusCode: number }>;

export interface ReminderDeps {
  rpc: Rpc;
  send: SendPush;
  cronSecret: string;
  /** Test hook: evaluate the claim at this instant instead of the database clock. */
  now?: () => Date;
  log?: (entry: Record<string, unknown>) => void;
}

const claimSchema = z.object({
  playDate: z.string(),
  skipped: z.string().nullable(),
  deliveries: z.array(z.object({ subscriptionId: z.string(), endpoint: z.string(), p256dh: z.string(), auth: z.string() })),
});

/** The fixed notification payload; the tag makes repeated deliveries collapse on the device. */
export const reminderPayload = (playDate: string): string =>
  JSON.stringify({ title: REMINDER.title, body: REMINDER.body, url: REMINDER.url, tag: `${REMINDER.tagPrefix}${playDate}` });

const statusOf = (e: unknown): number | null => {
  const code = (e as { statusCode?: unknown } | null)?.statusCode;
  return typeof code === 'number' ? code : null;
};

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export function createReminderHandler(deps: ReminderDeps): (req: Request) => Promise<Response> {
  const log = deps.log ?? ((entry) => console.log(JSON.stringify(entry)));
  return async (req) => {
    if (req.method !== 'POST') return json(405, { ok: false });
    if (deps.cronSecret.length < 32 || !timingSafeEqual(req.headers.get('x-cron-secret') ?? '', deps.cronSecret)) {
      return json(401, { ok: false });
    }
    try {
      const claim = claimSchema.parse(await deps.rpc('reminder_claim', { p_now: deps.now ? deps.now().toISOString() : null }));
      let sent = 0;
      let failed = 0;
      let removed = 0;
      const payload = reminderPayload(claim.playDate);
      for (const d of claim.deliveries) {
        let status: 'sent' | 'failed' = 'failed';
        let code: number | null = null;
        if (isAllowedPushEndpoint(d.endpoint)) {
          try {
            code = (await deps.send({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, payload)).statusCode;
            status = code >= 200 && code < 300 ? 'sent' : 'failed';
          } catch (e) {
            code = statusOf(e);
          }
        }
        const outcome = z
          .object({ removed: z.boolean() })
          .parse(await deps.rpc('reminder_record', { p_subscription_id: d.subscriptionId, p_play_date: claim.playDate, p_status: status, p_status_code: code }));
        if (outcome.removed) removed += 1;
        else if (status === 'sent') sent += 1;
        else failed += 1;
      }
      const summary = { playDate: claim.playDate, skipped: claim.skipped, sent, failed, removed };
      log({ fn: 'send-reminders', ...summary });
      return json(200, { ok: true, data: summary });
    } catch (e) {
      log({ fn: 'send-reminders', error: e instanceof Error ? e.name : 'unknown' });
      return json(500, { ok: false });
    }
  };
}
