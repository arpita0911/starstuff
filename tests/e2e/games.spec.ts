// The five games against the real backend: correct and incorrect paths, persistence across reload,
// server-side attempt storage, Mystery aliases/typos, NTS zoom + attribution, Starspell 4/9 letters.
import { expect, test, type Page } from '@playwright/test';
import {
  chooseBinary, chooseOption, dateAddDays, optionText, record, resetBackend, schedule, scheduled, serverAttempts, shot, signInToToday,
  typeWord, wrongWord, type GameKey, type ScheduleRow,
} from './helpers';

let today = '';
test.beforeEach(async ({ page, request }) => {
  ({ today } = await resetBackend(request, 20));
  await signInToToday(page);
});

async function open(page: Page, date: string, game: GameKey): Promise<void> {
  await page.goto(`/play/${date}/${game}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

async function expectStored(page: Page, date: string, game: GameKey, won: boolean): Promise<void> {
  await expect
    .poll(async () => (await serverAttempts(page.request)).find((a) => a.date === date && a.gameId === game)?.result?.outcome, { timeout: 20_000 })
    .toBe(won ? 'won' : 'lost');
}

async function expectResultSurvivesReload(page: Page, heading: string): Promise<void> {
  await page.reload();
  await expect(page.getByRole('heading', { name: heading })).toBeVisible();
}

test('Cosmic Mystery: rejected guess, clue reveal, typo-tolerant alias solves it', async ({ page, request }) => {
  const rows = (await schedule(request)).filter((r) => r.gameId === 'cosmic_mystery' && r.date <= today);
  // Choose a day whose first typo-tolerant alias is fuzzy-eligible (single word, ≥ 6 letters).
  const pick = rows.find((r) => {
    const a = record<{ typoTolerantAliases: string[] }>(r.questionId).typoTolerantAliases[0] ?? '';
    return /^[A-Za-z]{6,}$/.test(a);
  });
  test.skip(!pick, 'no fuzzy-eligible alias in the current window');
  const q = record<{ typoTolerantAliases: string[]; rejectedAnswers: string[]; canonicalAnswer: string }>(pick!.questionId);
  const alias = q.typoTolerantAliases[0]!;
  const typo = alias.slice(0, 2) + alias[3] + alias[2] + alias.slice(4); // one adjacent transposition
  const wrong = q.rejectedAnswers[0] ?? 'Nebula';

  await open(page, pick!.date, 'cosmic_mystery');
  await expect(page.getByRole('list', { name: 'Clues' }).getByRole('listitem')).toHaveCount(1);
  await shot(page, 'game-cosmic-mystery');

  await page.getByLabel(/Your guess/).fill(wrong);
  await page.getByRole('button', { name: 'Guess', exact: true }).click();
  await expect(page.getByRole('list', { name: 'Previous guesses' })).toContainText(wrong);
  await expect(page.locator('#mystery-left')).toHaveText('2 guesses left');
  // A wrong guess also reveals the next clue; the third can be revealed without spending a guess.
  await expect(page.getByRole('list', { name: 'Clues' }).getByRole('listitem')).toHaveCount(2);
  await page.getByRole('button', { name: 'Reveal next clue' }).click();
  await expect(page.getByRole('list', { name: 'Clues' }).getByRole('listitem')).toHaveCount(3);
  await expect(page.locator('#mystery-left')).toHaveText('2 guesses left');

  await page.getByLabel(/Your guess/).fill(typo.toLowerCase());
  await page.getByRole('button', { name: 'Guess', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Correct guess' })).toBeVisible();
  await expect(page.getByText(q.canonicalAnswer).first()).toBeVisible();
  await shot(page, 'result-cosmic-mystery-correct');
  await expectStored(page, pick!.date, 'cosmic_mystery', true);
  await expectResultSurvivesReload(page, 'Correct guess');
});

test('Cosmic Mystery: three wrong guesses end the game and show the answer', async ({ page, request }) => {
  const row = await scheduled(request, today, 'cosmic_mystery');
  const q = record<{ canonicalAnswer: string }>(row.questionId);
  await open(page, today, 'cosmic_mystery');
  for (const w of ['Andromeda Comet', 'Hot Teapot', 'Glass Moon']) {
    await page.getByLabel(/Your guess/).fill(w);
    await page.getByRole('button', { name: 'Guess', exact: true }).click();
  }
  await expect(page.getByRole('heading', { name: 'Wrong guess' })).toBeVisible();
  await expect(page.getByText(q.canonicalAnswer).first()).toBeVisible();
  await shot(page, 'result-cosmic-mystery-incorrect');
  await expectStored(page, today, 'cosmic_mystery', false);
});

test('Name That Space: photo, attribution, zoom, correct and incorrect answers', async ({ page, request }) => {
  const rows = (await schedule(request)).filter((r) => r.gameId === 'name_that_space' && r.date <= today);
  const [a, b] = [rows.at(-1)!, rows.at(-2)!];

  for (const [row, correct] of [[a, true], [b, false]] as [ScheduleRow, boolean][]) {
    const q = record<{ correctOptionId: string; image: { credit: string } }>(row.questionId);
    const texts = optionText(row.questionId);
    await open(page, row.date, 'name_that_space');
    const photo = page.locator('.photo-frame img');
    await expect(photo).toBeVisible();
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(page.locator('figcaption.credit')).toContainText(q.image.credit);
    if (correct) {
      await shot(page, 'game-name-that-space');
      await page.getByRole('button', { name: 'Enlarge photo' }).click();
      const dialog = page.getByRole('dialog', { name: 'Photo' });
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('img')).toBeVisible();
      await shot(page, 'game-name-that-space-zoom');
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    }
    const answerId = correct ? q.correctOptionId : Object.keys(texts).find((k) => k !== q.correctOptionId)!;
    await chooseOption(page, texts[answerId]!);
    await expect(page.getByRole('heading', { name: correct ? 'Correct guess' : 'Wrong guess' })).toBeVisible();
    if (!correct) await shot(page, 'result-name-that-space-incorrect');
    await expectStored(page, row.date, 'name_that_space', correct);
  }
});

test('Fact or Fiction: correct, then incorrect on another day; results persist', async ({ page, request }) => {
  const rows = (await schedule(request)).filter((r) => r.gameId === 'fact_or_fiction' && r.date <= today);
  for (const [row, correct] of [[rows.at(-1)!, true], [rows.at(-2)!, false]] as [ScheduleRow, boolean][]) {
    const q = record<{ isTrue: boolean }>(row.questionId);
    const answer = q.isTrue === correct ? 'Fact' : 'Fiction';
    await open(page, row.date, 'fact_or_fiction');
    if (correct) await shot(page, 'game-fact-or-fiction');
    await chooseBinary(page, answer);
    const heading = correct ? 'Correct guess' : 'Wrong guess';
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    await shot(page, `result-fact-or-fiction-${correct ? 'correct' : 'incorrect'}`);
    await expectStored(page, row.date, 'fact_or_fiction', correct);
    await expectResultSurvivesReload(page, heading);
  }
});

test('Event Horizon: correct and incorrect answers with server-stored option order', async ({ page, request }) => {
  const rows = (await schedule(request)).filter((r) => r.gameId === 'space_trivia' && r.date <= today);
  for (const [row, correct] of [[rows.at(-1)!, true], [rows.at(-2)!, false]] as [ScheduleRow, boolean][]) {
    const q = record<{ correctOptionId: string }>(row.questionId);
    const texts = optionText(row.questionId);
    await open(page, row.date, 'space_trivia');
    // Options are shown in the schedule's server-assigned order.
    await expect(page.locator('fieldset .option-text')).toHaveCount(4);
    const shown = await page.locator('fieldset .option-text').allInnerTexts();
    expect(shown.map((s) => s.trim())).toEqual(row.optionOrder!.map((id) => texts[id]));
    if (correct) await shot(page, 'game-event-horizon');
    const answerId = correct ? q.correctOptionId : row.optionOrder!.find((k) => k !== q.correctOptionId)!;
    await chooseOption(page, texts[answerId]!);
    const heading = correct ? 'Correct guess' : 'Wrong guess';
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    await shot(page, `result-event-horizon-${correct ? 'correct' : 'incorrect'}`);
    await expectStored(page, row.date, 'space_trivia', correct);
  }
});

async function starspellDay(rows: ScheduleRow[], length: number): Promise<ScheduleRow | undefined> {
  return rows.find((r) => record<{ word: string }>(r.questionId).word.length === length);
}

test('Starspell: invalid word rejected, physical keyboard, solves a 4-letter word', async ({ page, request }) => {
  const rows = (await schedule(request)).filter((r) => r.gameId === 'starspell' && r.date <= today);
  const row = (await starspellDay(rows, 4)) ?? rows.at(-1)!;
  const word = record<{ word: string }>(row.questionId).word;
  await open(page, row.date, 'starspell');
  await shot(page, 'game-starspell');

  await typeWord(page, 'q'.repeat(word.length));
  await expect(page.locator('.starspell-feedback', { hasText: 'Not in the word list.' })).toBeVisible();
  for (let i = 0; i < word.length; i++) await page.keyboard.press('Backspace');

  await typeWord(page, wrongWord(word));
  await expect(page.getByRole('group', { name: new RegExp(`^Guess 1: ${wrongWord(word).toUpperCase()}`) })).toBeVisible();

  await typeWord(page, word);
  await expect(page.getByRole('heading', { name: 'Correct guess' })).toBeVisible();
  await shot(page, 'result-starspell-correct');
  await expectStored(page, row.date, 'starspell', true);
  await expectResultSurvivesReload(page, 'Correct guess');
});

test('Starspell: nine-letter word on the on-screen keyboard at 320px, six misses lose', async ({ page, request }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const rows = (await schedule(request)).filter((r) => r.gameId === 'starspell' && r.date <= today);
  const row = await starspellDay(rows, 9);
  test.skip(!row, 'no nine-letter Starspell day in the window');
  const word = record<{ word: string }>(row!.questionId).word;
  await open(page, row!.date, 'starspell');
  const keyboard = page.getByRole('group', { name: 'Keyboard' });
  const board = page.getByRole('group', { name: /Guess 1/ });
  // The 9-column board and the keyboard fit inside 320px without horizontal scrolling.
  for (const el of [board, keyboard]) {
    const box = (await el.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
  }
  await shot(page, 'game-starspell-9-letters-320');
  for (let i = 0; i < 6; i++) {
    const guess = wrongWord(word, i);
    for (const ch of guess) await keyboard.getByRole('button', { name: new RegExp(`^${ch.toUpperCase()}(,|$)`) }).click();
    await keyboard.getByRole('button', { name: 'Enter' }).click();
    await expect(page.getByRole('group', { name: new RegExp(`^Guess ${i + 1}: `) })).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Wrong guess' })).toBeVisible();
  await expect(page.getByText(word.toUpperCase()).first()).toBeVisible();
  await shot(page, 'result-starspell-incorrect');
  await expectStored(page, row!.date, 'starspell', false);
});

test('future dates are blocked and archive days say they were played later', async ({ page }) => {
  await page.goto(`/play/${dateAddDays(today, 1)}/fact_or_fiction`);
  await expect(page.getByRole('heading', { name: 'This day hasn’t started yet' })).toBeVisible();
  await page.goto(`/play/${dateAddDays(today, -3)}/fact_or_fiction`);
  await expect(page.locator('.archive-note')).toBeVisible();
});

test('a photo that cannot be fetched shows a retryable error instead of a broken image', async ({ browser }) => {
  // Fresh context with photos blocked from the start, so the background offline download can't store it first.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await context.route('**/astro/**', (route) => route.fulfill({ status: 404, contentType: 'text/html', body: '<!doctype html>' }));
  await signInToToday(page);
  await open(page, today, 'name_that_space');
  await expect(page.locator('.photo-state[role="alert"]')).toContainText('The photo couldn’t be loaded.');
  await expect(page.getByRole('button', { name: 'Submit answer' })).toBeDisabled();
  await shot(page, 'error-photo-unavailable');
  await context.unroute('**/astro/**');
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect.poll(() => page.locator('.photo-frame img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  await context.close();
});
