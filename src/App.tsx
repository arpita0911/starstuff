import { RouterProvider } from 'react-router-dom';
import { getConfig } from '@/lib/env.ts';
import { AppProvider } from '@/state/AppProvider.tsx';
import { router, Unconfigured } from './router.tsx';

export function App() {
  if (!getConfig()) return <Unconfigured />;
  return (
    <AppProvider>
      <RouterProvider router={router} />
    </AppProvider>
  );
}
