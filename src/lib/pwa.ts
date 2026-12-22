// Service-worker registration and the user-confirmed update flow (P2.5). A waiting worker is
// activated only after the user taps "Update"; pending work is already durable in IndexedDB
// (every action is committed before the UI shows it), and the reload happens once, on
// controllerchange. No surprise reloads mid-game.
import { Workbox } from 'workbox-window';

let wb: Workbox | null = null;
let updateReady = false;
let shellReady = false;
const listeners = new Set<() => void>();

const notify = (): void => {
  for (const fn of listeners) fn();
};

export function registerServiceWorker(): void {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  wb = new Workbox('/sw.js', { scope: '/' });
  wb.addEventListener('waiting', () => {
    updateReady = true;
    notify();
  });
  wb.addEventListener('activated', () => {
    shellReady = true;
    notify();
  });
  wb.addEventListener('controlling', () => {
    shellReady = true;
    notify();
  });
  void wb.register().then(async () => {
    await navigator.serviceWorker.ready;
    shellReady = !!navigator.serviceWorker.controller || shellReady;
    notify();
  });
  // Check for updates when the app comes back to the foreground.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void wb?.update();
  });
}

/** True when an installed service worker controls the page (the app shell is cached). */
export function isShellReady(): boolean {
  return shellReady || !!navigator.serviceWorker?.controller;
}

export function isUpdateReady(): boolean {
  return updateReady;
}

export function onPwaChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Activates the waiting worker and reloads once it takes control. */
export async function applyUpdate(beforeReload?: () => Promise<void>): Promise<void> {
  if (!wb) return;
  await beforeReload?.();
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded) return;
    reloaded = true;
    window.location.reload();
  });
  wb.messageSkipWaiting();
}
