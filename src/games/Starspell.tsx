// Starspell: guess the space word (4–9 letters) in six valid guesses. Dictionary checks, two-pass
// letter evaluation and keyboard state all come from the shared engine; invalid guesses consume
// nothing. Physical keys work only while this game is being played and nothing else has focus.
import { useCallback, useEffect, useRef, useState } from 'react';
import { LIMITS } from '@domain/constants.ts';
import type { StarspellState } from '@domain/engine.ts';
import type { LetterMark, PlayStarspell } from '@domain/types.ts';
import { ResultPanel } from '@/components/ResultPanel.tsx';
import { RevealAnswer } from '@/components/RevealAnswer.tsx';
import { isCompleted } from '@/lib/status.ts';
import { LetterBoard } from './LetterBoard.tsx';
import { LetterKeyboard } from './LetterKeyboard.tsx';
import { messageFor, type GameProps } from './types.ts';

const clean = (text: string | undefined, n: number): string => (text ?? '').toLowerCase().replace(/[^a-z]/g, '').slice(0, n);

const MARK_WORD: Record<LetterMark, string> = { correct: 'correct', present: 'wrong position', absent: 'not in word' };

export function Starspell({ game, next }: GameProps) {
  const q = game.assignment!.question as PlayStarspell;
  const state = game.state as StarspellState;
  const finished = isCompleted(state.status);
  const n = q.word.length;
  const current = clean(game.draft.text, n);
  const [message, setMessage] = useState('');
  const [announce, setAnnounce] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [revealRow, setRevealRow] = useState<number | null>(null);
  const [justFinished, setJustFinished] = useState(false);
  const busy = useRef(false);
  const left = LIMITS.starspellGuesses - state.guesses.length;

  const submit = useCallback(async () => {
    if (busy.current) return;
    if (current.length < n) {
      setMessage(`Use all ${n} letters.`);
      setInvalid(true);
      return;
    }
    busy.current = true;
    try {
      const r = await game.act({ type: 'submit_word', value: current });
      if (!r.ok) {
        if (r.code === 'BUSY') return;
        setMessage(r.code === 'WRONG_WORD_LENGTH' ? `The word has ${n} letters.` : messageFor(r.code, r.message));
        setInvalid(true);
        return;
      }
      const s = r.state as StarspellState;
      const last = s.guesses[s.guesses.length - 1]!;
      setRevealRow(s.guesses.length - 1);
      setMessage('');
      setInvalid(false);
      setAnnounce(`${last.word.toUpperCase()}: ${[...last.word].map((ch, i) => `${ch.toUpperCase()} ${MARK_WORD[last.marks[i]!]}`).join(', ')}.`);
      if (s.status !== 'in_progress') setJustFinished(true);
    } finally {
      busy.current = false;
    }
  }, [current, game, n]);

  async function revealAnswer() {
    const r = await game.act({ type: 'reveal_answer' });
    if (!r.ok) {
      if (r.code !== 'BUSY') setMessage(messageFor(r.code, r.message));
      return;
    }
    setMessage('');
    setInvalid(false);
    setAnnounce(`The word was ${q.word.toUpperCase()}.`);
    setJustFinished(true);
  }

  const onKey = useCallback(
    (key: string) => {
      if (finished) return;
      if (key === 'Enter') {
        void submit();
        return;
      }
      setInvalid(false);
      setMessage('');
      if (key === 'Backspace') {
        game.setDraft((prev) => ({ text: clean(prev.text, n).slice(0, -1) }));
        return;
      }
      if (/^[a-z]$/i.test(key)) game.setDraft((prev) => ({ text: clean(clean(prev.text, n) + key.toLowerCase(), n) }));
    },
    [finished, game, n, submit],
  );

  // Physical keyboard: only letters, Enter and Backspace, never with modifiers, never while a
  // form field or dialog has focus, and never after the game has finished.
  useEffect(() => {
    if (finished) return;
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.closest('input, textarea, select, [contenteditable="true"]') || t.closest('dialog'))) return;
      if (document.querySelector('dialog[open]')) return;
      const isButtonFocus = t?.tagName === 'BUTTON' || t?.tagName === 'A';
      if (e.key === 'Enter') {
        if (isButtonFocus && !t?.classList.contains('key')) return; // let focused buttons/links act
        e.preventDefault();
        onKey('Enter');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        onKey('Backspace');
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        onKey(e.key);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [finished, onKey]);

  return (
    <div className="game-panel">
      <div className="starspell-head">
        <p className="starspell-meta">
          {finished ? `${n}-letter space word` : `${left} ${left === 1 ? 'guess' : 'guesses'} left · ${n} letters`}
        </p>
        {!finished ? <RevealAnswer variant="compact" onReveal={revealAnswer} /> : null}
      </div>
      <LetterBoard
        length={n}
        rows={LIMITS.starspellGuesses}
        guesses={state.guesses}
        current={finished ? null : current}
        invalid={invalid}
        revealRow={revealRow}
        answer={state.status === 'revealed' ? q.word : null}
        animateAnswer={justFinished}
      />
      <p className="starspell-feedback" role="status" aria-live="polite">
        {message}
      </p>
      <p className="visually-hidden" aria-live="polite">
        {announce}
      </p>
      {!finished ? (
        <LetterKeyboard status={state.keyboard} onKey={onKey} />
      ) : state.result ? (
        <ResultPanel
          result={state.result}
          answerLabel="The word"
          answer={q.word.toUpperCase()}
          explanation={q.explanation}
          fact={q.fact}
          next={next}
          focusOnMount={justFinished}
        />
      ) : null}
    </div>
  );
}
