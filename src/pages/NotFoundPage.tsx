import { Orbit } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState.tsx';

export function NotFoundPage() {
  return (
    <div className="page-enter">
      <EmptyState
        icon={<Orbit size={26} strokeWidth={1.6} />}
        title="Lost in space"
        level={1}
        action={
          <Link className="btn btn-primary" to="/today">
            Back to today
          </Link>
        }
      >
        This page doesn’t exist.
      </EmptyState>
    </div>
  );
}
