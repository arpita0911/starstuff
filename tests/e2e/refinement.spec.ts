// Refinement (2026-12-22): Reveal answer in every game, status terminology, correct-answer streaks,
// accuracy with revealed answers, the focused Stats view, the Cosmic Journal carousel and date
// filter (online and offline), IST midnight rollover and the service-worker update prompt.
// Multi-day streak rules (missed days, unfinished today, history) are unit-tested in
// tests/unit/statistics.test.ts: the server only records on-day results in real time.
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import {
  GAMES, chooseBinary, dateAddDays, record, resetBackend, scheduled, serverAttempts, shot, signIn, signInToToday, type GameKey,
} from './helpers';

const longDate = (d: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${d}T00:00:00Z`));
const card = (page: Page, game: GameKey) => page.locator(`.game-card[data-game="${game}"]`);

async function reveal(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Reveal answer' }).click();
  const dialog = page.getByRole('dialog', { name: 'Reveal the answer?' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Reveal the answer and discover the space fact? This will complete the challenge, but your streak will be broken.');
  await dialog.getByRole('button', { name: 'Reveal answer' }).click();
  await expect(page.getByRole('heading', { name: 'Answer revealed' })).toBeVisible();
}

async function serverOutcome(page: Page, date: string, game: GameKey) {
  return (await serverAttempts(page.request)).find((a) => a.date === date && a.gameId === game)?.result ?? null;
}

test.describe('reveal answer', () => {
  let today = '';
  test.beforeEach(async ({ page, request }) => {
    ({ today } = await resetBackend(request, 3));
    await signInToToday(page);
  });

  for (const game of GAMES) {
    test(`${game}: reveal completes the challenge as "Answer revealed" and the server validates it`, async ({ page, request }) => {
      const row = await scheduled(request, today, game);
      const q = record<{ answerLabel: string; fact: string; word?: string }>(row.questionId);
      await card(page, game).click();
      await expect(card(page, game)).toHaveCount(0);
      await reveal(page);
      await expect(page.getByText(q.fact)).toBeVisible();
      await expect(page.getByRole('button', { name: 'Reveal answer' })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Submit answer|^Guess$/ })).toHaveCount(0);
      if (game === 'starspell') {
        await expect(page.getByRole('group', { name: `Revealed answer: ${q.word!.toUpperCase()}` })).toBeVisible();
        await expect(page.getByRole('group', { name: 'Keyboard' })).toHaveCount(0);
        await shot(page, 'result-starspell-revealed');
      }
      if (game === 'name_that_space') await shot(page, 'result-name-that-space-revealed');
      await expect.poll(() => serverOutcome(page, today, game), { timeout: 20_000 }).toMatchObject({ outcome: 'revealed', streakEligible: true });
      await page.reload();
      await expect(page.getByRole('heading', { name: 'Answer revealed' })).toBeVisible();
      await page.goto('/today');
      await expect(card(page, game).locator('.status-chip')).toHaveText('Answer revealed');
    });
  }

  test('cancelling the confirmation (button or Escape) keeps the game playable', async ({ page }) => {
    await card(page, 'fact_or_fiction').click();
    await page.getByRole('button', { name: 'Reveal answer' }).click();
    await expect(page.getByRole('dialog', { name: 'Reveal the answer?' })).toBeVisible();
    await shot(page, 'reveal-confirm');
    await page.getByRole('button', { name: 'Keep playing' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Reveal answer' })).toBeFocused();
    await page.getByRole('button', { name: 'Reveal answer' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Submit answer' })).toBeVisible();
    await page.waitForTimeout(1500);
    expect(await serverOutcome(page, today, 'fact_or_fiction')).toBeNull();
  });

  test('Starspell: reveal after wrong guesses keeps the guesses and stops typing', async ({ page, request }) => {
    const q = record<{ word: string }>((await scheduled(request, today, 'starspell')).questionId);
    await card(page, 'starspell').click();
    await expect(page.getByRole('heading', { level: 1, name: 'Starspell' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Guess 1, typing: empty' })).toBeVisible();
    const wrong = { 4: 'moon', 5: 'orbit', 6: 'planet', 7: 'gravity', 8: 'asteroid', 9: 'telescope' }[q.word.length]!;
    const guess = wrong === q.word ? { 4: 'star', 5: 'comet', 6: 'rocket', 7: 'eclipse', 8: 'solstice', 9: 'spaceship' }[q.word.length]! : wrong;
    await page.keyboard.type(guess);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('group', { name: `Guess 1: ${guess.toUpperCase()}` })).toBeVisible();
    await reveal(page);
    await expect(page.getByRole('group', { name: `Guess 1: ${guess.toUpperCase()}` })).toBeVisible();
    await page.keyboard.type('abc');
    await expect(page.getByRole('group', { name: `Revealed answer: ${q.word.toUpperCase()}` })).toBeVisible();
    await expect.poll(async () => (await serverAttempts(page.request)).find((a) => a.gameId === 'starspell')?.actions.length, { timeout: 20_000 }).toBe(2);
  });
});

test('status terminology, correct-answer streaks and accuracy across Today, Calendar and Stats', async ({ page, request }) => {
  const { today } = await resetBackend(request, 3);
  await signInToToday(page);
  for (const g of GAMES) await expect(card(page, g).locator('.status-chip')).toHaveText('Not played');

  // Correct guess (Fact or Fiction).
  const fof = record<{ isTrue: boolean }>((await scheduled(request, today, 'fact_or_fiction')).questionId);
  await card(page, 'fact_or_fiction').click();
  await chooseBinary(page, fof.isTrue ? 'Fact' : 'Fiction');
  await expect(page.getByRole('heading', { name: 'Correct guess' })).toBeVisible();
  // Wrong guess (Event Horizon).
  const et = record<{ correctOptionId: string; options: { id: string; text: string }[] }>((await scheduled(request, today, 'space_trivia')).questionId);
  await page.goto(`/play/${today}/space_trivia`);
  await page.locator('fieldset label.option').filter({ hasText: et.options.find((o) => o.id !== et.correctOptionId)!.text }).click();
  await page.getByRole('button', { name: 'Submit answer' }).click();
  await expect(page.getByRole('heading', { name: 'Wrong guess' })).toBeVisible();
  // Answer revealed (Starspell).
  await page.goto(`/play/${today}/starspell`);
  await reveal(page);
  // In progress (Cosmic Mystery: one wrong guess).
  await page.goto(`/play/${today}/cosmic_mystery`);
  await page.getByLabel(/Your guess/).fill('definitely not this');
  await page.getByRole('button', { name: 'Guess', exact: true }).click();
  await expect(page.locator('#mystery-left')).toHaveText('2 guesses left');

  await page.goto('/today');
  await expect(card(page, 'fact_or_fiction').locator('.status-chip')).toHaveText('Correct guess');
  await expect(card(page, 'space_trivia').locator('.status-chip')).toHaveText('Wrong guess');
  await expect(card(page, 'starspell').locator('.status-chip')).toHaveText('Answer revealed');
  await expect(card(page, 'cosmic_mystery').locator('.status-chip')).toHaveText('In progress');
  await expect(card(page, 'name_that_space').locator('.status-chip')).toHaveText('Not played');
  // Streaks: only the correct answer starts one; wrong and revealed do not; an unfinished day keeps 0.
  await expect(card(page, 'fact_or_fiction')).toContainText('1-day streak');
  for (const g of ['space_trivia', 'starspell', 'cosmic_mystery'] as const) await expect(card(page, g)).toContainText('No streak yet');
  await expect(page.getByRole('img', { name: '3 of 5 games complete' })).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/Solved|Not solved/);
  await shot(page, 'today-statuses');

  // An archive (late) correct answer is completed but never starts a streak.
  const late = dateAddDays(today, -1);
  const lateNts = record<{ correctOptionId: string; options: { id: string; text: string }[] }>((await scheduled(request, late, 'name_that_space')).questionId);
  await page.goto(`/play/${late}/name_that_space`);
  await page.locator('fieldset label.option').filter({ hasText: lateNts.options.find((o) => o.id === lateNts.correctOptionId)!.text }).click();
  await page.getByRole('button', { name: 'Submit answer' }).click();
  await expect(page.getByRole('heading', { name: 'Correct guess' })).toBeVisible();
  await expect(page.getByText('Played later · doesn’t count toward the streak')).toBeVisible();
  // Calendar uses the same terms for a past day; today is not repeated there.
  await page.goto(`/calendar?date=${late}`);
  const rows = page.locator('.day-rows');
  await expect(rows.locator('.day-row', { hasText: 'Name That Space' })).toContainText('Correct guess');
  await expect(rows.locator('.day-row', { hasText: 'Starspell' })).toContainText('Not played');
  await expect(page.locator('body')).not.toContainText(/Solved|Not solved/);
  await page.goto(`/calendar?date=${today}`);
  await expect(page.locator('#day-heading')).toHaveCount(0);

  // Stats: all games pools correct ÷ completed (2 of 4 = 50%); revealed counts as completed, not correct.
  await page.goto('/stats');
  await expect(page.getByRole('img', { name: 'Accuracy 50%' })).toBeVisible();
  const grid = page.locator('.outcome-grid');
  await expect(grid.locator('.outcome.won dd')).toHaveText('2');
  await expect(grid.locator('.outcome.lost dd')).toHaveText('1');
  await expect(grid.locator('.outcome.revealed dd')).toHaveText('1');
  await expect(grid.locator('.outcome.total dd')).toHaveText('4');
  await expect(page.locator('.streak-pair')).toHaveCount(0); // no overall streak
  await shot(page, 'stats-all');
  await page.getByRole('radio', { name: 'Starspell' }).click();
  await expect(page.getByRole('img', { name: 'Accuracy 0%' })).toBeVisible();
  await expect(page.locator('.streak-pair')).toContainText('Current streak');
  await expect(page.locator('.streak-pair dd').first()).toContainText('0');
  await page.getByRole('radio', { name: 'Fact or Fiction' }).click();
  await expect(page.getByRole('img', { name: 'Accuracy 100%' })).toBeVisible();
  await expect(page.locator('.streak-pair dd').first()).toContainText('1');
  await shot(page, 'stats-game');
  await page.getByRole('radio', { name: 'Cosmic Mystery' }).click();
  await expect(page.getByRole('img', { name: /Accuracy unavailable/ })).toBeVisible();
  await expect(page.locator('.orb-value')).toHaveText('—');
  await expect(page.getByText('No completed challenges yet.')).toBeVisible();
});

test('a correct answer made offline on its day stays streak-eligible after a delayed sync', async ({ page, context, request }) => {
  const { today } = await resetBackend(request, 0);
  await signInToToday(page);
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, null, { timeout: 30_000 });
  await context.setOffline(true);
  const q = record<{ isTrue: boolean }>((await scheduled(request, today, 'fact_or_fiction')).questionId);
  await card(page, 'fact_or_fiction').click();
  await chooseBinary(page, q.isTrue ? 'Fact' : 'Fiction');
  await expect(page.getByRole('heading', { name: 'Correct guess' })).toBeVisible();
  // Offline reveal in another game.
  await page.goto('/today').catch(() => undefined);
  await card(page, 'starspell').click();
  await reveal(page);
  await page.goto('/today').catch(() => undefined);
  await expect(card(page, 'fact_or_fiction')).toContainText('1-day streak');
  await expect(page.getByRole('status').filter({ hasText: /2 games waiting to sync/ })).toBeVisible();
  await page.waitForTimeout(3000); // the delay
  expect(await serverAttempts(request)).toHaveLength(0);
  await context.setOffline(false);
  await expect.poll(() => serverOutcome(page, today, 'fact_or_fiction'), { timeout: 30_000 }).toMatchObject({ outcome: 'won', streakEligible: true });
  await expect.poll(() => serverOutcome(page, today, 'starspell'), { timeout: 30_000 }).toMatchObject({ outcome: 'revealed', streakEligible: true });
  await expect(page.getByRole('status').filter({ hasText: /waiting to sync/ })).toHaveCount(0);
});

test.describe('cosmic journal', () => {
  let today = '';
  async function discoverThree(page: Page, request: APIRequestContext) {
    ({ today } = await resetBackend(request, 3));
    await signInToToday(page);
    for (const g of ['fact_or_fiction', 'starspell', 'space_trivia'] as const) {
      await page.goto(`/play/${today}/${g}`);
      await reveal(page);
    }
  }

  test('one card at a time: arrows, keyboard and swipe, newest first, with a position indicator', async ({ page, request }) => {
    await discoverThree(page, request);
    const labels = await Promise.all(
      (['space_trivia', 'starspell', 'fact_or_fiction'] as const).map(async (g) => record<{ answerLabel: string }>((await scheduled(request, today, g)).questionId).answerLabel),
    );
    await page.goto('/journal');
    const pos = page.locator('.carousel-pos');
    const current = page.locator('.carousel-slot.current');
    await expect(pos).toHaveText('1 of 3');
    await expect(current).toContainText(labels[0]!); // newest first
    await expect(page.locator('.carousel-slot')).toHaveCount(2); // only current + neighbour are rendered
    await expect(page.getByRole('button', { name: 'Previous discovery' })).toBeDisabled();
    await shot(page, 'journal-card');
    await page.getByRole('button', { name: 'Next discovery' }).click();
    await expect(pos).toHaveText('2 of 3');
    await expect(current).toContainText(labels[1]!);
    await page.keyboard.press('ArrowRight');
    await expect(pos).toHaveText('3 of 3');
    await expect(page.getByRole('button', { name: 'Next discovery' })).toBeDisabled();
    await page.keyboard.press('ArrowLeft');
    await expect(pos).toHaveText('2 of 3');
    // Swipe left (pointer drag) moves forward; swipe right moves back.
    const box = (await page.locator('.carousel-viewport').boundingBox())!;
    const y = box.y + 60;
    const swipe = async (from: number, to: number) => {
      await page.mouse.move(from, y);
      await page.mouse.down();
      for (let k = 1; k <= 8; k++) await page.mouse.move(from + ((to - from) * k) / 8, y + k);
      await page.mouse.up();
    };
    await swipe(box.x + box.width * 0.85, box.x + box.width * 0.15);
    await expect(pos).toHaveText('3 of 3');
    await swipe(box.x + box.width * 0.15, box.x + box.width * 0.85);
    await expect(pos).toHaveText('2 of 3');
    // A mostly vertical drag does not change the card.
    await page.mouse.move(box.x + 100, y);
    await page.mouse.down();
    await page.mouse.move(box.x + 110, y + 120, { steps: 6 });
    await page.mouse.up();
    await expect(pos).toHaveText('2 of 3');
  });

  test('date filter uses the IST discovery date, has a clear reset and an empty state, and works offline', async ({ page, context, request }) => {
    await discoverThree(page, request);
    await page.goto('/journal');
    await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, null, { timeout: 30_000 });
    const filter = async (date: string) => {
      await page.getByRole('button', { name: 'Browse by discovery date' }).click();
      const dialog = page.getByRole('dialog', { name: 'Browse by date' });
      await expect(dialog).toBeVisible();
      if (date.slice(0, 7) !== today.slice(0, 7)) await dialog.getByRole('button', { name: 'Previous month' }).click();
      await dialog.getByRole('button', { name: new RegExp(`^${longDate(date)},`) }).click();
    };
    await filter(today);
    await expect(page.locator('.filter-bar')).toContainText('Discovered');
    await expect(page.locator('.carousel-pos')).toHaveText('1 of 3');
    await shot(page, 'journal-filtered');
    await filter(dateAddDays(today, -1));
    await expect(page.getByText('No discoveries on this date')).toBeVisible();
    await shot(page, 'journal-filter-empty');
    await page.getByRole('button', { name: 'Show all discoveries' }).click();
    await expect(page.locator('.filter-bar')).toHaveCount(0);
    await expect(page.locator('.carousel-pos')).toHaveText('1 of 3');

    // Offline: browsing and filtering use local data.
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Cosmic Journal' })).toBeVisible();
    await expect(page.locator('.carousel-pos')).toHaveText('1 of 3');
    await page.getByRole('button', { name: 'Next discovery' }).click();
    await expect(page.locator('.carousel-pos')).toHaveText('2 of 3');
    await filter(today);
    await expect(page.locator('.carousel-pos')).toHaveText('1 of 3');
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(page.locator('.filter-bar')).toHaveCount(0);
    await context.setOffline(false);
  });

  test('facts of unfinished challenges never appear', async ({ page, request }) => {
    const { today: t } = await resetBackend(request, 0);
    await signInToToday(page);
    const q = record<{ fact: string }>((await scheduled(request, t, 'cosmic_mystery')).questionId);
    await page.goto(`/play/${t}/cosmic_mystery`);
    await page.getByLabel(/Your guess/).fill('definitely not this');
    await page.getByRole('button', { name: 'Guess', exact: true }).click();
    await page.goto('/journal');
    await expect(page.getByText('Your journal is empty')).toBeVisible();
    await expect(page.getByText(q.fact)).toHaveCount(0);
  });
});

test('IST midnight rollover moves Today to the next day’s games (offline, on the device clock)', async ({ page, context, request }) => {
  const { today } = await resetBackend(request, 0);
  await page.clock.install({ time: new Date() });
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, null, { timeout: 30_000 });
  // Play today, so the rollover visibly resets progress.
  const q = record<{ isTrue: boolean }>((await scheduled(request, today, 'fact_or_fiction')).questionId);
  await card(page, 'fact_or_fiction').click();
  await chooseBinary(page, q.isTrue ? 'Fact' : 'Fiction');
  await expect(page.getByRole('heading', { name: 'Correct guess' })).toBeVisible();
  await page.goto('/today');
  await expect(page.getByRole('img', { name: '1 of 5 games complete' })).toBeVisible();
  await expect.poll(() => serverOutcome(page, today, 'fact_or_fiction'), { timeout: 20_000 }).toMatchObject({ outcome: 'won' });

  // Offline, so the server (which still lives in real time) cannot pull the day back.
  await context.setOffline(true);
  const nowMs = await page.evaluate(() => Date.now());
  const nextMidnightUtc = Date.parse(`${dateAddDays(today, 1)}T00:00:00+05:30`);
  await page.clock.fastForward(nextMidnightUtc - nowMs + 2_000);
  const tomorrow = dateAddDays(today, 1);
  await expect(page.locator('.today-date')).toHaveText(longDate(tomorrow));
  await expect(page.getByRole('img', { name: '0 of 5 games complete' })).toBeVisible();
  for (const g of GAMES) await expect(card(page, g).locator('.status-chip')).toHaveText('Not played');
  // Yesterday's correct answer keeps the streak alive while the new day is unfinished.
  await expect(card(page, 'fact_or_fiction')).toContainText('1-day streak');
  await context.setOffline(false);
});

test('a new service worker shows "Update ready" and Update reloads into it', async ({ page, request, browserName }) => {
  test.skip(browserName !== 'chromium', 'service-worker update is exercised in Chromium');
  await resetBackend(request, 0);
  await signInToToday(page);
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, null, { timeout: 30_000 });
  const before = await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.scriptURL);
  expect(before).toContain('/sw.js');
  await expect(page.getByText('Update ready.')).toHaveCount(0);

  const file = 'dist/sw.js';
  const original = readFileSync(file, 'utf8');
  try {
    writeFileSync(file, `${original}\n// e2e: simulated new release ${Date.now()}\n`);
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.update());
    await expect(page.getByText('Update ready.')).toBeVisible({ timeout: 30_000 });
    await shot(page, 'update-ready');
    const reloaded = page.waitForEvent('framenavigated', { timeout: 30_000 });
    await page.getByRole('button', { name: 'Update', exact: true }).click();
    await reloaded;
    await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
    await expect(page.getByText('Update ready.')).toHaveCount(0);
    const waiting = await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting);
    expect(waiting).toBe(false);
  } finally {
    writeFileSync(file, original);
  }
});
