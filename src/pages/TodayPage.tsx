// Today: a compact dashboard. Cosmic Mystery is the full-width card, the other four games sit in a
// two-column grid (fixed order), each with its difficulty, streak and today's challenge status.
import { RefreshCw, Settings as SettingsIcon, Telescope, WifiOff } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { GAME_ORDER } from '@domain/constants.ts';
import { computeStreaks } from '@domain/statistics.ts';
import { EmptyState } from '@/components/EmptyState.tsx';
import { GameCard } from '@/components/GameCard.tsx';
import { ProgressRing } from '@/components/ProgressDots.tsx';
import { Skeleton } from '@/components/Skeleton.tsx';
import { StarMark } from '@/components/StarMark.tsx';
import { StatusBanner } from '@/components/StatusBanner.tsx';
import { formatLongDate } from '@/lib/format.ts';
import { isCompleted } from '@/lib/status.ts';
import { useApp } from '@/state/useApp.ts';
import { useDay } from '@/state/useDay.ts';

export function TodayPage() {
  const { today, activity, launchDate, bootstrap, refresh } = useApp();
  const day = useDay(today);
  const streaks = useMemo(() => computeStreaks(activity, today, launchDate), [activity, today, launchDate]);
  const games = day.games;
  const done = games.filter((g) => isCompleted(g.status)).length;
  const total = GAME_ORDER.length;
  const noneStored = games.length > 0 && games.every((g) => !g.assignment);

  let body;
  if (games.length === 0 || (day.status === 'loading' && noneStored)) {
    body = (
      <div role="status" aria-label="Loading today’s games" className="game-grid">
        {GAME_ORDER.map((g, i) => (
          <Skeleton key={g} kind={i === 0 ? 'hero' : 'card'} />
        ))}
      </div>
    );
  } else if (noneStored && bootstrap.status === 'content_not_ready') {
    body = (
      <EmptyState
        icon={<Telescope size={26} strokeWidth={1.6} />}
        title="Daily games are being prepared"
        action={
          <button type="button" className="btn btn-secondary" onClick={() => void refresh()}>
            Retry
          </button>
        }
      >
        Check back soon.
      </EmptyState>
    );
  } else if (noneStored && (day.status === 'needs_connection' || day.status === 'error')) {
    body = (
      <EmptyState
        icon={<WifiOff size={26} strokeWidth={1.6} />}
        title="Today’s games aren’t downloaded yet"
        action={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              day.retry();
              void refresh();
            }}
          >
            Retry
          </button>
        }
      >
        {day.status === 'error' ? day.message : 'Connect to the internet to load them.'}
      </EmptyState>
    );
  } else {
    body = (
      <>
        <ul className="game-grid">
          {games.map((g, i) => (
            <li key={g.gameId} className={i === 0 ? 'span-all' : undefined}>
              <GameCard entry={g} date={today} streak={streaks[g.gameId].current} featured={i === 0} index={i} />
            </li>
          ))}
        </ul>
        {games.some((g) => !g.assignment) ? (
          <div className="inline-note" style={{ marginTop: 12, alignItems: 'center' }}>
            <span style={{ flex: 1 }}>Some games haven’t downloaded yet.</span>
            <button type="button" className="btn btn-quiet" onClick={day.retry}>
              <RefreshCw size={16} strokeWidth={1.8} aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : null}
        {done === total ? (
          <p className="today-done" role="status">
            <strong>All done for today.</strong>
            New games tomorrow.
          </p>
        ) : null}
      </>
    );
  }

  return (
    <div className="page-enter">
      <header className="page-header">
        <span className="brand">
          <StarMark />
          Starstuff
        </span>
        <Link className="icon-btn" to="/settings" aria-label="Settings" title="Settings">
          <SettingsIcon size={22} strokeWidth={1.7} aria-hidden="true" />
        </Link>
      </header>
      <StatusBanner />
      <div className="today-head">
        <div>
          <h1 tabIndex={-1}>Today</h1>
          <p className="today-date">{formatLongDate(today)}</p>
        </div>
        <ProgressRing games={games} total={total} />
      </div>
      {body}
    </div>
  );
}
