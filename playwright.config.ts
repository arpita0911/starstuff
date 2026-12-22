// Playwright E2E for the Starstuff PWA (Phase 2 P2.7).
// Runs against the REAL game-api handlers and SQL on embedded PostgreSQL (scripts/dev/local-stack.ts
// --e2e, which also emulates Supabase Auth for supabase-js) and the REAL production build served the
// way Cloudflare Pages serves it (scripts/dev/serve-dist.ts applies _headers/_redirects, incl. CSP).
// Tests share one single-owner backend, so they run serially. WebKit is a simulation of Safari,
// not a guarantee of iOS behaviour.
import { defineConfig, devices } from '@playwright/test';

// STARSTUFF_E2E_API_PORT lets the suite run beside a `npm run dev:stack` that already owns 54321.
const API_PORT = Number(process.env.STARSTUFF_E2E_API_PORT ?? 54321);
const API = `http://127.0.0.1:${API_PORT}`;
const WEB = 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: WEB,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    serviceWorkers: 'allow',
  },
  projects: [
    {
      name: 'chromium-mobile',
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } },
    },
    {
      name: 'webkit-iphone',
      use: { ...devices['iPhone 13'] },
      testMatch: /(smoke|responsive)\.spec\.ts/,
    },
  ],
  webServer: [
    {
      command: `npx tsx scripts/dev/local-stack.ts --e2e --port ${API_PORT}`,
      url: `${API}/healthz`,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      stdout: 'pipe',
    },
    {
      command: 'npx vite build --logLevel warn && npx tsx scripts/dev/serve-dist.ts --port 4173',
      url: `${WEB}/manifest.webmanifest`,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      env: {
        VITE_SUPABASE_URL: API,
        VITE_SUPABASE_PUBLISHABLE_KEY: 'local-dev-publishable-key',
        // Test-only VAPID public key (public by nature; the matching private key is not used anywhere).
        VITE_VAPID_PUBLIC_KEY: 'BNbxGYNMhEIi9zrneh7mqV4oUanjLUK3m-mYZBc62frMKrEoMk88r3Lk596T0ck9xlT-Ps9mJRYyZ3dxFq3k0Ow',
      },
    },
  ],
});
