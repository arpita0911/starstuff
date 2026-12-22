// On-screen QWERTY keyboard. Key colours come from the shared keyboardStatus (never downgraded);
// each key's accessible name includes its status.
import { Delete } from 'lucide-react';
import type { KeyStatus } from '@domain/types.ts';

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const STATUS_TEXT: Record<KeyStatus, string> = { correct: ', correct', present: ', in the word', absent: ', not in the word', unused: '' };

type Props = { status: Record<string, KeyStatus>; onKey: (key: string) => void; disabled?: boolean };

export function LetterKeyboard({ status, onKey, disabled }: Props) {
  return (
    <div className="letter-keyboard" role="group" aria-label="Keyboard">
      {ROWS.map((row, r) => (
        <div className="key-row" key={row}>
          {r === 2 ? (
            <button type="button" className="key wide" disabled={disabled} onClick={() => onKey('Enter')}>
              Enter
            </button>
          ) : null}
          {[...row].map((k) => {
            const s = status[k] ?? 'unused';
            return (
              <button key={k} type="button" className={`key ${s === 'unused' ? '' : s}`} disabled={disabled} aria-label={`${k.toUpperCase()}${STATUS_TEXT[s]}`} onClick={() => onKey(k)}>
                {k}
              </button>
            );
          })}
          {r === 2 ? (
            <button type="button" className="key wide" disabled={disabled} aria-label="Backspace" onClick={() => onKey('Backspace')}>
              <Delete size={20} strokeWidth={1.8} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}
