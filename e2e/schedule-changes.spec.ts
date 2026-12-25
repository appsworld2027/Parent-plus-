// Browser tests for docs/product/schedule-changes (SC-01, 02, 04, 07). Rules: tests/schedule-changes.test.ts. SC-08 NOT RUN.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';
import { istSafeNow, soonToday } from './support/time';

const BATCH = '00000000-0000-0000-0000-000000000031';
const posts = (page: Page) => page.evaluate(() => (window as unknown as { __announceFixture?: { posts: string[] } }).__announceFixture?.posts ?? []);
async function open(page: Page, failPosts = 0) {
  // One class starting 2 hours from now so it is upcoming (families are only told about classes that have not started).
  const now = istSafeNow(); await page.clock.install({ time: now }); // one IST day for the whole test (#497 pattern)
  const starts = soonToday(undefined, now);
  await page.addInitScript(([c, fails]) => { if (!sessionStorage.getItem('__fictional_classes')) sessionStorage.setItem('__fictional_classes', JSON.stringify({ classes: c, attendance: {} })); (window as unknown as { __announceFixture: unknown }).__announceFixture = { posts: [], fails }; },
    [[{ id: '00000000-0000-0000-0000-000000000901', batch_id: BATCH, starts_at: starts.toISOString(), ends_at: new Date(starts.getTime() + 3_600_000).toISOString(), room: 'Room 1', status: 'scheduled', attendance_revision: 0 }], failPosts] as const);
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await page.getByRole('button', { name: 'Holidays', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Mark this day as a holiday', exact: true })).toBeEnabled();
}
const holiday = (page: Page) => page.getByRole('button', { name: 'Mark this day as a holiday', exact: true });
test('SC-04/SC-01/SC-02 holiday cancels the day, then one class can be restored', async ({ page }) => {
  await open(page);
  await expect(page.getByText('Scheduled', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Restore class/ })).toHaveCount(0);
  await page.getByLabel(/Note to families/).fill('Diwali');
  await holiday(page).click(); await page.getByRole('button', { name: 'Cancel classes', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('Holiday set: 1 class cancelled. Families of 1 batch notified.');
  expect(await posts(page)).toEqual([expect.stringMatching(/^Holiday: no class on .*\. Diwali$/)]);
  await expect(page.getByText('Cancelled', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /^Restore class Fictional Clay Class/ }).click();
  // QA-DEF-2602 (S-34): restore sends nothing by itself; families who were told about the cancel get "on again" only when the coach chooses.
  await expect(page.getByTestId('action-feedback')).toContainText('Restored. No duplicate class was created.');
  expect(await posts(page)).toHaveLength(1);
  await page.getByRole('button', { name: 'Tell families the class is on again', exact: true }).click();
  await expect.poll(async () => (await posts(page))[1]).toMatch(/is on again\.$/);
  await expect(page.getByText('Scheduled', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Restore class/ })).toHaveCount(0);
});
test('SC-07 declining the holiday dialog changes nothing and tells no one', async ({ page }) => {
  await open(page);
  await holiday(page).click(); await page.getByRole('button', { name: 'Keep classes', exact: true }).click();
  await expect(page.getByText('Scheduled', { exact: true })).toBeVisible();
  expect(await posts(page)).toEqual([]);
});
test('SN-06 failed notice is reported, retry sends only the failed notice', async ({ page }) => {
  await open(page, 2); // a message that gets no answer is tried once more by itself
  await holiday(page).click(); await page.getByRole('button', { name: 'Cancel classes', exact: true }).click();
  await expect(page.getByText('Families have not been told yet', { exact: true })).toBeVisible();
  await expect(page.getByTestId('action-feedback')).toContainText('1 family notice could not be sent.');
  expect(await posts(page)).toEqual([]);
  await expect(page.getByText('Mark this day as a holiday?', { exact: true })).toHaveCount(0); // the question has gone and given the focus back to its button, which moves the page: a tap across that moment is lost
  await page.getByRole('button', { name: 'Send notice to families', exact: true }).click();
  await expect(page.getByText('Families have not been told yet', { exact: true })).toHaveCount(0);
  expect(await posts(page)).toHaveLength(1);
});
test('a class moved, moved back and moved to the same time again: families are told each time, under a key of its own (QA-DEF-13783)', async ({ page }) => {
  await open(page); const edit = page.getByRole('button', { name: /^Edit class Fictional Clay Class at/ }), first = (await edit.getAttribute('aria-label') ?? await edit.innerText()).slice(-5), later = `${first.slice(0, 3)}${first.slice(3) === '30' ? '40' : '30'}`;
  for (const [i, time] of [later, first, later].entries()) {
    await edit.click(); await page.getByLabel('Start time (HH:MM, 24 hour)').fill(time); await page.clock.runFor(2000); await page.getByRole('button', { name: 'Save class', exact: true }).click();
    await expect(page.getByTestId('action-feedback')).toContainText('Families of 1 batch notified.'); await expect.poll(async () => (await posts(page)).length).toBe(i + 1); await expect(page.getByRole('button', { name: `Edit class Fictional Clay Class at ${time}`, exact: true })).toBeEnabled();
  }
  const [a, , c] = await posts(page), keys = await page.evaluate(() => (window as unknown as { __announceFixture: { keys?: string[] } }).__announceFixture.keys ?? []); expect(a).toBe(c); expect(new Set(keys).size).toBe(3);
});
test('nobody is connected: a changed class says so instead of "notified" (QA-DEF-13788)', async ({ page }) => {
  await open(page); await page.evaluate(() => { (window as unknown as { __connected: number }).__connected = 0; }); await holiday(page).click(); await page.getByRole('button', { name: 'Cancel classes', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('nobody has been told'); await expect(page.getByTestId('action-feedback')).not.toContainText('notified');
});
test('P306, 13789: cancelled and told, put on again through Edit class: families are told once, and the class no longer offers it, also after a reload', async ({ page }) => {
  await open(page); await page.getByRole('button', { name: 'Mark this day as a holiday', exact: true }).click(); await page.getByRole('button', { name: 'Cancel classes', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('Families of 1 batch notified.');
  await page.getByRole('button', { name: /^Edit class Fictional Clay Class at/ }).click();
  await page.getByRole('radio', { name: 'Class status scheduled', exact: true }).click(); await page.getByRole('button', { name: 'Save class', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('Families of 1 batch notified.'); await expect(page.getByText('Scheduled', { exact: true })).toBeVisible();
  await expect.poll(async () => (await posts(page)).length).toBe(2); expect((await posts(page))[1]).toMatch(/is on again\.$/);
  const offer = page.getByRole('button', { name: 'Tell families the class is on again', exact: true }); await expect(offer).toHaveCount(0);
  await page.reload(); await page.getByRole('tab', { name: 'Schedule', exact: true }).click(); await expect(page.getByText('Scheduled', { exact: true })).toBeVisible(); await expect(offer).toHaveCount(0);
});
