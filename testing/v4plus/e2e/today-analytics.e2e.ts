// V4+ journey 197-1611-ANALYTICS (module 16.11): opening Today writes only closed-key product_events rows (stubbed network);
// a missing table leaves Today rendering with no error or banner. Fictional data. Flag OFF writes nothing: NOT RUN here, because
// the flag is inlined at build time (this config serves one flag-on build); that case is proven by the component test
// tests/component/v4plus-today-analytics-wiring.test.tsx and is listed as NOT RUN in the PR.
import { expect, test } from '@playwright/test';
import { ANANYA, seedCoach, signIn } from './fixtures/coaches';
import { EMPTY_PAGE, stubCalls, stubCoachPage } from './fixtures/pageStub';
import { PRODUCT_EVENTS } from '../../../src/analytics/events';

test.describe.configure({ timeout: 90_000 });
const CLOSED_KEYS = ['card', 'event', 'pack', 'user_id'];
const eventRows = async (page: import('@playwright/test').Page) => (await stubCalls(page)).flatMap(c => typeof c !== 'string' && c.k === 'product_events' ? c.body as Record<string, unknown>[] : []);

test('197-1611-ANALYTICS Today open writes only the closed-key product_events row', async ({ page }, info) => {
  await seedCoach(page, ANANYA); await stubCoachPage(page, EMPTY_PAGE, { productEvents: 'ok' });
  await signIn(page);
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect.poll(async () => (await eventRows(page)).length, { timeout: 25_000 }).toBeGreaterThan(0); // tracker flush
  const rows = await eventRows(page);
  expect(rows.some(r => r.event === 'today_opened')).toBe(true);
  for (const r of rows) {
    expect(Object.keys(r).every(k => CLOSED_KEYS.includes(k)), `only closed keys: ${Object.keys(r)}`).toBe(true);
    expect(PRODUCT_EVENTS as readonly string[]).toContain(r.event);
    expect(String(r.user_id)).toMatch(/^[0-9a-f-]{36}$/i);
  }
  const text = JSON.stringify(rows);
  for (const leak of ['Ananya', 'Fictional', 'Drawing (']) expect(text).not.toContain(leak); // no names or page text
  await info.attach('197-1611-ANALYTICS--today', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});

test('197-1611-ANALYTICS failure case: a missing product_events table leaves Today rendering, no banner', async ({ page }, info) => {
  await seedCoach(page, ANANYA); await stubCoachPage(page, EMPTY_PAGE, { productEvents: 'missing' });
  const errors: string[] = []; page.on('pageerror', e => errors.push(String(e)));
  await signIn(page);
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect.poll(async () => (await stubCalls(page)).some(c => typeof c !== 'string' && c.k === 'product_events (missing table)' || c === 'product_events (missing table)'), { timeout: 25_000 }).toBe(true);
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toBeVisible();
  await expect(page.getByTestId('batch-ribbon')).toBeVisible(); // FB18 B: the ribbon replaces the next-class card
  // No analytics banner. The one alert on this fixture is the existing, unrelated V4 messages panel (the fixture has no messages service);
  // it is identical with the table present, so the missing table adds nothing.
  expect(await page.getByRole('alert').allInnerTexts()).toEqual(['Messages could not be loaded. Nothing was changed.']);
  await expect(page.getByText(/product_events|analytics|relation .* does not exist/i)).toHaveCount(0);
  expect(errors).toEqual([]);
  await info.attach('197-1611-ANALYTICS--missing-table', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});
