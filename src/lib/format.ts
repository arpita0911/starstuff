// Date formatting for IST calendar dates (DateKey). Uses UTC on purpose: a DateKey is a calendar
// date, so formatting it at UTC midnight shows the same day on every device.
import type { DateKey } from '@domain/types.ts';

const at = (date: DateKey): Date => new Date(`${date}T00:00:00.000Z`);

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...opts });

const long = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
const longYear = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const short = fmt({ day: 'numeric', month: 'short' });
const shortYear = fmt({ day: 'numeric', month: 'short', year: 'numeric' });
const monthYear = fmt({ month: 'long', year: 'numeric' });

/** "Monday, 21 December" */
export const formatLongDate = (d: DateKey): string => long.format(at(d));
/** "Monday, 21 December 2026" */
export const formatLongDateYear = (d: DateKey): string => longYear.format(at(d));
/** "21 Dec" */
export const formatShortDate = (d: DateKey): string => short.format(at(d));
/** "21 Dec 2026" */
export const formatShortDateYear = (d: DateKey): string => shortYear.format(at(d));
/** "December 2026" */
export const formatMonthYear = (d: DateKey): string => monthYear.format(at(d));
