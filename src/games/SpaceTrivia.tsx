// Event Horizon (space trivia): one question, four options, select then submit. Calculation
// questions carry their own units and constants in the stem; no calculator is needed.
import { useState } from 'react';
import type { ChoiceState } from '@domain/engine.ts';
import type { OptionId, PlaySpaceTrivia } from '@domain/types.ts';
import { ResultPanel } from '@/components/ResultPanel.tsx';
import { RevealAnswer } from '@/components/RevealAnswer.tsx';
import { isCompleted } from '@/lib/status.ts';
import { OptionList, orderedOptions } from './OptionList.tsx';
import { messageFor, type GameProps } from './types.ts';

export function SpaceTrivia({ game, next }: GameProps) {
  const a = game.assignment!;
  const q = a.question as PlaySpaceTrivia;
  const state = game.state as ChoiceState;
  const finished = isCompleted(state.status);
  const [error, setError] = useState<string | null>(null);
  const [justFinished, setJustFinished] = useState(false);
  const selected = (game.draft.optionId as OptionId | null | undefined) ?? null;
  const correct = q.options.find((o) => o.id === q.correctOptionId)!;

  async function submit() {
    if (!selected) return;
    const r = await game.act({ type: 'answer_option', optionId: selected });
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
      <p className="prompt">{q.prompt}</p>
      <OptionList
        legend="Choose an answer"
        options={orderedOptions(q.options, a.optionOrder)}
        selected={selected}
        onSelect={(id) => {
          setError(null);
          game.setDraft({ optionId: id });
        }}
        locked={finished ? { correctId: q.correctOptionId, submittedId: state.submittedOptionId } : null}
      />
      {!finished ? (
        <>
          {error ? (
            <p className="feedback warn" role="alert">
              {error}
            </p>
          ) : null}
          <div className="sticky-actions">
            <button type="button" className="btn btn-primary btn-block" disabled={!selected} onClick={() => void submit()}>
              Submit answer
            </button>
            <RevealAnswer onReveal={revealAnswer} />
          </div>
        </>
      ) : state.result ? (
        <ResultPanel
          result={state.result}
          answerLabel="Correct answer"
          answer={correct.text}
          explanation={q.explanation}
          fact={q.fact}
          next={next}
          focusOnMount={justFinished}
        />
      ) : null}
    </div>
  );
}
