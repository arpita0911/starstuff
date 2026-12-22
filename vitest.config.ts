import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const r = (p: string): string => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: '@domain', replacement: r('./supabase/functions/_shared/domain') },
      { find: '@', replacement: r('./src') },
    ],
  },
  test: {
    // tests/unit: pure domain and tooling (node). tests/web: browser modules and components
    // (each file opts into jsdom with a `@vitest-environment jsdom` comment).
    include: ['tests/unit/**/*.test.ts', 'tests/web/**/*.test.{ts,tsx}'],
    environment: 'node',
  },
});
