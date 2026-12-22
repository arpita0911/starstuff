import type { ReactNode } from 'react';

type Props = { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode; /** 1 when the empty state is the whole page. */ level?: 1 | 2 };

export function EmptyState({ icon, title, children, action, level = 2 }: Props) {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">
        {icon}
      </div>
      <Heading tabIndex={level === 1 ? -1 : undefined}>{title}</Heading>
      {children ? <p>{children}</p> : null}
      {action}
    </div>
  );
}
