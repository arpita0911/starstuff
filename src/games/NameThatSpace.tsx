// Name That Space: a real, verified astronomy photo with four related options.
// Attribution: the credit and licence (with its link) are shown with the image at all times, as
// CC BY 4.0 requires; they were checked not to name the subject. The link to the source page can
// name the subject, so it is offered only after the result (docs/API.md, MediaAttribution).
import { ImageOff, ZoomIn } from 'lucide-react';
import { useState } from 'react';
import type { ChoiceState } from '@domain/engine.ts';
import type { OptionId, PlayNameThatSpace } from '@domain/types.ts';
import { Dialog } from '@/components/Dialog.tsx';
import { IconButton } from '@/components/IconButton.tsx';
import { ResultPanel } from '@/components/ResultPanel.tsx';
import { RevealAnswer } from '@/components/RevealAnswer.tsx';
import { isCompleted } from '@/lib/status.ts';
import { useMedia } from '@/state/useMedia.ts';
import { OptionList, orderedOptions } from './OptionList.tsx';
import { messageFor, type GameProps } from './types.ts';

const licenceShort = (kind: string): string => (kind === 'cc-by-4.0' ? 'CC BY 4.0' : 'NASA media guidelines');

export function NameThatSpace({ game, next }: GameProps) {
  const a = game.assignment!;
  const q = a.question as PlayNameThatSpace;
  const state = game.state as ChoiceState;
  const finished = isCompleted(state.status);
  const media = useMedia(q.image);
  const [zoom, setZoom] = useState(false);
  const [credits, setCredits] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justFinished, setJustFinished] = useState(false);
  const selected = (game.draft.optionId as OptionId | null | undefined) ?? null;
  const attribution = q.image.attribution;
  const alt = finished ? q.image.revealedAlt : q.image.alt;
  const options = orderedOptions(q.options, a.optionOrder);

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

  const correct = q.options.find((o) => o.id === q.correctOptionId)!;

  return (
    <div className="game-panel">
      <figure className="photo">
        <div className="photo-frame" style={{ aspectRatio: undefined }}>
          {media.status === 'ready' && media.url ? (
            <>
              <img src={media.url} alt={alt} width={q.image.width} height={q.image.height} decoding="async" />
              <IconButton label="Enlarge photo" variant="on-image" onClick={() => setZoom(true)}>
                <ZoomIn size={20} strokeWidth={1.8} />
              </IconButton>
            </>
          ) : media.status === 'loading' ? (
            <div className="photo-state" role="status">
              <span className="spinner" aria-hidden="true" />
              <span>Loading photo…</span>
            </div>
          ) : (
            <div className="photo-state" role="alert">
              <ImageOff size={26} strokeWidth={1.6} aria-hidden="true" />
              <span>{media.status === 'needs_connection' ? 'This photo hasn’t been downloaded yet. Connect to load it.' : 'The photo couldn’t be loaded.'}</span>
              <button type="button" className="btn btn-secondary" onClick={media.retry}>
                Retry
              </button>
            </div>
          )}
        </div>
        <figcaption className="credit">
          <span>Image: {attribution.credit}</span>
          <span className="credit-links">
            <a href={attribution.licenseUrl} target="_blank" rel="noopener noreferrer">
              {licenceShort(attribution.licenseKind)}
            </a>
            {attribution.displayRequired ? <span>Modified</span> : null}
            <button type="button" onClick={() => setCredits(true)}>
              Credit details
            </button>
          </span>
        </figcaption>
      </figure>

      <p className="prompt">{q.prompt}</p>

      <OptionList
        legend="Choose an answer"
        options={options}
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
            <button type="button" className="btn btn-primary btn-block" disabled={!selected || media.status !== 'ready'} onClick={() => void submit()}>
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
        >
          {attribution.sourceUrl ? (
            <p className="credit">
              <span>Photo source:</span>
              <a href={attribution.sourceUrl} target="_blank" rel="noopener noreferrer">
                original image page
              </a>
            </p>
          ) : null}
        </ResultPanel>
      ) : null}

      <Dialog open={zoom} onClose={() => setZoom(false)} title="Photo" wide>
        {media.url ? (
          <figure className="zoom-figure">
            <img src={media.url} alt={alt} />
            <figcaption className="credit">
              Image: {attribution.credit} · {licenceShort(attribution.licenseKind)}
            </figcaption>
          </figure>
        ) : null}
      </Dialog>

      <Dialog open={credits} onClose={() => setCredits(false)} title="Image credit" className="credit-dialog">
        <div className="dialog-body">
          <dl>
            <div>
              <dt>Credit</dt>
              <dd>{attribution.credit}</dd>
            </div>
            <div>
              <dt>Licence</dt>
              <dd>
                <a href={attribution.licenseUrl} target="_blank" rel="noopener noreferrer">
                  {attribution.license}
                </a>
              </dd>
            </div>
            <div>
              <dt>Changes made</dt>
              <dd>{attribution.modifications}</dd>
            </div>
            {attribution.sourceUrl ? (
              <div>
                <dt>Source</dt>
                <dd>
                  {finished ? (
                    <a href={attribution.sourceUrl} target="_blank" rel="noopener noreferrer">
                      Original image page
                    </a>
                  ) : (
                    'The link to the original image is shown after you answer, because it names the subject.'
                  )}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
      </Dialog>
    </div>
  );
}
