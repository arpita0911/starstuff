// Cosmic Mystery: three progressively revealed clues, up to three typed guesses (1–2 words).
// Matching (case, accents, punctuation, aliases, one-edit typo tolerance) is the shared engine's.
import { X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LIMITS } from '@domain/constants.ts';
import type { MysteryState } from '@domain/engine.ts';
import type { PlayCosmicMystery } from '@domain/types.ts';
import { ResultPanel } from '@/components/ResultPanel.tsx';
import { RevealAnswer } from '@/components/RevealAnswer.tsx';
import { isCompleted } from '@/lib/status.ts';
import { messageFor, type GameProps } from './types.ts';

const hasContent = (s: string): boolean => /[\p{L}\p{N}]/u.test(s);
const guessesLeft = (n: number): string => (n === 1 ? '1 guess left' : `${n} guesses left`);

export function CosmicMystery({ game, next }: GameProps) {
  const q = game.assignment!.question as PlayCosmicMystery;
  const state = game.state as MysteryState;
  const finished = isCompleted(state.status);
  const value = game.draft.text ?? '';
  const [feedback, setFeedback] = useState<{ text: string; tone: 'info' | 'warn' } | null>(null);
  const [justFinished, setJustFinished] = useState(false);
  const [newClue, setNewClue] = useState<number | null>(null);
  const [shake, setShake] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const left = LIMITS.mysteryGuesses - state.guesses.length;
  const visible = finished ? q.clues.length : state.visibleClues;
  const wrongGuesses = state.guesses.filter((g) => !g.correct);

  useEffect(() => {
    if (newClue === null) return;
    const t = setTimeout(() => setNewClue(null), 400);
    return () => clearTimeout(t);
  }, [newClue]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!hasContent(value)) {
      setFeedback({ text: 'Type a guess first.', tone: 'warn' });
      return;
    }
    const before = state.visibleClues;
    const r = await game.act({ type: 'guess', value });
    if (!r.ok) {
      if (r.code !== 'BUSY') setFeedback({ text: messageFor(r.code, r.message), tone: 'warn' });
      return;
    }
    const s = r.state as MysteryState;
    if (s.status === 'in_progress') {
      const revealed = s.visibleClues > before;
      if (revealed) setNewClue(s.visibleClues - 1);
      setShake((n) => n + 1);
      const remaining = LIMITS.mysteryGuesses - s.guesses.length;
      setFeedback({ text: `Not quite.${revealed ? ' Here’s another clue.' : ''} ${guessesLeft(remaining)}.`, tone: 'info' });
      input.current?.focus();
    } else {
      setFeedback(null);
      setJustFinished(true);
    }
  }

  async function revealAnswer() {
    const r = await game.act({ type: 'reveal_answer' });
    if (!r.ok) {
      if (r.code !== 'BUSY') setFeedback({ text: messageFor(r.code, r.message), tone: 'warn' });
      return;
    }
    setFeedback(null);
    setJustFinished(true);
  }

  async function reveal() {
    const r = await game.act({ type: 'reveal_clue' });
    if (!r.ok) {
      if (r.code !== 'BUSY') setFeedback({ text: messageFor(r.code, r.message), tone: 'warn' });
      return;
    }
    setNewClue((r.state as MysteryState).visibleClues - 1);
    setFeedback({ text: 'New clue revealed.', tone: 'info' });
  }

  return (
    <div className="game-panel">
      <div className="game-counter">
        <span>
          Clue {Math.min(visible, q.clues.length)} of {q.clues.length}
        </span>
        <span className="clue-progress" aria-hidden="true">
          {q.clues.map((_, i) => (
            <i key={i} className={i < visible ? 'on' : ''} />
          ))}
        </span>
      </div>

      <ol className="clue-list" aria-label="Clues">
        {q.clues.slice(0, visible).map((clue, i) => (
          <li key={i} className={`clue${newClue === i ? ' new' : ''}`}>
            <span className="clue-num" aria-hidden="true">
              {i + 1}
            </span>
            <span>
              <span className="visually-hidden">Clue {i + 1}: </span>
              {clue}
            </span>
          </li>
        ))}
      </ol>

      {wrongGuesses.length > 0 && !finished ? (
        <div>
          <p className="visually-hidden">Previous guesses</p>
          <ul className="past-guesses" aria-label="Previous guesses">
            {wrongGuesses.map((g, i) => (
              <li key={i}>
                <X size={14} strokeWidth={2.2} aria-hidden="true" />
                <span>
                  {g.value}
                  <span className="visually-hidden">, not it</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {!finished ? (
        <form className="guess-form" onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="mystery-guess">Your guess (1–2 words)</label>
            <input
              ref={input}
              id="mystery-guess"
              className={`input${shake ? ` nudge-${shake % 2}` : ''}`}
              type="text"
              value={value}
              maxLength={LIMITS.maxGuessLength}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="go"
              aria-describedby="mystery-feedback mystery-left"
              onChange={(e) => {
                game.setDraft({ text: e.target.value });
                if (feedback?.tone === 'warn') setFeedback(null);
              }}
            />
          </div>
          <div className="game-counter">
            <span id="mystery-left">{guessesLeft(left)}</span>
          </div>
          <p id="mystery-feedback" className={`feedback${feedback?.tone === 'warn' ? ' warn' : ''}`} role="status" aria-live="polite">
            {feedback?.text ?? ''}
          </p>
          <div className="btn-row">
            <button type="submit" className="btn btn-primary" disabled={!hasContent(value)}>
              Guess
            </button>
            {state.visibleClues < q.clues.length ? (
              <button type="button" className="btn btn-secondary" onClick={() => void reveal()}>
                Reveal next clue
              </button>
            ) : null}
          </div>
          <RevealAnswer onReveal={revealAnswer} />
        </form>
      ) : null}

      {finished && state.result ? (
        <ResultPanel
          result={state.result}
          answerLabel="The answer"
          answer={q.canonicalAnswer}
          explanation={q.explanation}
          fact={q.fact}
          next={next}
          focusOnMount={justFinished}
        >
          {state.guesses.length > 0 ? (
            <div>
              <p className="label subtle" style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                Your guesses
              </p>
              <ul className="past-guesses">
                {state.guesses.map((g, i) => (
                  <li key={i} className={g.correct ? 'correct' : ''}>
                    {g.correct ? null : <X size={14} strokeWidth={2.2} aria-hidden="true" />}
                    <span>
                      {g.value}
                      <span className="visually-hidden">{g.correct ? ', correct' : ', not it'}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </ResultPanel>
      ) : null}
    </div>
  );
}
