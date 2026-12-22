// A whole Today card is one link (no nested buttons): illustration, name, difficulty, streak and
// today's challenge status. `featured` is the full-width Cosmic Mystery card.
import { Check, CircleDashed, Eye, Play, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { DateKey } from '@domain/types.ts';
import { isCompleted, STATUS_LABELS, type ChallengeStatus } from '@/lib/status.ts';
import type { GameEntry } from '@/state/useDay.ts';
import { DifficultyTag } from './DifficultyTag.tsx';
import { GameArt } from './GameArt.tsx';
import { gameTitle } from './gameMeta.ts';

export const streakLabel = (n: number): string => (n === 0 ? 'No streak yet' : n === 1 ? '1-day streak' : `${n}-day streak`);

const STATUS_ICON = { not_started: Play, in_progress: CircleDashed, won: Check, lost: X, revealed: Eye } as const;

export function StatusChip({ status }: { status: ChallengeStatus }) {
  const Icon = STATUS_ICON[status];
  return (
    <span className={`status-chip s-${status}`}>
      <Icon size={12} strokeWidth={2.4} aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function GameCard({ entry, date, streak, featured = false, index = 0 }: { entry: GameEntry; date: DateKey; streak: number; featured?: boolean; index?: number }) {
  const done = isCompleted(entry.status);
  const difficulty = entry.assignment?.question.difficulty;
  const body = (
    <>
      <span className="card-glow" aria-hidden="true" />
      <GameArt gameId={entry.gameId} className="card-art" />
      <span className="card-text">
        <span className="game-card-title">{gameTitle(entry.gameId)}</span>
        <span className="card-meta">
          {difficulty ? <DifficultyTag difficulty={difficulty} /> : null}
          <span className="game-card-streak">{streakLabel(streak)}</span>
        </span>
        {entry.assignment ? <StatusChip status={entry.status} /> : <span className="status-chip s-missing">Not downloaded</span>}
      </span>
    </>
  );
  const cls = `game-card${featured ? ' featured' : ''}${done ? ' is-complete' : ''}`;
  const style = { ['--i' as string]: index };
  if (!entry.assignment) return <div className={`${cls} is-unavailable`} data-game={entry.gameId} style={style}>{body}</div>;
  return (
    <Link className={cls} to={`/play/${date}/${entry.gameId}`} state={{ from: '/today' }} data-game={entry.gameId} style={style}>
      {body}
    </Link>
  );
}
