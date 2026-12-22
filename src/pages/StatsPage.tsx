// Stats: one focused view for the selected scope (All games or one game). A circular accuracy
// display, how completed challenges ended (correct guess, wrong guess, answer revealed) and, for a
// single game, its current and longest correct-answer streak. There is no overall streak.
// Accuracy = correct ÷ completed (a revealed answer counts as completed, not correct), pooled for
// All games, "—" when nothing is completed. Derived from activity, including unsynced local results.
import { Check, Eye, Flame, Sparkles, Trophy, X } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GAME_ORDER } from '@domain/constants.ts';
import { computeStats } from '@domain/statistics.ts';
import type { GameId } from '@domain/types.ts';
import { GameArt } from '@/components/GameArt.tsx';
import { gameTitle } from '@/components/gameMeta.ts';
import { STATUS_LABELS } from '@/lib/status.ts';
import { isGameId } from '@/router-utils.ts';
import { useApp } from '@/state/useApp.ts';

type Scope = 'all' | GameId;
const days = (n: number): string => (n === 1 ? 'day' : 'days');

export function StatsPage() {
  const { activity, today, launchDate } = useApp();
  const [params, setParams] = useSearchParams();
  const requested = params.get('game');
  const scope: Scope = isGameId(requested) ? requested : 'all';
  const stats = useMemo(() => computeStats(activity, today, launchDate), [activity, today, launchDate]);
  const s = scope === 'all' ? stats.overall : stats.games[scope];

  const select = (next: Scope) => {
    const p = new URLSearchParams(params);
    if (next === 'all') p.delete('game');
    else p.set('game', next);
    setParams(p, { replace: true });
  };

  return (
    <div className="page-enter stats-page">
      <div className="page-title">
        <h1 tabIndex={-1}>Stats</h1>
      </div>

      <div className="scope-picker" role="radiogroup" aria-label="Show statistics for">
        {(['all', ...GAME_ORDER] as Scope[]).map((g) => (
          <button key={g} type="button" role="radio" aria-checked={scope === g} className="scope-chip" data-game={g === 'all' ? undefined : g} onClick={() => select(g)}>
            {g === 'all' ? 'All games' : gameTitle(g)}
          </button>
        ))}
      </div>

      <section className="stats-focus" data-game={scope === 'all' ? undefined : scope} aria-labelledby="stats-scope" key={scope}>
        <h2 id="stats-scope" className="visually-hidden">
          {scope === 'all' ? 'All games' : gameTitle(scope)}
        </h2>
        <AccuracyOrb accuracy={s.accuracy} scope={scope} />
        {s.completed === 0 ? <p className="stats-empty">No completed challenges yet. Finish a game to see your accuracy.</p> : null}

        <dl className="outcome-grid">
          <Outcome icon={<Check size={14} strokeWidth={2.4} />} tone="won" label={STATUS_LABELS.won.replace('guess', 'guesses')} value={s.won} />
          <Outcome icon={<X size={14} strokeWidth={2.4} />} tone="lost" label={STATUS_LABELS.lost.replace('guess', 'guesses')} value={s.lost} />
          <Outcome icon={<Eye size={14} strokeWidth={2.2} />} tone="revealed" label="Revealed answers" value={s.revealed} />
          <Outcome icon={<Sparkles size={14} strokeWidth={2} />} tone="total" label="Completed" value={s.completed} />
        </dl>

        {scope !== 'all' ? (
          <dl className="streak-pair">
            <div>
              <dt>
                <Flame size={15} strokeWidth={1.9} aria-hidden="true" />
                Current streak
              </dt>
              <dd>
                <strong className="tabular">{stats.games[scope].currentStreak}</strong> {days(stats.games[scope].currentStreak)}
              </dd>
            </div>
            <div>
              <dt>
                <Trophy size={15} strokeWidth={1.9} aria-hidden="true" />
                Longest streak
              </dt>
              <dd>
                <strong className="tabular">{stats.games[scope].longestStreak}</strong> {days(stats.games[scope].longestStreak)}
              </dd>
            </div>
            <p className="streak-note">Consecutive days answered correctly.</p>
          </dl>
        ) : null}
      </section>
    </div>
  );
}

function Outcome({ icon, tone, label, value }: { icon: ReactNode; tone: string; label: string; value: number }) {
  return (
    <div className={`outcome ${tone}`}>
      <dt>
        <span className="outcome-icon" aria-hidden="true">
          {icon}
        </span>
        {label}
      </dt>
      <dd className="tabular">{value}</dd>
    </div>
  );
}

const R = 70;
const C = 2 * Math.PI * R;

/** Circular accuracy with a faint orbit and star ticks; the arc draws in on entrance. */
function AccuracyOrb({ accuracy, scope }: { accuracy: number | null; scope: Scope }) {
  const frac = accuracy === null ? 0 : accuracy / 100;
  const end = frac * 2 * Math.PI - Math.PI / 2;
  return (
    <div className="accuracy-orb" role="img" aria-label={accuracy === null ? 'Accuracy unavailable: no completed challenges' : `Accuracy ${accuracy}%`}>
      <svg viewBox="0 0 180 180" aria-hidden="true">
        <ellipse className="orb-orbit" cx="90" cy="90" rx="88" ry="30" transform="rotate(-20 90 90)" />
        <circle className="orb-track" cx="90" cy="90" r={R} />
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * 2 * Math.PI;
          return <circle key={i} className="orb-tick" cx={90 + Math.cos(a) * (R - 9)} cy={90 + Math.sin(a) * (R - 9)} r={i % 6 === 0 ? 1.3 : 0.7} />;
        })}
        {accuracy !== null && accuracy > 0 ? (
          <>
            <circle
              className="orb-arc"
              cx="90"
              cy="90"
              r={R}
              strokeDasharray={C}
              strokeDashoffset={C * (1 - frac)}
              transform="rotate(-90 90 90)"
              style={{ ['--arc-len' as string]: C }}
            />
            <circle className="orb-star" cx={90 + Math.cos(end) * R} cy={90 + Math.sin(end) * R} r="4" />
          </>
        ) : null}
      </svg>
      <div className="orb-center">
        {scope !== 'all' ? <GameArt gameId={scope} className="orb-art" /> : null}
        <span className="orb-value tabular">{accuracy === null ? '—' : `${accuracy}%`}</span>
        <span className="orb-label">Accuracy</span>
      </div>
    </div>
  );
}
