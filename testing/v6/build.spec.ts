// V6-SCR-07 Building your space, compared with the locked prototype, and its rules. V6-ACT-34, V6-R-13.
import { expect, test } from '@playwright/test';
import { SUBJECTS, button, compare, protoScreen, toReview } from './week-support';

for (const who of SUBJECTS) test(`${who.id}: matches V6`, async ({ page, browser }, info) => {
  await toReview(page, who); await button(page, 'Confirm my week').click();
  await expect(button(page, 'Your profile is ready →')).toBeVisible({ timeout: 15000 });
  for (let i = 0; i < 4; i++) await expect(page.getByTestId(`v6-tick-${i}`)).toHaveCSS('opacity', '1');
  expect(await compare(page, await protoScreen(browser, who, 'build'), 'v6-build', n => info.outputPath(n))).toEqual([]);
});
test('the button comes at three seconds and the classes are saved once, even on a double tap', async ({ page }) => {
  await toReview(page); const started = Date.now();
  await button(page, 'Confirm my week').dblclick();
  await expect(button(page, 'Your profile is ready →')).toHaveCount(0);
  await expect(button(page, 'Your profile is ready →')).toBeVisible({ timeout: 15000 });
  expect(Date.now() - started).toBeGreaterThanOrEqual(3000);
  const saved: string[] = await page.evaluate(() => (window as any).__v6.saves.map((c: any) => c.id));
  expect(new Set(saved).size).toBe(saved.length); expect(saved.length).toBeGreaterThan(60); // 3 classes, 3 days, about 8 weeks
});
test('a tick stays unlit when its thing does not exist, and the coach is not trapped', async ({ page }) => {
  await toReview(page, SUBJECTS[0], 'Mon 4pm Art', { failClasses: true }); await button(page, 'Confirm my week').click();
  await expect(page.getByText('Some of your week isn’t saved yet. Nothing is lost.', { exact: true })).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('v6-tick-1')).toHaveCSS('opacity', '0.25');
  // P280 R2-1: nothing is "ready" before the classes are saved; the coach can try again or leave for later.
  await expect(button(page, 'Try again')).toBeVisible(); await expect(button(page, 'Your profile is ready →')).toHaveCount(0);
  await button(page, 'I’ll add this later').click(); await expect(page.getByTestId('v6-build')).toHaveCount(0);
});
test('a week of one class is said in the singular (QA-DEF-13494)', async ({ page }) => {
  await toReview(page, SUBJECTS[0], 'Mon 4pm Art'); await button(page, 'Confirm my week').click();
  await expect(page.getByText('Created 1 class and 1 weekly session', { exact: true })).toBeVisible({ timeout: 15000 });
});
test('Back from Your page is ready, the browser’s or its own, skips Building: to Classes, where the saved week is, never to an empty first step (V6.5 CHG-24, QA-DEF-13510)', async ({ page }) => {
  await toReview(page, SUBJECTS[0], 'Mon 4pm Art'); await button(page, 'Confirm my week').click(); await button(page, 'Your profile is ready →').click({ timeout: 15000 }); await expect(page.getByTestId('v6-profprev')).toBeVisible();
  await page.goBack(); await expect(page.getByTestId('v6-classes')).toBeVisible(); await expect(page.getByTestId('v6-build')).toHaveCount(0);
});
test('QA-DEF-14007: confirmed without a connection: the title stands while it waits, and the screen goes on by itself when the connection returns', async ({ page, context }) => {
  test.setTimeout(60_000); await toReview(page); await page.evaluate(() => { const w = window as any, inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => { if (String(i?.url ?? i).includes('.supabase.co') && !navigator.onLine) throw new TypeError('Failed to fetch'); return inner(i, o); }; });
  await context.setOffline(true); await button(page, 'Confirm my week').click(); await expect(page.getByRole('heading', { level: 1, name: 'Building your coaching space' })).toBeVisible({ timeout: 1500 }); await expect(page.getByTestId('v6-loading')).toBeVisible();
  await expect(page.getByTestId('v6-error')).toBeVisible({ timeout: 20_000 }); await context.setOffline(false);
  await expect(button(page, 'Your profile is ready →')).toBeVisible({ timeout: 15_000 }); expect(await page.evaluate(() => (window as any).__v6.saves.length)).toBeGreaterThan(60);
});
