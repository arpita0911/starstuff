// Layout at the required widths, keyboard access, reduced motion and notification capability.
import { expect, test } from '@playwright/test';
import { GAMES, expectNoHorizontalOverflow, resetBackend, shot, signInToToday } from './helpers';

const WIDTHS = [320, 360, 375, 390, 430, 768, 1440];

test('no horizontal overflow on any primary screen at each width', async ({ page, request }) => {
  test.setTimeout(300_000);
  const { today } = await resetBackend(request, 20);
  await signInToToday(page);
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: width >= 768 ? 900 : 760 });
    for (const path of ['/today', '/calendar', '/journal', '/stats', '/settings', ...GAMES.map((g) => `/play/${today}/${g}`)]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForTimeout(150);
      await expectNoHorizontalOverflow(page);
    }
    await page.goto('/today');
    await expect(page.locator('.game-card')).toHaveCount(GAMES.length);
    await shot(page, `today-${width}`);
  }
});

test('keyboard users can reach and play a game; focus is visible', async ({ page, request, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari only tabs to links with Option+Tab by default');
  await resetBackend(request, 0);
  await signInToToday(page);
  const card = page.locator('.game-card').first();
  for (let i = 0; i < 12 && !(await card.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(card).toBeFocused();
  const outline = await card.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe('none');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Cosmic Mystery' })).toBeVisible();
  await expect(page.locator('h1')).toBeFocused();
});

test('reduced motion disables decorative animation', async ({ page, request }) => {
  await resetBackend(request, 0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await signInToToday(page);
  const animated = await page.evaluate(() =>
    [...document.querySelectorAll('*')].filter((el) => {
      const s = getComputedStyle(el);
      return s.animationName !== 'none' && parseFloat(s.animationDuration) > 0.02 && s.animationIterationCount === 'infinite';
    }).length,
  );
  expect(animated).toBe(0);
});

test('reminders: denied permission is explained, nothing is registered', async ({ page, request, context }) => {
  await resetBackend(request, 0);
  await context.clearPermissions();
  await signInToToday(page);
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Reminders' })).toBeVisible();
  if (!(await page.evaluate(() => 'Notification' in window))) {
    // iPhone Safari outside a Home Screen app: no Notification API. Explain how to enable instead.
    await expect(page.locator('#reminders-h').locator('..')).toContainText(/Home Screen|doesn’t support notifications/);
    await shot(page, 'settings-reminders-iphone');
    return;
  }
  await page.evaluate(() => {
    Object.defineProperty(Notification, 'permission', { get: () => 'denied' });
    Notification.requestPermission = () => Promise.resolve('denied');
  });
  const toggle = page.getByRole('switch');
  if (await toggle.isEnabled()) await toggle.click();
  await expect(page.locator('#reminders-h').locator('..')).toContainText(/blocked|Allow them|denied/i);
  await expect(toggle).not.toBeChecked();
  await shot(page, 'settings-reminders-denied');
});
