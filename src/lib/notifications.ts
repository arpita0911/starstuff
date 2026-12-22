// Optional daily reminder (master §13, P2.5): real Web Push only. The switch turns on only after the
// browser subscription exists AND the server confirmed register_push. Nothing is scheduled locally.
import type { TrustedOwner } from './db.ts';
import { getDeviceId, getPreference, setPreference } from './db.ts';
import { api, ApiFailure } from './api.ts';
import { getConfig } from './env.ts';
import { isIos, isStandalone } from './install.ts';

export type ReminderCapability =
  | { kind: 'supported'; permission: NotificationPermission }
  | { kind: 'not_configured' }
  | { kind: 'insecure' }
  | { kind: 'unsupported' }
  | { kind: 'ios_needs_install' };

/** What this browser/device can do right now. */
export function reminderCapability(): ReminderCapability {
  if (!getConfig()?.vapidPublicKey) return { kind: 'not_configured' };
  if (!window.isSecureContext) return { kind: 'insecure' };
  const hasApis = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (isIos() && !isStandalone()) return { kind: 'ios_needs_install' };
  if (!hasApis) return { kind: 'unsupported' };
  return { kind: 'supported', permission: Notification.permission };
}

/** URL-safe base64 VAPID public key -> Uint8Array for PushManager.subscribe. */
export function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

const PREF = 'reminders';
type ReminderPref = { enabled: boolean; pendingUnregister: boolean };

export async function getReminderPref(owner: TrustedOwner): Promise<ReminderPref> {
  return (await getPreference<ReminderPref>(owner.ownerId, PREF)) ?? { enabled: false, pendingUnregister: false };
}

async function setReminderPref(owner: TrustedOwner, pref: ReminderPref): Promise<void> {
  await setPreference(owner.ownerId, PREF, pref);
}

export type ReminderResult = { ok: true; enabled: boolean } | { ok: false; message: string };

/** Must be called from a click handler (user gesture). */
export async function enableReminders(owner: TrustedOwner): Promise<ReminderResult> {
  const config = getConfig();
  if (!config?.vapidPublicKey) return { ok: false, message: 'Reminders aren’t configured for this app yet.' };
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return { ok: false, message: permission === 'denied' ? 'Notifications are blocked. Allow them in your browser settings.' : 'Notifications weren’t allowed.' };
  }
  let subscription: PushSubscription | null = null;
  try {
    const registration = await navigator.serviceWorker.ready;
    subscription =
      (await registration.pushManager.getSubscription()) ??
      (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(config.vapidPublicKey) }));
    const json = subscription.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) throw new Error('incomplete subscription');
    const res = await api.registerPush(await getDeviceId(), { endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } });
    if (!res.enabled) throw new Error('server did not enable reminders');
    await setReminderPref(owner, { enabled: true, pendingUnregister: false });
    return { ok: true, enabled: true };
  } catch (e) {
    // Never leave a browser subscription the server does not know about.
    await subscription?.unsubscribe().catch(() => undefined);
    await setReminderPref(owner, { enabled: false, pendingUnregister: false });
    if (e instanceof ApiFailure && (e.kind === 'network' || e.kind === 'timeout')) return { ok: false, message: 'You’re offline. Connect to turn on reminders.' };
    if (e instanceof ApiFailure && e.code === 'INVALID_REQUEST') return { ok: false, message: 'This browser’s push service isn’t supported.' };
    return { ok: false, message: 'Couldn’t turn on reminders. Try again later.' };
  }
}

/** Turns reminders off on this device; the server unregister is retried later if offline. */
export async function disableReminders(owner: TrustedOwner): Promise<ReminderResult> {
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    await (await registration?.pushManager.getSubscription())?.unsubscribe();
  } catch {
    // browser unsubscribe failures are harmless: the server entry is removed below or later
  }
  try {
    await api.unregisterPush(await getDeviceId());
    await setReminderPref(owner, { enabled: false, pendingUnregister: false });
  } catch {
    await setReminderPref(owner, { enabled: false, pendingUnregister: true });
  }
  return { ok: true, enabled: false };
}

/** Reconciles the stored switch with the browser subscription and the server (when online). */
export async function reconcileReminders(owner: TrustedOwner): Promise<boolean> {
  const pref = await getReminderPref(owner);
  try {
    const deviceId = await getDeviceId();
    if (pref.pendingUnregister) {
      await api.unregisterPush(deviceId);
      await setReminderPref(owner, { enabled: false, pendingUnregister: false });
      return false;
    }
    const registration = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    const hasSubscription = !!(await registration?.pushManager?.getSubscription());
    const server = await api.pushStatus(deviceId);
    const enabled = server.enabled && hasSubscription;
    if (server.enabled && !hasSubscription) await api.unregisterPush(deviceId).catch(() => undefined);
    await setReminderPref(owner, { enabled, pendingUnregister: false });
    return enabled;
  } catch {
    return pref.enabled;
  }
}
