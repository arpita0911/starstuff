// Calendar: month grid of completion, per-game filter, and a past day's five games. Today's games
// live on the home screen, so choosing today goes there instead of repeating them here.
// Archive completions count as completed but never restore a streak.
import { ChevronLeft, ChevronRight, ChevronRight as Chevron, WifiOff } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { GAME_ORDER } from '@domain/constants.ts';
import { isDateKey } from '@domain/dates.ts';
import { dayStatus } from '@domain/statistics.ts';
import type { DateKey, GameId } from '@domain/types.ts';
import { DifficultyTag } from '@/components/DifficultyTag.tsx';
import { GameArt } from '@/components/GameArt.tsx';
import { StatusChip } from '@/components/GameCard.tsx';
import { gameTitle } from '@/components/gameMeta.ts';
import { IconButton } from '@/components/IconButton.tsx';
import { Skeleton } from '@/components/Skeleton.tsx';
import { StatusBanner } from '@/components/StatusBanner.tsx';
import { StreakCalendar, type CalendarFilter } from '@/components/StreakCalendar.tsx';
import { formatLongDate, formatMonthYear } from '@/lib/format.ts';
import { isCompleted } from '@/lib/status.ts';
import { isGameId } from '@/router-utils.ts';
import { useApp } from '@/state/useApp.ts';
import { useDay } from '@/state/useDay.ts';

const monthOf = (d: DateKey): DateKey => `${d.slice(0, 7)}-01`;

function shiftMonth(month: DateKey, delta: number): DateKey {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const t = new Date(Date.UTC(y, m - 1 + delta, 1));
  return t.toISOString().slice(0, 10);
}

export function CalendarPage() {
  const { today, launchDate, activity } = useApp();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const requested = params.get('date');
  const firstDay = launchDate ?? today;
  const selected: DateKey | null = isDateKey(requested) && requested < today && requested >= firstDay ? requested : null;
  const monthParam = params.get('month');
  const month = monthParam && /^\d{4}-\d{2}$/.test(monthParam) ? `${monthParam}-01` : monthOf(selected ?? today);
  const filterParam = params.get('game');
  const filter: CalendarFilter = isGameId(filterParam) ? filterParam : 'all';
  const canPrev = month > monthOf(firstDay);
  const canNext = month < monthOf(today);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
  };

  return (
    <div className="page-enter">
      <div className="page-title">
        <h1 tabIndex={-1}>Calendar</h1>
      </div>
      <StatusBanner />
      <div className="calendar-filter field">
        <label htmlFor="cal-filter" className="visually-hidden">
          Show
        </label>
        <select id="cal-filter" className="input" value={filter} onChange={(e) => update({ game: e.target.value === 'all' ? null : e.target.value })}>
          <option value="all">All games</option>
          {GAME_ORDER.map((g) => (
            <option key={g} value={g}>
              {gameTitle(g)}
            </option>
          ))}
        </select>
      </div>
      <div className="month-nav">
        <IconButton label="Previous month" disabled={!canPrev} onClick={() => update({ month: shiftMonth(month, -1).slice(0, 7) })}>
          <ChevronLeft size={22} strokeWidth={1.7} />
        </IconButton>
        <h2 aria-live="polite">{formatMonthYear(month)}</h2>
        <IconButton label="Next month" disabled={!canNext} onClick={() => update({ month: shiftMonth(month, 1).slice(0, 7) })}>
          <ChevronRight size={22} strokeWidth={1.7} />
        </IconButton>
      </div>
      <StreakCalendar
        month={month}
        today={today}
        launchDate={launchDate}
        activity={activity}
        filter={filter}
        selected={selected}
        onSelect={(date) => (date === today ? navigate('/today') : update({ date }))}
      />
      <div className="legend" aria-hidden="true">
        <span>
          <i className="today" /> Today
        </span>
        {filter === 'all' ? (
          <>
            <span>
              <i className="partial" /> Partial
            </span>
            <span>
              <i className="complete" /> Complete
            </span>
          </>
        ) : (
          <>
            <span>
              <i className="complete" /> Completed
            </span>
            <span>
              <i className="late" /> Played later
            </span>
          </>
        )}
      </div>
      {selected ? <DayDetail date={selected} /> : <p className="calendar-hint">Pick a past day to see or replay its games.</p>}
    </div>
  );
}

function DayDetail({ date }: { date: DateKey }) {
  const { today, activity } = useApp();
  const day = useDay(date);
  const status = useMemo(() => dayStatus(activity, date), [activity, date]);
  const archive = date < today;
  const anyUnfinished = GAME_ORDER.some((g) => status.games[g] === 'none' || status.games[g] === 'in_progress');

  return (
    <section className="day-detail" aria-labelledby="day-heading">
      <h2 id="day-heading">{formatLongDate(date)}</h2>
      {archive && anyUnfinished ? <p className="day-note">Games played on a later day count as completed but don’t restore a streak.</p> : <p className="day-note" />}
      {day.status === 'needs_connection' ? (
        <p className="inline-note">
          <WifiOff size={16} strokeWidth={1.8} aria-hidden="true" />
          This day isn’t on this device. Connect to the internet to load it.
        </p>
      ) : day.status === 'error' ? (
        <p className="inline-note error" role="alert">
          {day.message}{' '}
          <button type="button" className="btn btn-quiet" onClick={day.retry}>
            Retry
          </button>
        </p>
      ) : (
        <ul className="day-rows">
          {GAME_ORDER.map((g) => {
            const entry = day.games.find((e) => e.gameId === g);
            return <li key={g}>{entry ? <DayRow date={date} gameId={g} entry={entry} dayGame={status.games[g]} /> : <Skeleton kind="line" />}</li>;
          })}
        </ul>
      )}
    </section>
  );
}

function DayRow({ date, gameId, entry, dayGame }: { date: DateKey; gameId: GameId; entry: ReturnType<typeof useDay>['games'][number]; dayGame: string }) {
  const done = isCompleted(entry.status);
  const action = done ? 'View' : entry.status === 'in_progress' ? 'Continue' : 'Play';
  const content = (
    <>
      <span className="row-art" data-game={gameId} aria-hidden="true">
        <GameArt gameId={gameId} />
      </span>
      <span className="row-text">
        <span className="row-title">
          {gameTitle(gameId)}
          {entry.assignment ? <DifficultyTag difficulty={entry.assignment.question.difficulty} /> : null}
        </span>
        <span className="row-caption">
          {entry.assignment ? <StatusChip status={entry.status} /> : 'Not loaded'}
          {done && dayGame === 'played_later' ? <span className="later">Played later</span> : null}
        </span>
      </span>
      {entry.assignment ? (
        <span className="row-action">
          {action}
          <Chevron size={16} strokeWidth={2} aria-hidden="true" />
        </span>
      ) : null}
    </>
  );
  if (!entry.assignment) return <div className="day-row">{content}</div>;
  return (
    <Link className="day-row" to={`/play/${date}/${gameId}`} state={{ from: `/calendar?date=${date}` }}>
      {content}
    </Link>
  );
}
