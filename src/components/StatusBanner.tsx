// One compact status line, only when relevant: update ready, sign-in needed, offline, sync problems.
// It never claims progress is synced while work is pending.
import { CloudOff, RefreshCw, TriangleAlert, WifiOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '@/state/useApp.ts';
import { formatShortDate } from '@/lib/format.ts';

export function StatusBanner() {
  const { updateReady, applyUpdate, needsReauth, online, sync, offline, requestSync } = useApp();
  const unsynced = sync.pending;
  const plural = (n: number) => (n === 1 ? '1 game' : `${n} games`);

  if (updateReady) {
    return (
      <div className="status-banner" role="status">
        <RefreshCw size={18} strokeWidth={1.7} aria-hidden="true" />
        <span className="banner-text">Update ready.</span>
        <button type="button" onClick={applyUpdate}>
          Update
        </button>
      </div>
    );
  }
  if (needsReauth) {
    return (
      <div className="status-banner warn" role="status">
        <TriangleAlert size={18} strokeWidth={1.7} aria-hidden="true" />
        <span className="banner-text">Sign in again to sync your progress.</span>
        <Link to="/login?reauth=1">Sign in</Link>
      </div>
    );
  }
  if (!online) {
    const through = offline.status?.readyThrough && offline.shellReady ? ` · available through ${formatShortDate(offline.status.readyThrough)}` : '';
    return (
      <div className="status-banner" role="status">
        <WifiOff size={18} strokeWidth={1.7} aria-hidden="true" />
        <span className="banner-text">
          Offline{through}
          {unsynced > 0 ? ` · ${plural(unsynced)} waiting to sync` : ''}
        </span>
      </div>
    );
  }
  if (sync.failed > 0) {
    return (
      <div className="status-banner error" role="alert">
        <TriangleAlert size={18} strokeWidth={1.7} aria-hidden="true" />
        <span className="banner-text">{plural(sync.failed)} couldn’t be synced.</span>
      </div>
    );
  }
  if (unsynced > 0 && (sync.state === 'waiting' || sync.state === 'offline' || sync.state === 'error')) {
    return (
      <div className="status-banner" role="status">
        <CloudOff size={18} strokeWidth={1.7} aria-hidden="true" />
        <span className="banner-text">{plural(unsynced)} waiting to sync.</span>
        <button type="button" onClick={requestSync}>
          Retry
        </button>
      </div>
    );
  }
  return null;
}
