// S-33 Today / browser leg (CP-D7). Prototype v4 view `unwell`: heading "I cannot teach today", "One action for every class left today.
// No reason about your health is shared.", confirm "Cancel today’s classes", then "Send each notice yourself.". Fictional data; fixture backend.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { blockedPage } from './_blocked-page';

// The fixture class starts 10:30 UTC today; fix the clock before it so it is still "left today" whenever the suite runs.
async function openToday(page: Page) {
  const dayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  await page.clock.setFixedTime(new Date(`${dayIst}T00:30:00+05:30`));
  await page.addInitScript(() => { (window as any).__announceFixture = { posts: [], fails: 0 }; });
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 15000 });
}
const posts = (page: Page) => page.evaluate(() => (window as any).__announceFixture.posts as string[]);
const status = (page: Page) => page.evaluate(() => (window as any).__coachFixture.classes[0].status as string);

blockedPage('P31', 'S-33 T1 Today offers a button named "I cannot teach today" (prototype wording; the coach never has to type or tap a health word)', 'V1', async page => {
  await openToday(page);
  await expect(page.getByRole('button', { name: 'I cannot teach today', exact: true })).toBeVisible({ timeout: 3000 });
});
test('S-33 T2 reviewing the day lists the class and a family notice with no health word, and sends nothing yet', async ({ page }) => {
  await openToday(page);
  await page.getByRole('button', { name: 'I am unwell', exact: true }).click();
  await page.getByRole('button', { name: 'Review classes and notices' }).click();
  const preview = page.getByTestId('unwell-preview');
  await expect(preview).toContainText('1 class will be cancelled');
  expect(await preview.innerText()).not.toMatch(/\b(unwell|ill|illness|sick|fever|health|doctor|hospital|medic\w*|covid|cough|injur\w*|migraine)\b/i);
  expect(await posts(page)).toHaveLength(0);
  expect(await status(page)).toBe('scheduled');
});
blockedPage('P42', 'S-33 T3 after "Cancel today’s classes" the class is Cancelled but NO notice has gone out; the coach sends each notice herself', 'V1', async page => {
  await openToday(page);
  await page.getByRole('button', { name: 'I am unwell', exact: true }).click();
  await page.getByRole('button', { name: 'Review classes and notices' }).click();
  await page.getByRole('button', { name: 'Cancel classes and notify families' }).click();
  await expect(page.getByTestId('unwell-message')).toContainText('cancelled');
  expect(await status(page)).toBe('cancelled');
  expect(await posts(page), 'a family notice was posted at the moment of cancelling; the requirement says notices wait for the coach to send them').toHaveLength(0);
});
test('S-33 T4 tapping the confirm button twice cancels the class once and tells families at most once', async ({ page }) => {
  await openToday(page);
  await page.getByRole('button', { name: 'I am unwell', exact: true }).click();
  await page.getByRole('button', { name: 'Review classes and notices' }).click();
  const confirm = page.getByRole('button', { name: 'Cancel classes and notify families' });
  await confirm.dblclick();
  await expect(page.getByTestId('unwell-message')).toContainText('cancelled');
  const cancels = await page.evaluate(() => (window as any).__coachFixture.calls.filter((c: string) => c.endsWith('/rpc/cancel_class')).length);
  expect(cancels).toBe(1);
  expect((await posts(page)).length).toBeLessThanOrEqual(1);
});
test('S-33 T5 when the cancel call fails nothing is cancelled, no family is told and the screen says so', async ({ page }) => {
  await openToday(page);
  await page.evaluate(() => { (window as any).__failRpc = ['cancel_class']; });
  await page.getByRole('button', { name: 'I am unwell', exact: true }).click();
  await page.getByRole('button', { name: 'Review classes and notices' }).click();
  await page.getByRole('button', { name: 'Cancel classes and notify families' }).click();
  await expect(page.getByTestId('unwell-message')).toContainText('No class was cancelled and no family was told');
  expect(await status(page)).toBe('scheduled');
  expect(await posts(page)).toHaveLength(0);
});
test('S-33 T6 with the day already past the class (clock after 16:00 India time) the review says no classes are left and cancels nothing', async ({ page }) => {
  const dayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  await page.clock.setFixedTime(new Date(`${dayIst}T20:00:00+05:30`));
  await page.addInitScript(() => { (window as any).__announceFixture = { posts: [], fails: 0 }; });
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await page.getByRole('button', { name: 'I am unwell', exact: true }).click();
  await page.getByRole('button', { name: 'Review classes and notices' }).click();
  await expect(page.getByTestId('unwell-message')).toContainText('No classes');
  await expect(page.getByTestId('unwell-preview')).toHaveCount(0);
  expect(await status(page)).toBe('scheduled');
});
