// Holiday path (S-34 v4 notice state, P28 item 7): a holiday sends its notice at once, so a cancelled holiday class is marked "told"
// (in one step with the message, tell_class_families) only when that send succeeds; if the send fails nothing is marked, so the database keeps it "not told". Fictional data.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';
import { istSafeNow, soonToday } from './support/time';

const BATCH = '00000000-0000-0000-0000-000000000031';
const CLASS = '00000000-0000-0000-0000-000000000911';
const calls = (page: Page, end: string) => page.evaluate((e) => (window as unknown as { __coachFixture: { calls: string[] } }).__coachFixture.calls.filter(c => c.endsWith(e)).length, end);
const told = (page: Page) => page.evaluate(id => (window as unknown as { __coachFixture: { classes: { id: string; notice_state?: string }[] } }).__coachFixture.classes.find(c => c.id === id)?.notice_state, CLASS);
async function markHoliday(page: Page, failPosts: number) {
  const now = istSafeNow(); // the class and the holiday must fall on the same IST day as the page
  await page.clock.install({ time: now });
  const starts = soonToday(undefined, now);
  await page.addInitScript(([c, fails]) => {
    if (!sessionStorage.getItem('__fictional_classes')) sessionStorage.setItem('__fictional_classes', JSON.stringify({ classes: c, attendance: {} }));
    (window as unknown as { __announceFixture: unknown }).__announceFixture = { posts: [], fails };
  }, [[{ id: CLASS, batch_id: BATCH, starts_at: starts.toISOString(), ends_at: new Date(starts.getTime() + 3_600_000).toISOString(), room: 'Room 1', status: 'scheduled', attendance_revision: 0 }], failPosts] as const);
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await page.getByRole('button', { name: 'Holidays', exact: true }).click();
  await page.getByRole('button', { name: 'Mark this day as a holiday', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel classes', exact: true }).click();
}

test('HOL-TOLD-01 a holiday notice that was sent marks the cancelled class told, once', async ({ page }) => {
  await markHoliday(page, 0);
  await expect(page.getByTestId('action-feedback')).toContainText('Holiday set: 1 class cancelled. Families of 1 batch notified.');
  await expect.poll(() => told(page)).toBe('sent'); expect(await calls(page, '/rpc/tell_class_families')).toBe(1); // message and mark in one step
});
test('HOL-TOLD-02 a holiday notice that failed marks nothing, so the class stays "not told"', async ({ page }) => {
  await markHoliday(page, 5);
  await expect(page.getByText(/could not be sent/).first()).toBeVisible();
  expect(await told(page)).not.toBe('sent'); expect(await calls(page, '/rpc/mark_class_notice_sent')).toBe(0);
});
