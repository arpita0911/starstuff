// Cross-engine smoke (Chromium and WebKit). WebKit is not a substitute for testing on a real iPhone.
import { expect, test } from '@playwright/test';
import { resetBackend, signInToToday } from './helpers';

test('sign in, open each game, unknown routes show not found', async ({ page, request }) => {
  await resetBackend(request, 0);
  await signInToToday(page);
  const count = await page.locator('.game-card').count();
  for (let i = 0; i < count; i++) {
    await page.locator('.game-card').nth(i).click();
    await expect(page.locator('.game-panel')).toBeVisible();
    await page.goto('/today');
  }
  await page.goto('/definitely-not-a-page');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: /today/i })).toBeVisible();
});

test('manifest and security headers are served', async ({ request }) => {
  const res = await request.get('/manifest.webmanifest');
  const m = (await res.json()) as { display: string; start_url: string; icons: unknown[] };
  expect(m.display).toBe('standalone');
  expect(m.start_url).toBe('/today');
  expect(m.icons.length).toBeGreaterThanOrEqual(3);
  const html = await request.get('/today');
  expect(html.headers()['content-security-policy']).toContain("default-src 'self'");
  expect(html.headers()['x-content-type-options']).toBe('nosniff');
});
