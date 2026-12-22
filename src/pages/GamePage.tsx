// Generic game route /play/:date/:gameId. Validates the date and the game, blocks future and
// pre-launch days, labels archive play, and hands the shared useGame handle to the game view.
import { ArrowLeft, History, WifiOff } from 'lucide-react';
import { lazy, Suspense, useMemo, type ComponentType, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { GAME_ORDER } from '@domain/constants.ts';
import { isDateKey } from '@domain/dates.ts';
import type { DateKey, GameId } from '@domain/types.ts';
import { DifficultyTag } from '@/components/DifficultyTag.tsx';
import { EmptyState } from '@/components/EmptyState.tsx';
import { gameTitle } from '@/components/gameMeta.ts';
import { IconButton } from '@/components/IconButton.tsx';
import type { NextStep } from '@/components/ResultPanel.tsx';
import { LoadingBlock } from '@/components/Skeleton.tsx';
import { StatusBanner } from '@/components/StatusBanner.tsx';
import { formatShortDate } from '@/lib/format.ts';
import { isCompleted } from '@/lib/status.ts';
import { isGameId, safeReturnPath } from '@/router-utils.ts';
import { useApp } from '@/state/useApp.ts';
import { useDay } from '@/state/useDay.ts';
import { useGame } from '@/state/useGame.ts';
import type { GameProps } from '@/games/types.ts';

const VIEWS: Record<GameId, ComponentType<GameProps>> = {
  cosmic_mystery: lazy(() => import('@/games/CosmicMystery.tsx').then((m) => ({ default: m.CosmicMystery }))),
  name_that_space: lazy(() => import('@/games/NameThatSpace.tsx').then((m) => ({ default: m.NameThatSpace }))),
  fact_or_fiction: lazy(() => import('@/games/FactOrFiction.tsx').then((m) => ({ default: m.FactOrFiction }))),
  space_trivia: lazy(() => import('@/games/SpaceTrivia.tsx').then((m) => ({ default: m.SpaceTrivia }))),
  starspell: lazy(() => import('@/games/Starspell.tsx').then((m) => ({ default: m.Starspell }))),
};

export function GamePage() {
  const { date, gameId } = useParams();
  const { today, launchDate } = useApp();
  if (!isDateKey(date) || !isGameId(gameId)) return <Blocked title="This game doesn’t exist" />;
  if (date > today) return <Blocked title="This day hasn’t started yet" text="Come back when it begins." />;
  if (launchDate && date < launchDate) return <Blocked title="Before your first day" text="Starstuff began on a later date." />;
  return <GameView key={`${date}/${gameId}`} date={date} gameId={gameId} />;
}

function Blocked({ title, text }: { title: string; text?: string }) {
  return (
    <div className="game-page page-enter">
      <BackHeader title="Starstuff" />
      <EmptyState
        icon={<History size={26} strokeWidth={1.6} />}
        title={title}
        action={
          <Link className="btn btn-secondary" to="/today">
            Back to today
          </Link>
        }
      >
        {text}
      </EmptyState>
    </div>
  );
}

function useBackTarget(date: DateKey | null): string {
  const location = useLocation();
  const { today } = useApp();
  const from = (location.state as { from?: unknown } | null)?.from;
  const fallback = date && date < today ? `/calendar?date=${date}` : '/today';
  return safeReturnPath(from, fallback);
}

function BackHeader({ title, meta, tag, date }: { title: string; meta?: string; tag?: ReactNode; date?: DateKey }) {
  const navigate = useNavigate();
  const back = useBackTarget(date ?? null);
  return (
    <header className="game-header">
      <IconButton label="Back" onClick={() => navigate(back)}>
        <ArrowLeft size={22} strokeWidth={1.7} />
      </IconButton>
      <div className="game-title">
        <h1 tabIndex={-1}>{title}</h1>
        {meta ? <p className="game-meta">{meta}</p> : null}
      </div>
      {tag ?? <span />}
    </header>
  );
}

function GameView({ date, gameId }: { date: DateKey; gameId: GameId }) {
  const { today } = useApp();
  const game = useGame(date, gameId);
  const day = useDay(date, false);
  const archive = date < today;
  const View = VIEWS[gameId];

  const next = useMemo<NextStep>(() => {
    if (archive) return { to: `/calendar?date=${date}`, label: 'Back to calendar' };
    const i = GAME_ORDER.indexOf(gameId);
    for (let k = 1; k < GAME_ORDER.length; k++) {
      const g = GAME_ORDER[(i + k) % GAME_ORDER.length]!;
      const entry = day.games.find((e) => e.gameId === g);
      if (entry && entry.assignment && !isCompleted(entry.status)) {
        return { to: `/play/${date}/${g}`, label: `Next game: ${gameTitle(g)}`, state: { from: '/today' } };
      }
    }
    return { to: '/today', label: 'Back to today' };
  }, [archive, date, gameId, day.games]);

  const question = game.assignment?.question;
  const finished = isCompleted(game.state?.status);
  const subtitle = gameId === 'space_trivia' ? 'Space trivia' : undefined;
  const meta = [archive ? formatShortDate(date) : null, subtitle].filter(Boolean).join(' · ') || undefined;

  return (
    <div className="game-page page-enter" data-game={gameId}>
      <BackHeader title={gameTitle(gameId)} meta={meta} tag={question ? <DifficultyTag difficulty={question.difficulty} /> : undefined} date={date} />
      <StatusBanner />
      {archive && !finished && game.load.status === 'ready' ? (
        <p className="archive-note">
          <History size={16} strokeWidth={1.8} aria-hidden="true" />
          Playing {formatShortDate(date)} · Won’t change today’s streak.
        </p>
      ) : null}
      {game.load.status === 'loading' ? (
        <LoadingBlock label="Loading game" />
      ) : game.load.status === 'needs_connection' ? (
        <EmptyState icon={<WifiOff size={26} strokeWidth={1.6} />} title="Not downloaded" action={<button type="button" className="btn btn-secondary" onClick={game.retry}>Retry</button>}>
          This day isn’t on this device yet. Connect to the internet to load it.
        </EmptyState>
      ) : game.load.status === 'unavailable' || game.load.status === 'error' ? (
        <EmptyState
          icon={<History size={26} strokeWidth={1.6} />}
          title={game.load.status === 'unavailable' ? 'Not available' : 'Couldn’t load this game'}
          action={
            game.load.status === 'error' ? (
              <button type="button" className="btn btn-secondary" onClick={game.retry}>
                Retry
              </button>
            ) : (
              <Link className="btn btn-secondary" to="/today">
                Back to today
              </Link>
            )
          }
        >
          {game.load.message}
        </EmptyState>
      ) : game.assignment && game.state ? (
        <Suspense fallback={<LoadingBlock label="Loading game" />}>
          <View game={game} next={next} />
        </Suspense>
      ) : null}
    </div>
  );
}
