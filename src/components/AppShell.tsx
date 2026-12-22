// Protected layout: starfield, one scrolling main area, and the bottom nav on the four primary tabs.
// On route changes focus moves to the new page's heading for screen-reader users.
import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { BottomNav } from './BottomNav.tsx';
import { Starfield } from './Starfield.tsx';

const PRIMARY = new Set(['/today', '/calendar', '/journal', '/stats']);

export function AppShell() {
  const { pathname } = useLocation();
  const primary = PRIMARY.has(pathname);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    const h1 = main.current?.querySelector<HTMLElement>('h1');
    h1?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="app">
      <Starfield twinkle />
      <main ref={main} className={`page${primary ? ' with-nav' : ' game-page'}`}>
        <Outlet />
      </main>
      {primary ? <BottomNav /> : null}
    </div>
  );
}
