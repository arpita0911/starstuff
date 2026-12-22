// IST calendar dates. Spec: STARSTUFF_MASTER_SPECIFICATION.md §4.
// Date-only arithmetic uses UTC integer days; never local getters. Portable.

import { DomainError } from './errors.ts';
import { TIME_ZONE } from './constants.ts';
import type { DateKey, IsoInstant } from './types.ts';

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const DAY_MS = 86_400_000;

/** True for a real calendar date written as YYYY-MM-DD. */
export function isDateKey(value: unknown): value is DateKey {
  if (typeof value !== 'string') return false;
  const m = DATE_RE.exec(value);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

/** True for a UTC ISO 8601 instant with milliseconds and Z that names a real moment. */
export function isIsoInstant(value: unknown): value is IsoInstant {
  if (typeof value !== 'string' || !ISO_RE.test(value)) return false;
  const t = Date.parse(value);
  return Number.isFinite(t) && new Date(t).toISOString() === value;
}

function dayNumber(date: DateKey): number {
  if (!isDateKey(date)) throw new DomainError('INVALID_DATE', `invalid date "${String(date)}"`);
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d) / DAY_MS;
}

function fromDayNumber(n: number): DateKey {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

/** Date `delta` days after `date` (negative for before). */
export function dateAdd(date: DateKey, delta: number): DateKey {
  if (!Number.isInteger(delta)) throw new DomainError('INVALID_DATE', 'delta must be an integer');
  return fromDayNumber(dayNumber(date) + delta);
}

/** Days from `a` to `b` (positive when b is later). */
export function dateDiff(a: DateKey, b: DateKey): number {
  return dayNumber(b) - dayNumber(a);
}

const istFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** IST calendar date of an instant (Intl + formatToParts, independent of the device zone). */
export function dateInIst(instant: IsoInstant | Date): DateKey {
  const t = typeof instant === 'string' ? Date.parse(instant) : instant.getTime();
  if (!Number.isFinite(t)) throw new DomainError('INVALID_DATE', 'invalid instant');
  const parts = istFormatter.formatToParts(new Date(t));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Hour 0–23 on the IST clock for an instant. */
export function istHour(instant: Date): number {
  const h = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', hourCycle: 'h23' })
    .formatToParts(instant)
    .find((p) => p.type === 'hour')?.value;
  return Number(h);
}

/** The UTC instant at which an IST date begins (18:30 UTC on the previous day). */
export function istMidnightUtc(date: DateKey): IsoInstant {
  return new Date(dayNumber(date) * DAY_MS - 330 * 60_000).toISOString();
}

/** Lexicographic comparison works for DateKey; helpers for readability. */
export const dateMin = (a: DateKey, b: DateKey): DateKey => (a <= b ? a : b);
export const dateMax = (a: DateKey, b: DateKey): DateKey => (a >= b ? a : b);

/** Inclusive list of dates from `from` to `to`. */
export function dateRange(from: DateKey, to: DateKey): DateKey[] {
  const n = dateDiff(from, to);
  const out: DateKey[] = [];
  for (let i = 0; i <= n; i++) out.push(dateAdd(from, i));
  return out;
}
