// Settings: account, offline downloads and reminders (real Web Push). Installing the app is left to
// the browser's own Install / Add to Home Screen (manifest, icons and service worker are unchanged).
import { ArrowLeft, Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog } from '@/components/Dialog.tsx';
import { IconButton } from '@/components/IconButton.tsx';
import { StatusBanner } from '@/components/StatusBanner.tsx';
import { formatShortDate } from '@/lib/format.ts';
import { disableReminders, enableReminders, getReminderPref, reconcileReminders, reminderCapability, type ReminderCapability } from '@/lib/notifications.ts';
import { useApp } from '@/state/useApp.ts';

export function SettingsPage() {
  const navigate = useNavigate();
  return (
    <div className="page-enter">
      <header className="game-header">
        <IconButton label="Back" onClick={() => navigate('/today')}>
          <ArrowLeft size={22} strokeWidth={1.7} />
        </IconButton>
        <h1 tabIndex={-1}>Settings</h1>
        <span />
      </header>
      <StatusBanner />
      <AccountGroup />
      <OfflineGroup />
      <RemindersGroup />
    </div>
  );
}

function AccountGroup() {
  const { owner, signOut, sync } = useApp();
  const [confirm, setConfirm] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  async function start(discard: boolean) {
    setBusy(true);
    try {
      const r = await signOut({ discard });
      if (!r.ok) setConfirm(r.pending);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="settings-group" aria-labelledby="account-h">
      <h2 id="account-h">Account</h2>
      <div className="settings-card">
        <div className="settings-row account-row">
          <div className="row-text">
            <span className="row-title">{owner?.email}</span>
            <span className="row-caption">{sync.pending > 0 ? `${sync.pending} ${sync.pending === 1 ? 'game' : 'games'} waiting to sync` : 'Signed in on this device'}</span>
          </div>
          {/* aria-disabled (not disabled) keeps focus here while syncing, so the dialog can return it. */}
          <button type="button" className="btn btn-secondary" style={{ minHeight: 44 }} aria-disabled={busy} onClick={() => !busy && void start(false)}>
            {busy ? 'Syncing…' : 'Sign out'}
          </button>
        </div>
      </div>
      <Dialog open={confirm !== null} onClose={() => setConfirm(null)} title="Sign out without syncing?">
        <div className="dialog-body">
          <p className="muted">
            {confirm === 1 ? '1 game hasn’t' : `${confirm ?? 0} games haven’t`} synced yet. Signing out removes them from this device. Connect to the internet first to keep them.
          </p>
          <div className="dialog-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setConfirm(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                setConfirm(null);
                // Let the dialog close (and its history entry pop) before the route changes.
                setTimeout(() => void start(true), 60);
              }}
            >
              Discard and sign out
            </button>
          </div>
        </div>
      </Dialog>
    </section>
  );
}

function OfflineGroup() {
  const { offline, downloadOffline, online, sync, hasSession } = useApp();
  const status = offline.status;
  const progress = offline.download.progress;
  let caption: string;
  if (!offline.shellReady) caption = 'Preparing offline access';
  else if (status?.readyThrough) caption = `Available offline through ${formatShortDate(status.readyThrough)}`;
  else caption = 'Not downloaded yet';
  return (
    <section className="settings-group" aria-labelledby="offline-h">
      <h2 id="offline-h">Offline</h2>
      <div className="settings-card">
        <div className="settings-row stacked">
          <div className="row-text">
            <span className="row-title" data-testid="offline-status">
              {caption}
            </span>
            <span className="row-caption">
              {offline.download.running && progress
                ? `Downloading photos ${progress.done} of ${progress.total}…`
                : status && status.missingPhotos > 0
                  ? `${status.missingPhotos} ${status.missingPhotos === 1 ? 'photo' : 'photos'} still to download.`
                  : 'Upcoming games and their photos are kept on this device.'}
              {sync.pending > 0 ? ` ${sync.pending} waiting to sync.` : ''}
            </span>
          </div>
          <button type="button" className="btn btn-secondary btn-block" disabled={offline.download.running || !online || !hasSession} onClick={() => void downloadOffline()}>
            <Download size={18} strokeWidth={1.8} aria-hidden="true" />
            {offline.download.running ? 'Downloading…' : 'Download offline games'}
          </button>
          <span className="row-caption">Browsers can clear offline data when storage runs low. Synced progress is restored when you sign in.</span>
        </div>
      </div>
    </section>
  );
}

function capabilityText(c: ReminderCapability, enabled: boolean): string {
  switch (c.kind) {
    case 'not_configured':
      return 'Reminders aren’t configured for this app yet.';
    case 'insecure':
      return 'Reminders need a secure (HTTPS) connection.';
    case 'unsupported':
      return 'This browser doesn’t support notifications.';
    case 'ios_needs_install':
      return 'On iPhone, add Starstuff to your Home Screen first (iOS 16.4 or later), then turn reminders on from there.';
    case 'supported':
      if (c.permission === 'denied') return 'Notifications are blocked for Starstuff. Allow them in your browser or system settings.';
      return enabled ? 'On for this device.' : 'Off for this device.';
  }
}

function RemindersGroup() {
  const { owner, online, hasSession } = useApp();
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [capability, setCapability] = useState<ReminderCapability>(() => reminderCapability());

  useEffect(() => {
    if (!owner) return;
    let cancelled = false;
    void getReminderPref(owner).then((p) => !cancelled && setEnabled(p.enabled));
    if (online && hasSession && reminderCapability().kind === 'supported') {
      void reconcileReminders(owner).then((v) => !cancelled && setEnabled(v));
    }
    return () => {
      cancelled = true;
    };
  }, [owner, online, hasSession]);

  async function toggle() {
    if (!owner || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const r = enabled ? await disableReminders(owner) : await enableReminders(owner);
      if (r.ok) setEnabled(r.enabled);
      else setMessage(r.message);
    } finally {
      setCapability(reminderCapability());
      setBusy(false);
    }
  }

  const usable = capability.kind === 'supported' && capability.permission !== 'denied';
  return (
    <section className="settings-group" aria-labelledby="reminders-h">
      <h2 id="reminders-h">Reminders</h2>
      <div className="settings-card">
        <div className="settings-row">
          <div className="row-text">
            <span className="row-title" id="reminder-label">
              Daily reminder
            </span>
            <span className="row-caption">Daily at 7 PM IST, only if games are unfinished</span>
          </div>
          <button
            type="button"
            role="switch"
            className="switch"
            aria-checked={enabled}
            aria-labelledby="reminder-label"
            aria-describedby="reminder-status"
            disabled={busy || (!enabled && (!usable || !online || !hasSession))}
            onClick={() => void toggle()}
          />
        </div>
        <div className="settings-row">
          <p className="row-caption" id="reminder-status" role="status">
            {message ?? capabilityText(capability, enabled)}
            {!message && usable && !enabled && (!online || !hasSession) ? ' Connect to turn reminders on.' : ''}
          </p>
        </div>
      </div>
    </section>
  );
}
