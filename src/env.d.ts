/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Supabase project URL (public). */
  readonly VITE_SUPABASE_URL?: string;
  /** Supabase publishable / anon key (public by design). */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  /** Web Push VAPID public key (optional; reminders are unavailable without it). */
  readonly VITE_VAPID_PUBLIC_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare const __APP_VERSION__: string;
