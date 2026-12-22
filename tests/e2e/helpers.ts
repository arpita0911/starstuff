// Shared E2E helpers. The dev-only routes (/__dev/*) exist only in `local-stack.ts --e2e`;
// they are never part of the app build or the hosted backend.
import { readFileSync } from 'node:fs';
import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const API = `http://127.0.0.1:${process.env.STARSTUFF_E2E_API_PORT ?? 54321}`;
export const OWNER = { email: 'owner@starstuff.test', password: process.env.STARSTUFF_DEV_OWNER_PASSWORD ?? 'local-dev-only-password' };
export const STRANGER = { email: 'stranger@starstuff.test', password: OWNER.password };

export type GameKey = 'cosmic_mystery' | 'name_that_space' | 'fact_or_fiction' | 'space_trivia' | 'starspell';
export const GAMES: GameKey[] = ['cosmic_mystery', 'name_that_space', 'fact_or_fiction', 'space_trivia', 'starspell'];

/** Content is read from the frozen pack on disk so tests never hardcode answers or IDs. */
const PACK_FILES: Record<GameKey, string> = {
  cosmic_mystery: 'cosmic-mystery',
  name_that_space: 'name-that-space',
  fact_or_fiction: 'fact-or-fiction',
  space_trivia: 'space-trivia',
  starspell: 'starspell',
};
type AnyRecord = Record<string, unknown> & { id: string };
const records = new Map<string, AnyRecord>();
for (const g of GAMES) {
  const list = JSON.parse(readFileSync(`content/packs/initial-v1/${PACK_FILES[g]}.json`, 'utf8')) as AnyRecord[];
  for (const r of list) records.set(r.id, r);
}
export function record<T = AnyRecord>(id: string): T {
  const r = records.get(id);
  if (!r) throw new Error(`unknown record ${id}`);
  return r as unknown as T;
}

export async function dev<T = unknown>(request: APIRequestContext, path: string, body: unknown = {}): Promise<T> {
  const res = await request.post(`${API}/__dev/${path}`, { data: body });
  expect(res.ok(), `dev route ${path}`).toBeTruthy();
  return (await res.json()) as T;
}

export async function resetBackend(request: APIRequestContext, launchOffsetDays = 0): Promise<{ today: string; launchDate: string }> {
  await dev(request, 'reset', { launchOffsetDays });
  return dev(request, 'info');
}

export type ScheduleRow = { date: string; gameId: GameKey; questionId: string; optionOrder: string[] | null };
export async function schedule(request: APIRequestContext): Promise<ScheduleRow[]> {
  return (await dev<{ schedule: ScheduleRow[] }>(request, 'schedule')).schedule;
}
export async function scheduled(request: APIRequestContext, date: string, gameId: GameKey): Promise<ScheduleRow> {
  const row = (await schedule(request)).find((r) => r.date === date && r.gameId === gameId);
  if (!row) throw new Error(`nothing scheduled for ${gameId} on ${date}`);
  return row;
}

export type ServerAttempt = { date: string; gameId: GameKey; questionId: string; revision: number; actions: unknown[]; result: { outcome: 'won' | 'lost' | 'revealed'; streakEligible: boolean } | null };
export async function serverAttempts(request: APIRequestContext): Promise<ServerAttempt[]> {
  return (await dev<{ attempts: ServerAttempt[] }>(request, 'attempts')).attempts;
}

export async function signIn(page: Page, who = OWNER): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email').fill(who.email);
  await page.getByLabel('Password', { exact: true }).fill(who.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

export async function signInToToday(page: Page): Promise<void> {
  await signIn(page);
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
}

export function dateAddDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Visible text of each option of a choice game, keyed by option id. */
export function optionText(questionId: string): Record<string, string> {
  const r = record<{ options: { id: string; text: string }[] }>(questionId);
  return Object.fromEntries(r.options.map((o) => [o.id, o.text]));
}

export async function chooseOption(page: Page, text: string): Promise<void> {
  // The native radio is visually hidden inside its label; click the label like a person would.
  await page.locator('fieldset label.option').filter({ hasText: text }).click();
  await page.getByRole('button', { name: 'Submit answer' }).click();
}

/** Valid dictionary words (all in guesses-v1) used as wrong Starspell guesses, by length. */
export const WRONG_WORDS: Record<number, string[]> = {
  4: ['moon', 'star', 'mars', 'nova'],
  5: ['comet', 'orbit', 'venus', 'stars'],
  6: ['planet', 'rocket', 'galaxy', 'nebula'],
  7: ['gravity', 'eclipse', 'equinox', 'sunsets'],
  8: ['asteroid', 'solstice', 'parallax'],
  9: ['telescope', 'spaceship', 'astronaut', 'starlight', 'meteorite', 'starburst', 'moonlight', 'satellite'],
};
export function wrongWord(target: string, i = 0): string {
  const words = (WRONG_WORDS[target.length] ?? []).filter((w) => w !== target);
  const w = words[i % words.length];
  if (!w) throw new Error(`no wrong word for ${target}`);
  return w;
}

export async function chooseBinary(page: Page, answer: 'Fact' | 'Fiction'): Promise<void> {
  await page.locator('fieldset label.option').filter({ has: page.getByRole('radio', { name: answer, exact: true }) }).click();
  await page.getByRole('button', { name: 'Submit answer' }).click();
}

export async function typeWord(page: Page, word: string): Promise<void> {
  await page.keyboard.type(word);
  await page.keyboard.press('Enter');
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, 'horizontal overflow in px').toBeLessThanOrEqual(0);
}

export const SHOTS = 'docs/screenshots/refinement';
export async function shot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true, animations: 'disabled' });
}
