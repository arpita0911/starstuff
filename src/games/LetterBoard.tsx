// Starspell grid: 6 rows x word length (4–9). Each tile has a text label ("P, correct position"),
// and correct/present tiles also carry a shape cue, so colour is never the only signal.
import type { LetterMark } from '@domain/types.ts';

const MARK_TEXT: Record<LetterMark, string> = {
  correct: 'correct position',
  present: 'in the word, wrong position',
  absent: 'not in the word',
};

type Props = {
  length: number;
  rows: number;
  guesses: { word: string; marks: LetterMark[] }[];
  current: string | null;
  invalid: boolean;
  revealRow: number | null;
  /** The answer, shown in the next empty row with its own outlined style after "Reveal answer". */
  answer?: string | null;
  animateAnswer?: boolean;
};

export function LetterBoard({ length, rows, guesses, current, invalid, revealRow, answer = null, animateAnswer = false }: Props) {
  return (
    <div className={`letter-board${length >= 7 ? ' wide' : ''}`} style={{ ['--cols' as string]: length }} aria-label="Guesses">
      {Array.from({ length: rows }, (_, r) => {
        const guess = guesses[r];
        const isCurrent = !guess && current !== null && r === guesses.length;
        const isAnswer = !guess && !!answer && r === guesses.length;
        const letters = guess ? guess.word : isCurrent ? current : isAnswer ? answer : '';
        const label = guess
          ? `Guess ${r + 1}: ${guess.word.toUpperCase()}`
          : isAnswer
            ? `Revealed answer: ${letters.toUpperCase()}`
            : isCurrent
              ? `Guess ${r + 1}, typing: ${letters.toUpperCase() || 'empty'}`
              : `Guess ${r + 1}, empty`;
        if (isAnswer) {
          return (
            <div key={r} role="group" aria-label={label} className={`letter-row answer-row${animateAnswer ? ' animate' : ''}`}>
              {[...letters].map((ch, i) => (
                <div key={i} className="tile answer" style={{ ['--i' as string]: i }} aria-hidden="true">
                  <span>{ch}</span>
                </div>
              ))}
            </div>
          );
        }
        return (
          <div key={r} role="group" aria-label={label} className={`letter-row${isCurrent ? ' current' : ''}${isCurrent && invalid ? ' invalid' : ''}`}>
            {Array.from({ length }, (_, i) => {
              const letter = letters[i] ?? '';
              const mark = guess?.marks[i];
              const cls = mark ? mark : letter ? 'filled' : '';
              return (
                <div
                  key={i}
                  role="img"
                  aria-label={letter ? `${letter.toUpperCase()}${mark ? `, ${MARK_TEXT[mark]}` : ''}` : 'empty'}
                  className={`tile ${cls}${guess && revealRow === r ? ' revealed' : ''}`}
                  style={guess && revealRow === r ? { ['--i' as string]: i } : undefined}
                >
                  <span aria-hidden="true">{letter}</span>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
