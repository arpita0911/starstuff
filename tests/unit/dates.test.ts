import { describe, expect, it } from 'vitest';
import {
  dateAdd,
  dateDiff,
  dateInIst,
  dateRange,
  isDateKey,
  isIsoInstant,
  istHour,
  istMidnightUtc,
} from '../../supabase/functions/_shared/domain/dates.ts';

describe('isDateKey', () => {
  it('accepts real calendar dates only', () => {
    expect(isDateKey('2026-12-21')).toBe(true);
    expect(isDateKey('2028-02-29')).toBe(true);
    expect(isDateKey('2027-02-29')).toBe(false);
    expect(isDateKey('2026-13-01')).toBe(false);
    expect(isDateKey('2026-1-01')).toBe(false);
    expect(isDateKey(20261221)).toBe(false);
  });
});

describe('isIsoInstant', () => {
  it('requires a canonical UTC instant with milliseconds', () => {
    expect(isIsoInstant('2026-12-21T18:30:00.000Z')).toBe(true);
    expect(isIsoInstant('2026-12-21T18:30:00Z')).toBe(false);
    expect(isIsoInstant('2026-12-21T18:30:00.000+05:30')).toBe(false);
    expect(isIsoInstant('2026-02-30T00:00:00.000Z')).toBe(false);
  });
});

describe('IST day boundaries (UTC+05:30, no DST)', () => {
  it('changes date at 18:30 UTC', () => {
    expect(dateInIst('2026-12-21T18:29:59.999Z')).toBe('2026-12-21');
    expect(dateInIst('2026-12-21T18:30:00.000Z')).toBe('2026-12-22');
    expect(dateInIst(new Date('2026-12-31T18:30:00.000Z'))).toBe('2027-01-01');
  });
  it('computes IST midnight and hours', () => {
    expect(istMidnightUtc('2026-12-22')).toBe('2026-12-21T18:30:00.000Z');
    expect(istHour(new Date('2026-12-21T13:30:00.000Z'))).toBe(19);
    expect(istHour(new Date('2026-12-21T13:29:59.000Z'))).toBe(18);
  });
});

describe('date arithmetic', () => {
  it('adds and diffs across months, leap days and years', () => {
    expect(dateAdd('2028-02-28', 1)).toBe('2028-02-29');
    expect(dateAdd('2026-12-31', 1)).toBe('2027-01-01');
    expect(dateAdd('2026-03-01', -1)).toBe('2026-02-28');
    expect(dateDiff('2026-12-21', '2027-01-01')).toBe(11);
    expect(dateDiff('2027-01-01', '2026-12-21')).toBe(-11);
    expect(dateRange('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(dateRange('2026-12-30', '2026-12-29')).toEqual([]);
  });
});
