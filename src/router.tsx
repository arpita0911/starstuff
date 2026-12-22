// Route map (P2.2). Protected routes accept a locally verified owner even offline; the login form
// is required only when no owner is remembered on this device.
import { Navigate, createBrowserRouter, useLocation, useRouteError, type RouteObject } from 'react-router-dom';
import { AppShell } from '@/components/AppShell.tsx';
import { StarMark } from '@/components/StarMark.tsx';
import { CalendarPage } from '@/pages/CalendarPage.tsx';
import { JournalPage } from '@/pages/JournalPage.tsx';
import { LoginPage } from '@/pages/LoginPage.tsx';
import { NotFoundPage } from '@/pages/NotFoundPage.tsx';
import { SettingsPage } from '@/pages/SettingsPage.tsx';
import { StatsPage } from '@/pages/StatsPage.tsx';
import { TodayPage } from '@/pages/TodayPage.tsx';
import { useApp } from '@/state/useApp.ts';

function Splash() {
  return (
    <div className="center-screen" role="status" aria-label="Loading Starstuff">
      <div className="stack">
        <StarMark className="splash-mark" />
      </div>
    </div>
  );
}

export function Unconfigured() {
  return (
    <div className="center-screen">
      <div className="stack">
        <StarMark className="splash-mark" />
        <h1>Starstuff isn’t configured yet</h1>
        <p className="muted">This build is missing its Supabase settings. See docs/DEPLOYMENT.md.</p>
      </div>
    </div>
  );
}

function Protected() {
  const { phase } = useApp();
  const location = useLocation();
  if (phase === 'booting') return <Splash />;
  if (phase === 'signed_out') return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <AppShell />;
}

function RootRedirect() {
  const { phase } = useApp();
  if (phase === 'booting') return <Splash />;
  return <Navigate to={phase === 'ready' ? '/today' : '/login'} replace />;
}

function LoginRoute() {
  const { phase } = useApp();
  if (phase === 'booting') return <Splash />;
  return <LoginPage />;
}

function RouteError() {
  const error = useRouteError();
  console.error('route error', error instanceof Error ? error.name : 'unknown');
  return (
    <div className="center-screen">
      <div className="stack">
        <h1>Something went wrong</h1>
        <p className="muted">Your progress is saved on this device.</p>
        <a className="btn btn-primary" href="/today">
          Back to today
        </a>
      </div>
    </div>
  );
}

const routes: RouteObject[] = [
  { path: '/', element: <RootRedirect />, errorElement: <RouteError /> },
  { path: '/login', element: <LoginRoute />, errorElement: <RouteError /> },
  {
    element: <Protected />,
    errorElement: <RouteError />,
    children: [
      { path: '/today', element: <TodayPage /> },
      { path: '/play/:date/:gameId', lazy: () => import('@/pages/GamePage.tsx').then((m) => ({ Component: m.GamePage })), HydrateFallback: Splash },
      { path: '/calendar', element: <CalendarPage /> },
      { path: '/journal', element: <JournalPage /> },
      { path: '/stats', element: <StatsPage /> },
      { path: '/settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
