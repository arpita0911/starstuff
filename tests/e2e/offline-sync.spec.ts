// Offline play after bootstrap, reload while offline, automatic sync, conflict with a second
// device, and re-authentication without losing the local queue.
import { expect, test } from '@playwright/test';
import { chooseBinary, dev, record, resetBackend, scheduled, serverAttempts, shot, signInToToday } from './helpers';

test('plays offline, survives an offline reload, then syncs when back online', async ({ page, context, request }) => {
  const { today } = await resetBackend(request, 0);
  await signInToToday(page);
  // Wait until the service worker controls the page and today's photos are on the device.
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, null, { timeout: 30_000 });
  await page.goto('/settings');
  await expect(page.getByTestId('offline-status')).toContainText('Available offline through', { timeout: 60_000 });

  await context.setOffline(true);
  await page.goto('/today').catch(() => undefined);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: /^Offline/ })).toBeVisible();

  const row = await scheduled(request, today, 'fact_or_fiction');
  const q = record<{ isTrue: boolean }>(row.questionId);
  await page.locator('.game-card', { hasText: 'Fact or Fiction' }).click();
  await chooseBinary(page, q.isTrue ? 'Fact' : 'Fiction');
  await expect(page.getByRole('heading', { name: 'Correct guess' })).toBeVisible();
  // The NTS photo is available offline too.
  await page.goto('/today');
  await page.locator('.game-card', { hasText: 'Name That Space' }).click();
  await expect.poll(() => page.locator('.photo-frame img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  await shot(page, 'offline-name-that-space');

  await page.goto('/today');
  await expect(page.getByRole('status').filter({ hasText: /1 game waiting to sync/ })).toBeVisible();
  await shot(page, 'offline-today');
  expect((await serverAttempts(request)).some((a) => a.gameId === 'fact_or_fiction')).toBe(false);

  await context.setOffline(false);
  await expect
    .poll(async () => (await serverAttempts(request)).find((a) => a.gameId === 'fact_or_fiction' && a.date === today)?.result?.outcome, { timeout: 30_000 })
    .toBe('won');
  await expect(page.getByRole('status').filter({ hasText: /waiting to sync/ })).toHaveCount(0);
});

test('an expired session keeps local progress and asks to sign in again', async ({ page, request }) => {
  const { today } = await resetBackend(request, 0);
  await signInToToday(page);
  await dev(request, 'revoke-sessions');
  const row = await scheduled(request, today, 'fact_or_fiction');
  const q = record<{ isTrue: boolean }>(row.questionId);
  await page.locator('.game-card', { hasText: 'Fact or Fiction' }).click();
  await chooseBinary(page, q.isTrue ? 'Fiction' : 'Fact');
  await expect(page.getByRole('heading', { name: 'Wrong guess' })).toBeVisible();
  await page.goto('/today');
  await expect(page.getByText('Sign in again to sync your progress.')).toBeVisible({ timeout: 30_000 });
  await shot(page, 'reauth-banner');
  expect((await serverAttempts(request)).length).toBe(0);

  await page.getByRole('link', { name: /Sign in/ }).first().click();
  await page.getByLabel('Email').fill('owner@starstuff.test');
  await page.getByLabel('Password', { exact: true }).fill(process.env.STARSTUFF_DEV_OWNER_PASSWORD ?? 'local-dev-only-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
  await expect
    .poll(async () => (await serverAttempts(request)).find((a) => a.gameId === 'fact_or_fiction')?.result?.outcome, { timeout: 30_000 })
    .toBe('lost');
  await expect(page.getByRole('img', { name: '1 of 5 games complete' })).toBeVisible();
});

test('the earliest completion wins across devices; the later device adopts it', async ({ browser, request }) => {
  const { today } = await resetBackend(request, 0);
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const laptop = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const a = await phone.newPage();
  const b = await laptop.newPage();
  await signInToToday(a);
  await signInToToday(b);
  const row = await scheduled(request, today, 'fact_or_fiction');
  const q = record<{ isTrue: boolean }>(row.questionId);

  // Phone finishes first (a win) and syncs.
  await a.locator('.game-card', { hasText: 'Fact or Fiction' }).click();
  await chooseBinary(a, q.isTrue ? 'Fact' : 'Fiction');
  await expect(a.getByRole('heading', { name: 'Correct guess' })).toBeVisible();
  await expect.poll(async () => (await serverAttempts(request)).find((x) => x.gameId === 'fact_or_fiction')?.result?.outcome, { timeout: 30_000 }).toBe('won');

  // Laptop, offline and unaware, finishes later with a loss.
  await laptop.setOffline(true);
  await b.locator('.game-card', { hasText: 'Fact or Fiction' }).click();
  await chooseBinary(b, q.isTrue ? 'Fiction' : 'Fact');
  await expect(b.getByRole('heading', { name: 'Wrong guess' })).toBeVisible();

  // Back online, the server keeps the earlier completion and the laptop adopts it.
  await laptop.setOffline(false);
  await expect(b.getByRole('heading', { name: 'Correct guess' })).toBeVisible({ timeout: 30_000 });
  expect((await serverAttempts(request)).find((x) => x.gameId === 'fact_or_fiction')?.result?.outcome).toBe('won');
  await b.reload();
  await expect(b.getByRole('heading', { name: 'Correct guess' })).toBeVisible();
  await phone.close();
  await laptop.close();
});

test('signing out with unsynced games warns first and keeps them unless discarded', async ({ page, context, request }) => {
  const { today } = await resetBackend(request, 0);
  await signInToToday(page);
  await context.setOffline(true);
  const row = await scheduled(request, today, 'fact_or_fiction');
  const q = record<{ isTrue: boolean }>(row.questionId);
  await page.locator('.game-card', { hasText: 'Fact or Fiction' }).click();
  await chooseBinary(page, q.isTrue ? 'Fact' : 'Fiction');
  await expect(page.getByRole('heading', { name: 'Correct guess' })).toBeVisible();
  await page.goto('/settings').catch(() => undefined);
  await page.getByRole('button', { name: 'Sign out' }).click();
  const dialog = page.getByRole('dialog', { name: 'Sign out without syncing?' });
  await expect(dialog).toBeVisible();
  await shot(page, 'signout-pending-warning');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeFocused();
  await context.setOffline(false);
  await expect.poll(async () => (await serverAttempts(request)).find((a) => a.gameId === 'fact_or_fiction')?.result?.outcome, { timeout: 30_000 }).toBe('won');
});
