import { BookOpen, CalendarDays, ChartNoAxesColumn, Orbit } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const ITEMS = [
  { to: '/today', label: 'Today', Icon: Orbit },
  { to: '/calendar', label: 'Calendar', Icon: CalendarDays },
  { to: '/journal', label: 'Journal', Icon: BookOpen },
  { to: '/stats', label: 'Stats', Icon: ChartNoAxesColumn },
] as const;

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Main">
      <ul>
        {ITEMS.map(({ to, label, Icon }) => (
          <li key={to}>
            <NavLink to={to}>
              <span className="nav-icon">
                <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
              </span>
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
