// The shared read-only result: outcome, answer, explanation and a "Did you know?" fact, plus one
// clear next step. Three distinct outcomes: correct guess, wrong guess, answer revealed.
// No points, rewards, sharing or retry.
import { Check, Eye, MoonStar, Sparkle } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Result } from '@domain/types.ts';
import { STATUS_LABELS } from '@/lib/status.ts';

export type NextStep = { to: string; label: string; state?: unknown };

type Props = {
  result: Result;
  answerLabel: string;
  answer: string;
  explanation: string;
  fact: string;
  next: NextStep;
  /** Game-specific details (e.g. corrected statement, previous guesses, image credit). */
  children?: ReactNode;
  /** Move focus to the heading when the result first appears (not on reload of a finished game). */
  focusOnMount?: boolean;
};

// Streaks count consecutive correct answers on the assigned day.
const SUBTITLE: Record<Result['outcome'], string> = {
  won: 'Nicely done. Your streak continues.',
  lost: 'Challenge completed. The streak starts again tomorrow.',
  revealed: 'Challenge completed. The streak starts again tomorrow.',
};

const BADGE = { won: Check, lost: MoonStar, revealed: Eye } as const;

export function ResultPanel({ result, answerLabel, answer, explanation, fact, next, children, focusOnMount }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusOnMount) heading.current?.focus({ preventScroll: false });
  }, [focusOnMount]);
  const outcome = result.outcome;
  const Badge = BADGE[outcome];
  return (
    <section className={`result-panel o-${outcome}${focusOnMount ? ' fresh' : ''}`} aria-labelledby="result-heading">
      <div className="result-head">
        <span className={`result-badge ${outcome}`} aria-hidden="true">
          <Badge size={20} strokeWidth={2} />
        </span>
        <div>
          <h2 id="result-heading" ref={heading} tabIndex={-1}>
            {STATUS_LABELS[outcome]}
          </h2>
          <p className="result-sub">{result.streakEligible ? SUBTITLE[outcome] : 'Played later · doesn’t count toward the streak'}</p>
        </div>
      </div>
      <div className="answer-block">
        <span className="label">{answerLabel}</span>
        <span className="answer">{answer}</span>
      </div>
      {children}
      <p className="result-text">{explanation}</p>
      <div className="fact-panel">
        <Sparkle size={16} strokeWidth={1.8} aria-hidden="true" />
        <div>
          <p className="fact-title">Did you know?</p>
          <p>{fact}</p>
        </div>
      </div>
      <div className="result-actions">
        <Link className="btn btn-primary btn-block" to={next.to} state={next.state}>
          {next.label}
        </Link>
      </div>
    </section>
  );
}
