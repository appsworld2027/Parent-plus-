// Browser tests for docs/product/coach-plus-week-fees-unwell/ACCEPTANCE.md (FP-01/05/06, UN-01..04, MW-01/03/06). Fictional data, fixture backend.
// The fixture holds one academy, so cross-academy My Week (MW-02) is covered by the browserless tests only.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';

// The fixture class starts 10:30 UTC today (16:00 in Asia/Kolkata). Fix the clock before it so "upcoming" does not depend on when the test runs.
async function openToday(page: Page, options: { clockBeforeClass?: boolean } = { clockBeforeClass: true }) {
  if (options.clockBeforeClass) {
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    await page.clock.setFixedTime(new Date(`${day}T00:30:00+05:30`));
  }
  await page.addInitScript(() => { (window as any).__announceFixture = { posts: [], fails: 0 }; });
  await backend(page, { academy: true, readyClass: true }); await login(page);
}
test('MW-01 Today shows My week with the class, tagged with the academy name', async ({ page }) => {
  await openToday(page);
  await expect(page.getByRole('heading', { name: 'My week', exact: true })).toBeVisible();
  await expect(page.getByTestId('week-item').filter({ hasText: 'Fictional Clay Class' }).first()).toContainText('Fictional Clay Class · Fictional Test Academy') // P70: the fixture's private lessons (S-16) now sit beside the class;
});
// P70: v4 view `unwell` (S-33, S-34). "I cannot teach today" lists today's classes; "Cancel today’s classes" is one all-or-nothing call that sends nothing;
// then the coach sends each notice herself ("Send each notice yourself."), and each class is recorded as told after its notice.
const unwell = (page: Page) => page.getByRole('button', { name: 'I cannot teach today', exact: true });
const cancelDay = (page: Page) => page.getByRole('button', { name: 'Cancel today’s classes', exact: true });
const sendClay = (page: Page) => page.getByRole('button', { name: 'Send notice to Fictional Clay Class families', exact: true });
const posts = (page: Page) => page.evaluate(() => (window as any).__announceFixture.posts as string[]);
test('UN-02/03 the list shows today’s class; cancelling sends nothing; the coach then sends the notice once and the class is recorded as told', async ({ page }) => {
  await openToday(page);
  await unwell(page).click();
  const preview = page.getByTestId('unwell-preview');
  await expect(preview).toContainText('1 class will be cancelled. No message goes out until you send it.');
  await expect(preview).toContainText('Fictional Clay Class');
  await cancelDay(page).click();
  await expect(page.getByRole('heading', { name: 'Today is cancelled', exact: true })).toBeVisible();
  await expect(page.getByText('Send each notice yourself.')).toBeVisible();
  await expect(page.getByTestId('unwell-message')).toContainText('1 class cancelled. No family has been told yet.');
  expect(await posts(page)).toHaveLength(0);
  expect(await page.evaluate(() => (window as any).__coachFixture.classes[0])).toMatchObject({ status: 'cancelled', notice_state: 'not_sent' });
  await expect(page.getByText(/your coach is unavailable.*make-up date.*Reply to this message/)).toBeVisible();
  await sendClay(page).click();
  await expect(page.getByText('Sent in Parent Plus.')).toBeVisible();
  await expect(sendClay(page)).toHaveCount(0);
  expect(await posts(page)).toHaveLength(1);
  expect(await page.evaluate(() => (window as any).__coachFixture.classes[0].notice_state)).toBe('sent');
  await expect(page.getByTestId('week-item').filter({ hasText: 'Fictional Clay Class' }).first()).toContainText('cancelled');   // My week reloaded
});
test('UN-03 a send without an answer is shown, marks nothing, and a retry sends once', async ({ page }) => {
  await openToday(page);
  await page.evaluate(() => { (window as any).__announceFixture.fails = 2; });
  await unwell(page).click(); await cancelDay(page).click(); await sendClay(page).click();
  await expect(page.getByText('We cannot see yet whether these families have been told. Try again: it is not sent twice.')).toBeVisible();
  expect(await page.evaluate(() => (window as any).__coachFixture.classes[0].notice_state)).toBe('not_sent');
  await sendClay(page).click();
  await expect(page.getByText('Sent in Parent Plus.')).toBeVisible();
  expect(await posts(page)).toHaveLength(1);
});
test('UN-03 a day-cancel failure cancels nothing and tells no family, and says so', async ({ page }) => {
  await openToday(page);
  await page.evaluate(() => { (window as any).__coachFixture.failClass = true; });
  await unwell(page).click(); await cancelDay(page).click();
  await expect(page.getByTestId('unwell-message')).toContainText('No class was cancelled and no family was told');
  expect(await posts(page)).toHaveLength(0);
  expect(await page.evaluate(() => (window as any).__coachFixture.classes[0].status)).toBe('scheduled');
});
test('UN-10 two classes today: one cancel call cancels both, one notice for the batch, both classes recorded as told', async ({ page }) => {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  await page.clock.setFixedTime(new Date(`${day}T00:30:00+05:30`));
  await page.addInitScript(() => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()), batch = '00000000-0000-0000-0000-000000000031';
    const mk = (id: string, at: string, end: string) => ({ id, batch_id: batch, starts_at: `${today}T${at}:00.000Z`, ends_at: `${today}T${end}:00.000Z`, room: 'Room 1', status: 'scheduled', attendance_revision: 0 });
    sessionStorage.setItem('__fictional_classes', JSON.stringify({ classes: [mk('00000000-0000-0000-0000-000000000051', '10:30', '11:30'), mk('00000000-0000-0000-0000-000000000052', '12:30', '13:30')], attendance: {} }));
  });
  await page.addInitScript(() => { (window as any).__announceFixture = { posts: [], fails: 0 }; });
  await backend(page, { academy: true, readyClass: true });
  await login(page);
  await unwell(page).click();
  await expect(page.getByTestId('unwell-preview')).toContainText('2 classes will be cancelled');
  await cancelDay(page).click();
  await expect(page.getByTestId('unwell-message')).toContainText('2 classes cancelled. No family has been told yet.');
  const calls = await page.evaluate(() => (window as any).__coachFixture.calls as string[]);
  expect(calls.filter(c => c.endsWith('/rpc/cancel_classes_for_day'))).toHaveLength(1);
  expect(calls.filter(c => c.endsWith('/rpc/cancel_class'))).toHaveLength(0);
  await sendClay(page).click(); await expect(page.getByText('Sent in Parent Plus.')).toBeVisible();
  expect(await posts(page)).toHaveLength(1);
  expect(await page.evaluate(() => (window as any).__coachFixture.classes.map((c: any) => `${c.status}:${c.notice_state}`))).toEqual(['cancelled:sent', 'cancelled:sent']);
});
test('UN-01 a class that has already started today is not offered', async ({ page }) => {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  await page.clock.setFixedTime(new Date(`${day}T20:00:00+05:30`));
  await openToday(page, { clockBeforeClass: false });
  await unwell(page).click();
  await expect(page.getByTestId('unwell-message')).toHaveText('No classes left to cancel today.');
  await expect(cancelDay(page)).toHaveCount(0);
});
test('FP-01/05/06 the fee plan helper proposes an amount, refuses bad input, and saves nothing', async ({ page }) => {
  await openToday(page); await page.getByRole('tab', { name: 'Fees', exact: true }).click();
  await page.getByRole('button', { name: 'Fee plan', exact: true }).click();
  await expect(page.getByTestId('fee-plan-error')).toHaveText('Enter an amount to see the proposal.');
  await page.getByLabel('Rupees per month').fill('-5'); await expect(page.getByTestId('fee-plan-error')).toContainText('Enter an amount above 0');
  await page.getByLabel('Rupees per month').fill('1500'); await page.getByLabel(/Sibling discount/).fill('10');
  await expect(page.getByTestId('fee-plan-result')).toContainText('First child: ₹1,500'); await expect(page.getByTestId('fee-plan-result')).toContainText('Second child onward: ₹1,350');
  await page.getByRole('button', { name: 'Per class' }).click(); await page.getByLabel('Rupees per class').fill('200');
  await expect(page.getByTestId('fee-plan-result')).toContainText('First child: ₹1,600');   // 200 x 8 classes (default)
  const writes = await page.evaluate(() => (window as any).__coachFixture.calls.filter((c: string) => /rpc\/(create_fee_invoice|collect_student_fee|save_batch)/.test(c)));
  expect(writes).toEqual([]);
});
