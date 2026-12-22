// Fact or Fiction: one statement, "Fact" or "Fiction", then an explicit submit.
import { useState } from 'react';
import type { FactState } from '@domain/engine.ts';
import type { PlayFactOrFiction } from '@domain/types.ts';
import { ResultPanel } from '@/components/ResultPanel.tsx';
import { RevealAnswer } from '@/components/RevealAnswer.tsx';
import { isCompleted } from '@/lib/status.ts';
import { OptionList } from './OptionList.tsx';
import { messageFor, type GameProps } from './types.ts';

const OPTIONS = [
  { id: 'fact', text: 'Fact' },
  { id: 'fiction', text: 'Fiction' },
];

export function FactOrFiction({ game, next }: GameProps) {
  const q = game.assignment!.question as PlayFactOrFiction;
  const state = game.state as FactState;
  const finished = isCompleted(state.status);
  const [error, setError] = useState<string | null>(null);
  const [justFinished, setJustFinished] = useState(false);
  const value = game.draft.booleanValue ?? null;
  const selected = value === null ? null : value ? 'fact' : 'fiction';

  async function submit() {
    if (value === null) return;
    const r = await game.act({ type: 'answer_boolean', value });
    if (!r.ok) {
      if (r.code !== 'BUSY') setError(messageFor(r.code, r.message));
      return;
    }
    setJustFinished(true);
  }


  async function revealAnswer() {
    const r = await game.act({ type: 'reveal_answer' });
    if (!r.ok) {
      if (r.code !== 'BUSY') setError(messageFor(r.code, r.message));
      return;
    }
    setError(null);
    setJustFinished(true);
  }

  return (
    <div className="game-panel">
      <blockquote className="statement">{q.statement}</blockquote>
      <OptionList
        legend="Is this statement fact or fiction?"
        binary
        options={OPTIONS}
        selected={selected}
        onSelect={(id) => {
          setError(null);
          game.setDraft({ booleanValue: id === 'fact' });
        }}
        locked={
          finished
            ? { correctId: q.isTrue ? 'fact' : 'fiction', submittedId: state.submittedBoolean === null ? null : state.submittedBoolean ? 'fact' : 'fiction' }
            : null
        }
      />
      {!finished ? (
        <>
          {error ? (
            <p className="feedback warn" role="alert">
              {error}
            </p>
          ) : null}
          <div className="sticky-actions">
            <button type="button" className="btn btn-primary btn-block" disabled={value === null} onClick={() => void submit()}>
              Submit answer
            </button>
            <RevealAnswer onReveal={revealAnswer} />
          </div>
        </>
      ) : state.result ? (
        <ResultPanel
          result={state.result}
          answerLabel="This statement is"
          answer={q.isTrue ? 'Fact' : 'Fiction'}
          explanation={q.explanation}
          fact={q.fact}
          next={next}
          focusOnMount={justFinished}
        >
          {!q.isTrue && q.correctedStatement ? (
            <div className="answer-block">
              <span className="label">What’s actually true</span>
              <p className="result-text" style={{ color: 'var(--text)' }}>
                {q.correctedStatement}
              </p>
            </div>
          ) : null}
        </ResultPanel>
      ) : null}
    </div>
  );
}
