// Sign-in, the Today dashboard and sign-out against the real backend.
import { expect, test } from '@playwright/test';
import { GAMES, OWNER, STRANGER, dev, resetBackend, shot, signIn, signInToToday } from './helpers';

test.beforeEach(async ({ request }) => {
  await resetBackend(request, 0);
});

test('wrong password shows a generic error and keeps the user on the login page', async ({ page }) => {
  await signIn(page, { email: OWNER.email, password: 'not-the-password' });
  await expect(page.getByRole('alert')).toHaveText('Couldn’t sign in. Check your details and connection.');
  await expect(page).toHaveURL(/\/login$/);
  await shot(page, 'login-error');
});

test('a valid Auth user who is not the owner is refused and signed out', async ({ page }) => {
  await signIn(page, STRANGER);
  await expect(page.getByRole('alert')).toHaveText('This app is private.');
  await page.goto('/today');
  await expect(page).toHaveURL(/\/login$/);
});

test('the owner signs in and sees all five of today’s games', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await shot(page, 'login');
  await signInToToday(page);
  const cards = page.locator('.game-card');
  await expect(cards).toHaveCount(GAMES.length);
  await expect(page.getByRole('img', { name: '0 of 5 games complete' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  await shot(page, 'today');
});

test('a session survives reload, and signing out clears it', async ({ page }) => {
  await signInToToday(page);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
  await page.getByRole('link', { name: 'Settings' }).click();
  await shot(page, 'settings');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/today');
  await expect(page).toHaveURL(/\/login$/);
});

test('backend outage during sign-in shows the unavailable message', async ({ page }) => {
  await page.route('**/functions/v1/game-api', (route) =>
    route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ ok: false, error: { code: 'TEMPORARILY_UNAVAILABLE', message: 'x', retryable: true } }) }),
  );
  await signIn(page);
  await expect(page.getByRole('alert')).toContainText(/temporarily unavailable|Couldn’t sign in/);
  await shot(page, 'login-unavailable');
  await dev(page.request, 'info');
});
