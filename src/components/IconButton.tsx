import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode; variant?: 'plain' | 'on-image' };

/** Icon-only button: always has an accessible name. */
export function IconButton({ label, children, variant = 'plain', className, type = 'button', ...rest }: Props) {
  return (
    <button type={type} aria-label={label} title={label} className={`icon-btn${variant === 'on-image' ? ' on-image' : ''}${className ? ` ${className}` : ''}`} {...rest}>
      {children}
    </button>
  );
}
