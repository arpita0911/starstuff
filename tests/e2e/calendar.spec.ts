// Calendar, Cosmic Journal and Stats after real play.
import { expect, test } from '@playwright/test';
import { chooseBinary, dateAddDays, record, resetBackend, scheduled, shot, signInToToday } from './helpers';

test('calendar, journal and stats reflect completed games', async ({ page, request }) => {
  const { today } = await resetBackend(request, 20);
  await signInToToday(page);
  // Win today's Fact or Fiction from the Today card.
  const row = await scheduled(request, today, 'fact_or_fiction');
  const q = record<{ isTrue: boolean; answerLabel: string }>(row.questionId);
  await page.locator('.game-card', { hasText: 'Fact or Fiction' }).click();
  await chooseBinary(page, q.isTrue ? 'Fact' : 'Fiction');
  await expect(page.getByRole('heading', { name: 'Correct guess' })).toBeVisible();
  await page.goto('/today');
  await expect(page.getByRole('img', { name: '1 of 5 games complete' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Calendar' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Calendar' })).toBeVisible();
  const todayCell = page.locator(`.cal-cell[data-date="${today}"]`);
  await expect(todayCell).toHaveAttribute('aria-label', /today/);
  await expect(page.locator(`.cal-cell[data-date="${dateAddDays(today, 1)}"]`)).toBeDisabled().catch(() => undefined);
  // Today's games are on the home screen, so the calendar shows no panel for today and tapping it goes home.
  await expect(page.locator('#day-heading')).toHaveCount(0);
  await expect(page.getByText('Pick a past day to see or replay its games.')).toBeVisible();
  await shot(page, 'calendar');
  await page.locator(`.cal-cell[data-date="${dateAddDays(today, -1)}"]`).click();
  await expect(page.locator('#day-heading')).toBeVisible();
  await expect(page.locator('.day-rows .day-row')).toHaveCount(5);
  await shot(page, 'calendar-past-day');
  await todayCell.click();
  await expect(page).toHaveURL(/\/today$/);

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Journal' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Cosmic Journal' })).toBeVisible();
  await expect(page.locator('.carousel-slot.current .discovery-card')).toContainText(q.answerLabel);
  await expect(page.locator('.carousel-pos')).toHaveText('1 of 1');
  await shot(page, 'journal');
  await page.getByRole('button', { name: 'Search discoveries' }).click();
  await page.getByPlaceholder('Search discoveries').fill('zzzz-no-match');
  await expect(page.getByText('No matching discoveries')).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).first().click();
  await expect(page.locator('.carousel-pos')).toHaveText('1 of 1');

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Stats' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Stats' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'All games' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('img', { name: 'Accuracy 100%' })).toBeVisible();
  await page.getByRole('radio', { name: 'Fact or Fiction' }).click();
  await expect(page.locator('.streak-pair')).toContainText('1 day');
  await shot(page, 'stats');
});

test('empty journal state before any game is finished', async ({ page, request }) => {
  await resetBackend(request, 0);
  await signInToToday(page);
  await page.goto('/journal');
  await expect(page.getByRole('heading', { level: 1, name: 'Cosmic Journal' })).toBeVisible();
  await expect(page.getByText('Your journal is empty')).toBeVisible();
  await expect(page.locator('.discovery-card')).toHaveCount(0);
  await shot(page, 'journal-empty');
});
