// "Reveal answer": a visually secondary action available in every game until it is finished.
// It asks for confirmation, then submits a real `reveal_answer` action through the shared engine
// (saved locally first, synced and validated by the server like any other move).
import { Eye } from 'lucide-react';
import { useState } from 'react';
import { Dialog } from './Dialog.tsx';

type Props = {
  onReveal: () => Promise<unknown>;
  /** `inline` sits under the main action; `compact` fits a meta line (Starspell). */
  variant?: 'inline' | 'compact';
  disabled?: boolean;
};

export function RevealAnswer({ onReveal, variant = 'inline', disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    setOpen(false);
    // Let the dialog close (and its history entry pop) before the game switches to its result.
    await new Promise((r) => setTimeout(r, 60));
    try {
      await onReveal();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={`btn-reveal ${variant}`} disabled={disabled || busy} onClick={() => setOpen(true)}>
        <Eye size={variant === 'compact' ? 15 : 16} strokeWidth={1.8} aria-hidden="true" />
        Reveal answer
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Reveal the answer?" className="confirm-dialog">
        <div className="dialog-body">
          <p className="muted">Reveal the answer and discover the space fact? This will complete the challenge, but your streak will be broken.</p>
          <div className="dialog-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Keep playing
            </button>
            <button type="button" className="btn btn-primary" onClick={() => void confirm()}>
              Reveal answer
            </button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
