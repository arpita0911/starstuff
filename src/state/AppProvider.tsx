// App orchestration: owner/auth, the trusted IST day (with rollover), canonical + local activity,
// sync and offline readiness, and the service-worker update prompt. Components derive everything
// else (streaks, stats, calendar, journal) from `activity` with the shared domain.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PREFETCH_DAYS } from '@domain/constants.ts';
import { dateAdd } from '@domain/dates.ts';
import type { ActivitySummary, DateKey } from '@domain/types.ts';
import { ApiFailure, describeFailure } from '@/lib/api.ts';
import { onSessionChange, restore, signIn as authSignIn, signOutLocal, type SignInResult } from '@/lib/auth.ts';
import { msUntilNextIstMidnight, setOffset, todayIst } from '@/lib/clock.ts';
import { getOwnerMeta, listActivity, listAttempts, type TrustedOwner } from '@/lib/db.ts';
import { getConfig } from '@/lib/env.ts';
import { on } from '@/lib/events.ts';
import { downloadWindowMedia, offlineStatus, runBootstrap, type DownloadProgress, type OfflineStatus } from '@/lib/offline.ts';
import { overlayActivity } from '@/lib/progress.ts';
import { applyUpdate as pwaApplyUpdate, isShellReady, isUpdateReady, onPwaChange } from '@/lib/pwa.ts';
import { getSyncStatus, onSyncStatus, requestSync, startSync, stopSync, syncNow, type SyncStatus } from '@/lib/sync.ts';
import { AppContext, type AppContextValue, type BootstrapState, type Phase } from './useApp.ts';

const STALE_BOOTSTRAP_MS = 60 * 60 * 1000;

export function AppProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>(() => (getConfig() ? 'booting' : 'unconfigured'));
  const [owner, setOwner] = useState<TrustedOwner | null>(null);
  const [hasSession, setHasSession] = useState(false);
  const [today, setToday] = useState<DateKey>(() => todayIst());
  const [launchDate, setLaunchDate] = useState<DateKey | null>(null);
  const [windowEnd, setWindowEnd] = useState<DateKey | null>(null);
  const [online, setOnline] = useState(() => navigator.onLine !== false);
  const [activity, setActivity] = useState<ActivitySummary[]>([]);
  const [dataVersion, setDataVersion] = useState(0);
  const [bootstrap, setBootstrap] = useState<BootstrapState>({ status: 'idle', message: null });
  const [sync, setSync] = useState<SyncStatus>(getSyncStatus());
  const [offline, setOffline] = useState<OfflineStatus | null>(null);
  const [download, setDownload] = useState<{ running: boolean; progress: DownloadProgress | null }>({ running: false, progress: null });
  const [shellReady, setShellReady] = useState(isShellReady());
  const [updateReady, setUpdateReady] = useState(isUpdateReady());
  const lastBootstrapAt = useRef<number>(0);
  const ownerRef = useRef<TrustedOwner | null>(null);
  ownerRef.current = owner;

  // ---------------------------------------------------------------- data loading
  const reloadActivity = useCallback(async () => {
    const o = ownerRef.current;
    if (!o) return;
    const [canonical, attempts] = await Promise.all([listActivity(o.ownerId), listAttempts(o.ownerId)]);
    setActivity(overlayActivity(canonical, attempts));
    const meta = await getOwnerMeta(o.ownerId);
    setLaunchDate(meta.launchDate);
    setWindowEnd(meta.windowEnd);
    setDataVersion((v) => v + 1);
  }, []);

  const refreshOffline = useCallback(async () => {
    const o = ownerRef.current;
    if (!o) return;
    const meta = await getOwnerMeta(o.ownerId);
    setOffline(await offlineStatus(o.ownerId, todayIst(), meta.windowEnd));
  }, []);

  const downloadOffline = useCallback(async () => {
    const o = ownerRef.current;
    if (!o) return;
    setDownload({ running: true, progress: null });
    try {
      await downloadWindowMedia(o.ownerId, todayIst(), (p) => setDownload({ running: true, progress: p }));
    } finally {
      setDownload((d) => ({ running: false, progress: d.progress }));
      await refreshOffline();
    }
  }, [refreshOffline]);

  const refresh = useCallback(async (): Promise<void> => {
    const o = ownerRef.current;
    if (!o) return;
    setBootstrap((b) => ({ status: 'loading', message: b.message }));
    try {
      await runBootstrap(o.ownerId);
      lastBootstrapAt.current = Date.now();
      setBootstrap({ status: 'ok', message: null });
      setToday(todayIst());
      await reloadActivity();
      requestSync(0);
      void downloadOffline();
    } catch (e) {
      if (e instanceof ApiFailure && e.code === 'CONTENT_NOT_READY') setBootstrap({ status: 'content_not_ready', message: null });
      else setBootstrap({ status: 'error', message: describeFailure(e) });
      if (e instanceof ApiFailure && e.needsReauth) setHasSession(false);
    }
  }, [downloadOffline, reloadActivity]);

  // ---------------------------------------------------------------- boot
  useEffect(() => {
    if (phase !== 'booting') return;
    let cancelled = false;
    void (async () => {
      const restored = await restore();
      if (cancelled) return;
      if (!restored.owner) {
        setPhase('signed_out');
        return;
      }
      const meta = await getOwnerMeta(restored.owner.ownerId);
      setOffset(meta.clockOffsetMs);
      setToday(todayIst());
      setOwner(restored.owner);
      ownerRef.current = restored.owner;
      setHasSession(restored.hasSession);
      await reloadActivity();
      await refreshOffline();
      setPhase('ready');
      if (restored.hasSession) {
        startSync(restored.owner.ownerId);
        void refresh();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [phase, refresh, refreshOffline, reloadActivity]);

  // Session changes (token refresh, refresh failure, sign-in in another tab).
  useEffect(() => {
    if (phase === 'unconfigured') return;
    return onSessionChange((session, userId) => {
      const o = ownerRef.current;
      const valid = session && !!o && userId === o.ownerId;
      setHasSession(valid);
      if (valid && o && getSyncStatus().state === 'needs_auth') {
        startSync(o.ownerId);
      }
    });
  }, [phase]);

  // ---------------------------------------------------------------- events
  useEffect(() => {
    const offs = [
      on('data', () => void reloadActivity()),
      on('offline', () => void refreshOffline()),
      onSyncStatus(setSync),
      onPwaChange(() => {
        setUpdateReady(isUpdateReady());
        setShellReady(isShellReady());
      }),
    ];
    return () => offs.forEach((off) => off());
  }, [reloadActivity, refreshOffline]);

  const checkDay = useCallback(() => {
    const t = todayIst();
    setToday((prev) => (prev === t ? prev : t));
  }, []);

  // Online/offline, focus and resume: re-check the IST day, sync, and refresh a stale window.
  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      requestSync(0);
      if (ownerRef.current && Date.now() - lastBootstrapAt.current > STALE_BOOTSTRAP_MS) void refresh();
    };
    const onOffline = () => setOnline(false);
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      checkDay();
      requestSync(0);
      if (ownerRef.current && navigator.onLine !== false && Date.now() - lastBootstrapAt.current > STALE_BOOTSTRAP_MS) void refresh();
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    const interval = setInterval(checkDay, 60_000);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      clearInterval(interval);
    };
  }, [checkDay, refresh]);

  // Exact timeout for the next IST midnight (no visual timer).
  useEffect(() => {
    const timer = setTimeout(checkDay, msUntilNextIstMidnight() + 250);
    return () => clearTimeout(timer);
  }, [today, checkDay]);

  // A new day: the window shifts, so refresh it when online and recompute offline readiness.
  const firstDay = useRef(today);
  useEffect(() => {
    if (today === firstDay.current) return;
    firstDay.current = today;
    void refreshOffline();
    if (ownerRef.current && navigator.onLine !== false && hasSession) void refresh();
  }, [today, hasSession, refresh, refreshOffline]);

  // ---------------------------------------------------------------- actions
  const signIn = useCallback(
    async (email: string, password: string): Promise<SignInResult> => {
      const result = await authSignIn(email, password);
      if (!result.ok) return result;
      setOwner(result.owner);
      ownerRef.current = result.owner;
      setHasSession(true);
      const meta = await getOwnerMeta(result.owner.ownerId);
      setOffset(meta.clockOffsetMs || 0);
      setToday(todayIst());
      lastBootstrapAt.current = result.contentReady ? Date.now() : 0;
      setBootstrap(result.contentReady ? { status: 'ok', message: null } : { status: 'content_not_ready', message: null });
      await reloadActivity();
      await refreshOffline();
      setPhase('ready');
      startSync(result.owner.ownerId);
      if (result.contentReady) void downloadOffline();
      return result;
    },
    [downloadOffline, refreshOffline, reloadActivity],
  );

  const signOut = useCallback(async (opts: { discard: boolean }): Promise<{ ok: true } | { ok: false; pending: number }> => {
    const o = ownerRef.current;
    if (!o) return { ok: true };
    if (!opts.discard) {
      const s = await syncNow();
      const unsynced = s.pending + s.failed;
      if (unsynced > 0) return { ok: false, pending: unsynced };
    }
    stopSync();
    await signOutLocal(o.ownerId);
    setOwner(null);
    ownerRef.current = null;
    setHasSession(false);
    setActivity([]);
    setOffline(null);
    setLaunchDate(null);
    setWindowEnd(null);
    setBootstrap({ status: 'idle', message: null });
    setPhase('signed_out');
    return { ok: true };
  }, []);

  const applyUpdate = useCallback(() => {
    void pwaApplyUpdate(async () => {
      // Everything submitted is already committed to IndexedDB; give drafts a moment to flush.
      window.dispatchEvent(new Event('starstuff:flush'));
      await new Promise((r) => setTimeout(r, 200));
    });
  }, []);

  const needsReauth = phase === 'ready' && (sync.state === 'needs_auth' || (!hasSession && online));
  const windowAhead = windowEnd ? windowEnd >= dateAdd(today, PREFETCH_DAYS) : false;

  const value = useMemo<AppContextValue>(
    () => ({
      phase,
      owner,
      hasSession,
      needsReauth,
      today,
      launchDate,
      windowEnd,
      windowAhead,
      online,
      activity,
      dataVersion,
      bootstrap,
      sync,
      offline: { status: offline, shellReady, download },
      updateReady,
      signIn,
      signOut,
      refresh,
      downloadOffline,
      applyUpdate,
      requestSync: () => requestSync(0),
    }),
    [phase, owner, hasSession, needsReauth, today, launchDate, windowEnd, windowAhead, online, activity, dataVersion, bootstrap, sync, offline, shellReady, download, updateReady, signIn, signOut, refresh, downloadOffline, applyUpdate],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
