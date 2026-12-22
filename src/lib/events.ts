// Tiny in-tab event bus, mirrored to other tabs with BroadcastChannel when available, so a sync or
// download in one tab refreshes the views of another. No payloads carry private data.

export type AppEvent = 'data' | 'sync' | 'offline' | 'auth';

const listeners = new Map<AppEvent, Set<() => void>>();
const channel: BroadcastChannel | null = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('starstuff');

channel?.addEventListener('message', (e: MessageEvent) => {
  if (typeof e.data === 'string') fire(e.data as AppEvent);
});

function fire(event: AppEvent): void {
  for (const fn of listeners.get(event) ?? []) fn();
}

/** Notifies this tab immediately and other tabs through BroadcastChannel. */
export function emit(event: AppEvent): void {
  fire(event);
  channel?.postMessage(event);
}

export function on(event: AppEvent, fn: () => void): () => void {
  let set = listeners.get(event);
  if (!set) listeners.set(event, (set = new Set()));
  set.add(fn);
  return () => set.delete(fn);
}
