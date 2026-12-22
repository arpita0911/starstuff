// Compact daily progress: an orbit ring that fills as games are completed, with the count inside.
// The ring animates on change (CSS transition); the count is the text equivalent.
import { isCompleted } from '@/lib/status.ts';
import type { GameEntry } from '@/state/useDay.ts';

const R = 19;
const C = 2 * Math.PI * R;

export function ProgressRing({ games, total }: { games: GameEntry[]; total: number }) {
  const done = games.filter((g) => isCompleted(g.status)).length;
  const frac = total ? done / total : 0;
  return (
    <div className={`progress-ring${done === total && total > 0 ? ' all-done' : ''}`} role="img" aria-label={`${done} of ${total} games complete`}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle className="track" cx="24" cy="24" r={R} />
        <circle className="fill" cx="24" cy="24" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - frac)} transform="rotate(-90 24 24)" />
        {Array.from({ length: total }, (_, i) => {
          const a = (i / total) * 2 * Math.PI - Math.PI / 2;
          return <circle key={i} className={i < done ? 'tick on' : 'tick'} cx={24 + Math.cos(a) * R} cy={24 + Math.sin(a) * R} r="1.6" />;
        })}
      </svg>
      <span className="count tabular" aria-hidden="true">
        {done}
        <small>/{total}</small>
      </span>
    </div>
  );
}
