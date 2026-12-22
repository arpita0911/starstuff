// Monday-first month grid. Cell state comes from the shared dayStatus (counts from activity, not
// from cached assignments). Future and pre-launch days are disabled.
import { Check } from 'lucide-react';
import { GAME_ORDER } from '@domain/constants.ts';
import { dateAdd } from '@domain/dates.ts';
import { dayStatus } from '@domain/statistics.ts';
import type { ActivitySummary, DateKey, GameId } from '@domain/types.ts';
import { formatLongDate } from '@/lib/format.ts';
import { gameTitle } from './gameMeta.ts';

export type CalendarFilter = 'all' | GameId;

type Props = {
  month: DateKey; // first day of the month
  today: DateKey;
  launchDate: DateKey | null;
  activity: readonly ActivitySummary[];
  filter: CalendarFilter;
  selected: DateKey | null;
  onSelect: (date: DateKey) => void;
};

const DOW = [
  ['Mon', 'Monday'],
  ['Tue', 'Tuesday'],
  ['Wed', 'Wednesday'],
  ['Thu', 'Thursday'],
  ['Fri', 'Friday'],
  ['Sat', 'Saturday'],
  ['Sun', 'Sunday'],
] as const;

export function monthDays(month: DateKey): { leading: number; days: DateKey[] } {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const first = new Date(Date.UTC(y, m - 1, 1));
  const leading = (first.getUTCDay() + 6) % 7;
  const days: DateKey[] = [];
  for (let d = `${month.slice(0, 7)}-01`; d.slice(0, 7) === month.slice(0, 7); d = dateAdd(d, 1)) days.push(d);
  return { leading, days };
}

function cellInfo(activity: readonly ActivitySummary[], date: DateKey, filter: CalendarFilter) {
  const status = dayStatus(activity, date);
  const total = GAME_ORDER.length;
  if (filter === 'all') {
    const n = status.completed;
    const started = Object.values(status.games).some((s) => s === 'in_progress');
    return {
      className: n === total ? 'complete' : n > 0 ? 'partial' : started ? 'draft' : '',
      mark: n === total ? <Check size={11} strokeWidth={3} /> : n > 0 ? <span>{n}</span> : started ? <span>•</span> : null,
      text: n === total ? `all ${total} games complete` : n > 0 ? `${n} of ${total} games complete` : started ? 'started' : 'no games played',
    };
  }
  const s = status.games[filter];
  if (s === 'completed_on_day') return { className: 'complete', mark: <Check size={11} strokeWidth={3} />, text: `${gameTitle(filter)} completed` };
  if (s === 'played_later') return { className: 'late', mark: <Check size={11} strokeWidth={2.5} />, text: `${gameTitle(filter)} played later` };
  if (s === 'in_progress') return { className: 'draft', mark: <span>•</span>, text: `${gameTitle(filter)} in progress` };
  return { className: '', mark: null, text: `${gameTitle(filter)} not played` };
}

export function StreakCalendar({ month, today, launchDate, activity, filter, selected, onSelect }: Props) {
  const { leading, days } = monthDays(month);
  return (
    <div className="calendar-grid" role="group" aria-label="Days">
      {DOW.map(([short, long]) => (
        <abbr key={short} className="dow" title={long} style={{ textDecoration: 'none' }}>
          {short.slice(0, 1)}
          <span className="visually-hidden">{short.slice(1)}</span>
        </abbr>
      ))}
      {Array.from({ length: leading }, (_, i) => (
        <span key={`b${i}`} className="cal-cell blank" aria-hidden="true" />
      ))}
      {days.map((date) => {
        const disabled = date > today || (launchDate !== null && date < launchDate) || launchDate === null;
        const info = cellInfo(activity, date, filter);
        const isToday = date === today;
        const label = `${formatLongDate(date)}${isToday ? ', today' : ''}${disabled ? ', not available' : `, ${info.text}`}`;
        return (
          <button
            key={date}
            type="button"
            className={`cal-cell ${disabled ? '' : info.className}${isToday ? ' today' : ''}`}
            disabled={disabled}
            aria-pressed={selected === date}
            aria-label={label}
            data-date={date}
            onClick={() => onSelect(date)}
          >
            <span className="cal-num" aria-hidden="true">
              {Number(date.slice(8))}
            </span>
            {!disabled && info.mark ? (
              <span className="cal-mark" aria-hidden="true">
                {info.mark}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
