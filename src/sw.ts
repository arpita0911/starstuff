/// <reference lib="WebWorker" />
// Starstuff service worker (P2.5). Precaches the app shell only (HTML, JS, CSS, fonts, icons).
// It does NOT cache Auth or API responses, and does not cache the astronomy photos: those are
// stored in IndexedDB by the app for the offline window. Updates wait for the user's "Update".
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: (string | { url: string; revision: string | null })[] };

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// SPA navigations fall back to the cached index.html, except for real files and backend paths.
registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html'), {
    denylist: [/^\/astro\//, /^\/functions\//, /^\/auth\//, /^\/rest\//, /\/[^/?]+\.[a-z0-9]+$/i],
  }),
);

self.addEventListener('message', (event: ExtendableMessageEvent) => {
  if ((event.data as { type?: string } | null)?.type === 'SKIP_WAITING') void self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// ------------------------------------------------------------------ push reminders
type Payload = { title: string; body: string; url: string; tag: string };

const FALLBACK: Payload = { title: 'Starstuff', body: 'The universe is waiting. Your daily games are ready.', url: '/today', tag: 'starstuff-daily' };

/** Strict, minimal payload parsing; anything unexpected falls back to the static reminder. */
function parsePayload(data: PushMessageData | null): Payload {
  try {
    const raw = data?.json() as Partial<Record<keyof Payload, unknown>> | undefined;
    if (!raw) return FALLBACK;
    const text = (v: unknown, max: number): string | null => (typeof v === 'string' && v.length > 0 && v.length <= max ? v : null);
    const url = text(raw.url, 200);
    return {
      title: text(raw.title, 80) ?? FALLBACK.title,
      body: text(raw.body, 200) ?? FALLBACK.body,
      url: url && /^\/[a-z0-9/_-]*$/i.test(url) ? url : FALLBACK.url,
      tag: text(raw.tag, 64) ?? FALLBACK.tag,
    };
  } catch {
    return FALLBACK;
  }
}

self.addEventListener('push', (event: PushEvent) => {
  const p = parsePayload(event.data);
  event.waitUntil(
    self.registration.showNotification(p.title, {
      body: p.body,
      tag: p.tag,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { url: p.url },
    }),
  );
});

self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();
  const path = (event.notification.data as { url?: unknown } | null)?.url;
  // Same-origin path only: no open redirect.
  const target = new URL(typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') ? path : '/today', self.location.origin);
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) {
        if (new URL(client.url).origin === self.location.origin) {
          await client.focus();
          if ('navigate' in client) await (client as WindowClient).navigate(target.href).catch(() => undefined);
          return;
        }
      }
      await self.clients.openWindow(target.href);
    })(),
  );
});
