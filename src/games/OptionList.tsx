// Radio-group answer options for Name That Space, Event Horizon and Fact or Fiction.
// Before submit only the selection is highlighted (never correctness); after the result the
// options are read-only and marked with icons and text, not colour alone.
import { Check, X } from 'lucide-react';
import { useId } from 'react';

export type OptionItem = { id: string; text: string };

/** Options in the assignment's persisted display order (never reshuffled on reload or another device). */
export function orderedOptions<T extends { id: string }>(options: readonly T[], order: readonly string[] | null): T[] {
  if (!order) return [...options];
  return order.map((id) => options.find((o) => o.id === id)).filter((o): o is T => !!o);
}

type Props = {
  legend: string;
  options: OptionItem[];
  selected: string | null;
  onSelect: (id: string) => void;
  /** After the result: the correct and the submitted option. */
  locked?: { correctId: string; submittedId: string | null } | null;
  disabled?: boolean;
  binary?: boolean;
  showKeys?: boolean;
};

export function OptionList({ legend, options, selected, onSelect, locked, disabled, binary, showKeys = true }: Props) {
  const name = useId();
  return (
    <fieldset className={`option-list${binary ? ' binary-options' : ''}`}>
      <legend className="visually-hidden">{legend}</legend>
      {options.map((o, i) => {
        const isCorrect = locked?.correctId === o.id;
        const isSubmitted = locked?.submittedId === o.id;
        const cls = locked ? (isCorrect ? 'correct' : isSubmitted ? 'incorrect' : 'dim') : selected === o.id ? 'selected' : '';
        return (
          <label key={o.id} className={`option ${cls}${locked ? ' locked' : ''}`} data-option={o.id}>
            <input
              type="radio"
              name={name}
              value={o.id}
              checked={locked ? isSubmitted : selected === o.id}
              disabled={!!locked || disabled}
              onChange={() => onSelect(o.id)}
            />
            {!binary && showKeys ? (
              <span className="option-key" aria-hidden="true">
                {String.fromCharCode(65 + i)}
              </span>
            ) : null}
            <span className="option-text">{o.text}</span>
            {locked && (isCorrect || isSubmitted) ? (
              <span className="option-state">
                {isCorrect ? <Check size={16} strokeWidth={2.4} aria-hidden="true" /> : <X size={16} strokeWidth={2.4} aria-hidden="true" />}
                {isCorrect ? (isSubmitted ? 'Your answer · correct' : 'Correct answer') : 'Your answer'}
              </span>
            ) : binary || !locked ? null : <span />}
          </label>
        );
      })}
    </fieldset>
  );
}
