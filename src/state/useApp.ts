import { createContext, useContext } from 'react';
import type { ActivitySummary, DateKey } from '@domain/types.ts';
import type { SignInResult } from '@/lib/auth.ts';
import type { TrustedOwner } from '@/lib/db.ts';
import type { DownloadProgress, OfflineStatus } from '@/lib/offline.ts';
import type { SyncStatus } from '@/lib/sync.ts';

export type Phase = 'booting' | 'unconfigured' | 'signed_out' | 'ready';

export type BootstrapState = { status: 'idle' | 'loading' | 'ok' | 'error' | 'content_not_ready'; message: string | null };

export type AppContextValue = {
  phase: Phase;
  owner: TrustedOwner | null;
  hasSession: boolean;
  /** Local play continues; syncing needs a new sign-in. */
  needsReauth: boolean;
  today: DateKey;
  launchDate: DateKey | null;
  windowEnd: DateKey | null;
  /** True when the stored window already reaches today + 13. */
  windowAhead: boolean;
  /** Browser connectivity hint only; it never proves the server is reachable. */
  online: boolean;
  /** Canonical activity with unsynced local attempts overlaid (one row per date/game). */
  activity: ActivitySummary[];
  /** Increments whenever stored data changes. */
  dataVersion: number;
  bootstrap: BootstrapState;
  sync: SyncStatus;
  offline: { status: OfflineStatus | null; shellReady: boolean; download: { running: boolean; progress: DownloadProgress | null } };
  updateReady: boolean;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signOut: (opts: { discard: boolean }) => Promise<{ ok: true } | { ok: false; pending: number }>;
  refresh: () => Promise<void>;
  downloadOffline: () => Promise<void>;
  applyUpdate: () => void;
  requestSync: () => void;
};

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
