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
  await expect(page.getByTestId('week-item').first()).toContainText('Fictional Clay Class · Fictional Test Academy');
});
// S-33 (v4, 5 Dec 2026): cancelling sends nothing; each family notice waits for the coach ("Send each notice yourself").
const sendHeld = (page: Page) => page.getByRole('button', { name: 'Send notice to families of Fictional Clay Class', exact: true });
test('UN-02/03 unwell: review shows the exact family notice, confirm cancels and sends nothing, then one tap tells families once', async ({ page }) => {
  await openToday(page);
  await page.getByRole('button', { name: 'I am unwell', exact: true }).click();
  await page.getByRole('button', { name: 'Review classes and notices' }).click();
  const preview = page.getByTestId('unwell-preview');
  await expect(preview).toContainText('1 class will be cancelled');
  await expect(preview).toContainText('your coach is unavailable'); await expect(preview).toContainText('make-up date'); await expect(preview).toContainText('Reply to this message');
  expect(await page.evaluate(() => (window as any).__announceFixture.posts.length)).toBe(0);   // review sends nothing
  await page.getByRole('button', { name: 'Cancel classes and notify families' }).click();
  await expect(page.getByTestId('unwell-message')).toContainText('1 class cancelled. No message went out: send each notice yourself below.');
  expect(await page.evaluate(() => (window as any).__announceFixture.posts)).toHaveLength(0);
  expect(await page.evaluate(() => (window as any).__coachFixture.classes[0].status)).toBe('cancelled');
  await sendHeld(page).click();
  await expect(page.getByTestId('unwell-send-note')).toContainText('In-app notice queued once');
  expect(await page.evaluate(() => (window as any).__announceFixture.posts)).toHaveLength(1);
  await expect(sendHeld(page)).toHaveCount(0);
});
test('UN-03 a failed family notice keeps its Send button and is never reported as sent; a second tap sends it once', async ({ page }) => {
  await openToday(page);
  await page.evaluate(() => { (window as any).__announceFixture.fails = 1; });
  await page.getByRole('button', { name: 'I am unwell', exact: true }).click();
  await page.getByRole('button', { name: 'Review classes and notices' }).click();
  await page.getByRole('button', { name: 'Cancel classes and notify families' }).click();
  await sendHeld(page).click();
  await expect(page.getByTestId('unwell-send-note')).toContainText('could not be sent');
  expect(await page.evaluate(() => (window as any).__announceFixture.posts)).toHaveLength(0);
  await sendHeld(page).click();
  await expect(page.getByTestId('unwell-send-note')).toContainText('In-app notice queued once');
  expect(await page.evaluate(() => (window as any).__announceFixture.posts)).toHaveLength(1);
});
test('UN-03 review: a held notice survives a second Review, and the week updates after the cancel', async ({ page }) => {
  await openToday(page);
  await page.getByRole('button', { name: 'I am unwell', exact: true }).click();
  await page.getByRole('button', { name: 'Review classes and notices' }).click();
  await page.getByRole('button', { name: 'Cancel classes and notify families' }).click();
  await expect(sendHeld(page)).toBeVisible();
  await expect(page.getByTestId('week-item').first()).toContainText('cancelled');          // My week reloaded
  await page.getByRole('button', { name: 'Review classes and notices' }).click();            // must not wipe the held notice
  await expect(sendHeld(page)).toBeVisible();
  await sendHeld(page).click();
  await expect(page.getByTestId('unwell-send-note')).toContainText('In-app notice queued once');
});
test('UN-02 review: editing the date or note after Review clears the preview so Confirm cannot act on a stale plan', async ({ page }) => {
  await openToday(page);
  await page.getByRole('button', { name: 'I am unwell', exact: true }).click();
  await page.getByRole('button', { name: 'Review classes and notices' }).click(); await expect(page.getByTestId('unwell-preview')).toBeVisible();
  await page.getByLabel('Note for families').fill('Back on Monday'); await expect(page.getByTestId('unwell-preview')).toHaveCount(0);
  await page.getByRole('button', { name: 'Review classes and notices' }).click(); await expect(page.getByTestId('unwell-preview')).toContainText('Back on Monday');
  await page.getByLabel('Unwell date').fill('2031-01-01'); await expect(page.getByRole('button', { name: 'Cancel classes and notify families' })).toHaveCount(0);
});
test('UN-03 review: a class-cancel failure cancels nothing and tells no family, and says so', async ({ page }) => {
  await openToday(page);
  await page.evaluate(() => { (window as any).__coachFixture.failClass = true; });
  await page.getByRole('button', { name: 'I am unwell', exact: true }).click();
  await page.getByRole('button', { name: 'Review classes and notices' }).click();
  await page.getByRole('button', { name: 'Cancel classes and notify families' }).click();
  await expect(page.getByTestId('unwell-message')).toContainText('No class was cancelled and no family was told');
  expect(await page.evaluate(() => (window as any).__announceFixture.posts.length)).toBe(0);
});
test('UN-10 a class-cancel failure midway: nothing is sent, the cancelled class notice is held, the other class stays scheduled, and the message says so', async ({ page }) => {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  await page.clock.setFixedTime(new Date(`${day}T00:30:00+05:30`));
  await page.addInitScript(() => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()), batch = '00000000-0000-0000-0000-000000000031';
    const mk = (id: string, at: string, end: string) => ({ id, batch_id: batch, starts_at: `${today}T${at}:00.000Z`, ends_at: `${today}T${end}:00.000Z`, room: 'Room 1', status: 'scheduled', attendance_revision: 0 });
    sessionStorage.setItem('__fictional_classes', JSON.stringify({ classes: [mk('00000000-0000-0000-0000-000000000051', '10:30', '11:30'), mk('00000000-0000-0000-0000-000000000052', '12:30', '13:30')], attendance: {} }));
  });
  await page.addInitScript(() => { (window as any).__announceFixture = { posts: [], fails: 0 }; });
  await backend(page, { academy: true, readyClass: true });
  await page.addInitScript(() => {   // installed after the fixture so it wraps it: the 2nd class cancel fails
    let saves = 0; const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (raw.includes('/rpc/cancel_class') && ++saves === 2) return new Response(JSON.stringify({ message: 'Fictional failure' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
      return original(input, init);
    };
  });
  await login(page);
  await page.getByRole('button', { name: 'I am unwell', exact: true }).click();
  await page.getByRole('button', { name: 'Review classes and notices' }).click();
  await expect(page.getByTestId('unwell-preview')).toContainText('2 classes will be cancelled');
  await page.getByRole('button', { name: 'Cancel classes and notify families' }).click();
  await expect(page.getByTestId('unwell-message')).toContainText('1 of 2 classes were cancelled');
  expect(await page.evaluate(() => (window as any).__announceFixture.posts)).toHaveLength(0);
  await expect(sendHeld(page)).toHaveCount(1);
  expect(await page.evaluate(() => (window as any).__coachFixture.classes.map((c: any) => c.status).sort())).toEqual(['cancelled', 'scheduled']);
});
test('UN-04 a date with no classes says so and offers nothing to cancel', async ({ page }) => {
  await openToday(page);
  await page.getByRole('button', { name: 'I am unwell', exact: true }).click();
  await page.getByLabel('Unwell date').fill('2031-01-01');
  await page.getByRole('button', { name: 'Review classes and notices' }).click();
  await expect(page.getByTestId('unwell-message')).toHaveText('No classes left to cancel today.');
  await expect(page.getByRole('button', { name: 'Cancel classes and notify families' })).toHaveCount(0);
});
test('UN-01 a class that has already started today is not offered', async ({ page }) => {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  await page.clock.setFixedTime(new Date(`${day}T20:00:00+05:30`));
  await openToday(page, { clockBeforeClass: false });
  await page.getByRole('button', { name: 'I am unwell', exact: true }).click();
  await page.getByRole('button', { name: 'Review classes and notices' }).click();
  await expect(page.getByTestId('unwell-message')).toHaveText('No classes left to cancel today.');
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
