// Public build configuration. Only the three VITE_ values below are ever read in the browser;
// service keys, the VAPID private key and the cron secret never reach the client.
// Spec: PHASE_2_FRONTEND_INTEGRATION_PROMPT.md P2.0.

export type AppConfig = {
  supabaseUrl: string;
  supabaseKey: string;
  /** Null when reminders are not configured for this build. */
  vapidPublicKey: string | null;
};

const looksLikePlaceholder = (v: string): boolean => /^<.*>$/.test(v) || v.trim() === '';

function validUrl(v: string): boolean {
  try {
    const u = new URL(v);
    return (u.protocol === 'https:' || u.protocol === 'http:') && !u.pathname.replace(/\/+$/, '');
  } catch {
    return false;
  }
}

/** Reads and validates the build configuration; null means "not configured yet". */
export function readConfig(env: ImportMetaEnv = import.meta.env): AppConfig | null {
  const url = env.VITE_SUPABASE_URL?.trim() ?? '';
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';
  if (!url || !key || looksLikePlaceholder(url) || looksLikePlaceholder(key) || !validUrl(url)) return null;
  const vapid = env.VITE_VAPID_PUBLIC_KEY?.trim() ?? '';
  return {
    supabaseUrl: url.replace(/\/+$/, ''),
    supabaseKey: key,
    vapidPublicKey: vapid && !looksLikePlaceholder(vapid) && /^[A-Za-z0-9_-]{40,}$/.test(vapid) ? vapid : null,
  };
}

let cached: AppConfig | null | undefined;
export function getConfig(): AppConfig | null {
  if (cached === undefined) cached = readConfig();
  return cached;
}
