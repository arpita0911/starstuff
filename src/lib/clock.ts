// Trusted clock. Online, the server's `serverNow` calibrates an offset; offline, the last offset is
// used (or the device clock before the first calibration). Day boundaries are IST (Asia/Kolkata)
// via the shared domain, never device-local date getters. Spec: master §4, P2.4.
import { dateAdd, dateInIst, istMidnightUtc } from '@domain/dates.ts';
import type { DateKey } from '@domain/types.ts';

let offsetMs = 0;
const listeners = new Set<() => void>();

/** Current trusted instant. */
export function now(): Date {
  return new Date(Date.now() + offsetMs);
}

/** Current trusted instant as a UTC ISO string with milliseconds. */
export function nowIso(): string {
  return now().toISOString();
}

/** Today's IST date on the trusted clock. */
export function todayIst(): DateKey {
  return dateInIst(now());
}

/** Milliseconds until the next IST midnight (at least 1 s). */
export function msUntilNextIstMidnight(): number {
  const next = Date.parse(istMidnightUtc(dateAdd(todayIst(), 1)));
  return Math.max(1000, next - now().getTime());
}

export function getOffset(): number {
  return offsetMs;
}

export function setOffset(ms: number): void {
  if (!Number.isFinite(ms)) return;
  offsetMs = ms;
  for (const l of listeners) l();
}

/** Calibrates from a server timestamp, assuming it was taken half-way through the round trip. */
export function calibrate(serverNow: string, sentAt: number, receivedAt: number): number {
  const server = Date.parse(serverNow);
  if (!Number.isFinite(server)) return offsetMs;
  const midpoint = sentAt + (receivedAt - sentAt) / 2;
  setOffset(Math.round(server - midpoint));
  return offsetMs;
}

export function onClockChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
