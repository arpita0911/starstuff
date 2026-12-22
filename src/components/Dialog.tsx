// Native <dialog> with modal focus handling, Escape, the browser/Android back button, and focus
// restored to the opener on close.
import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { IconButton } from './IconButton.tsx';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Visually hide the title (still the accessible name). */
  hideTitle?: boolean;
  wide?: boolean;
  className?: string;
  children: ReactNode;
};

export function Dialog({ open, onClose, title, hideTitle, wide, className, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  const pushed = useRef(false);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      opener.current = document.activeElement;
      dialog.showModal();
      history.pushState({ ...(history.state as object | null), starstuffDialog: true }, '');
      pushed.current = true;
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const handleClose = () => {
      if (pushed.current) {
        pushed.current = false;
        if ((history.state as { starstuffDialog?: boolean } | null)?.starstuffDialog) history.back();
      }
      const el = opener.current as HTMLElement | null;
      if (el && typeof el.focus === 'function') el.focus();
      onCloseRef.current();
    };
    const onPop = () => {
      if (dialog.open) {
        pushed.current = false;
        dialog.close();
      }
    };
    dialog.addEventListener('close', handleClose);
    window.addEventListener('popstate', onPop);
    return () => {
      dialog.removeEventListener('close', handleClose);
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={`dialog${wide ? ' wide' : ''}${className ? ` ${className}` : ''}`}
      aria-labelledby={titleId}
      onClick={(e) => {
        // Click on the backdrop closes.
        if (e.target === ref.current) ref.current?.close();
      }}
    >
      <div className="dialog-head">
        <h2 id={titleId} className={hideTitle ? 'visually-hidden' : undefined}>
          {title}
        </h2>
        {hideTitle ? <span /> : null}
        <IconButton label="Close" onClick={() => ref.current?.close()}>
          <X size={22} strokeWidth={1.7} />
        </IconButton>
      </div>
      {open ? children : null}
    </dialog>
  );
}
