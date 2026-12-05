// P5-5 instructor and P5-6 cancel with reason + affected families. Fixture backend, fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';

// The fixture class is moved to a fixed future date so family notices (sent only for upcoming classes) are testable at any time of day.
async function openFutureSchedule(page: Page, mutate?: () => void) {
  await backend(page, { academy: true, readyClass: true });
  await login(page);
  await page.evaluate(() => { const c = window.__coachFixture.classes[0] as unknown as Record<string, string>; c.starts_at = '2099-01-01T10:30:00.000Z'; c.ends_at = '2099-01-01T11:30:00.000Z'; });
  if (mutate) await page.evaluate(mutate);
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await page.getByRole('button', { name: 'Jump to a date', exact: true }).click();
  await page.getByLabel('Class date (YYYY-MM-DD)').fill('2099-01-01'); await page.getByRole('button', { name: 'Show date', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Edit class Fictional Clay Class at/ })).toBeVisible();
}
const cancelButton = (page: Page) => page.getByRole('button', { name: /^Cancel class Fictional Clay Class at/ });
const reasonField = (page: Page) => page.getByLabel('Reason for cancelling (families will see it)');

test('CAN-E2E-01 cancelling shows how many families are affected, needs a reason, cancels, and tells families only when the coach sends the notice', async ({ page }) => {
  await openFutureSchedule(page);
  await cancelButton(page).click();
  await expect(page.getByText('1 enrolled student')).toBeVisible();
  await page.getByRole('button', { name: 'Confirm cancel class', exact: true }).click();
  await expect(page.getByRole('alert').first()).toContainText('at least 3 characters');
  expect(await page.evaluate(() => window.__coachFixture.classes[0].status)).toBe('scheduled');
  await reasonField(page).fill('Venue closed');
  await page.getByRole('button', { name: 'Confirm cancel class', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Class cancelled');
  const saved = () => page.evaluate(() => ({ status: window.__coachFixture.classes[0].status, reason: (window.__coachFixture.classes[0] as unknown as { cancel_reason: string }).cancel_reason, posts: (window as unknown as { __announceFixture?: { posts: string[] } }).__announceFixture?.posts ?? [] }));
  expect(await saved()).toMatchObject({ status: 'cancelled', reason: 'Venue closed', posts: [] }); // P70, v4 S-34: nothing is sent at cancel time
  await expect(page.getByText('Families have not been told about this change.')).toBeVisible();
  await page.getByRole('button', { name: 'Send notice to 1 family', exact: true }).click();
  await expect(page.getByText('In-app notice queued once for connected guardians').first()).toBeVisible();
  expect((await saved()).posts.join(' ')).toContain('Reason: Venue closed');
  await expect(page.getByText('Cancelled: Venue closed')).toBeVisible();
});

test('CAN-E2E-02 "Keep class" changes nothing; a failed cancel keeps the reason and the class', async ({ page }) => {
  await openFutureSchedule(page);
  await cancelButton(page).click();
  await page.getByRole('button', { name: 'Keep class', exact: true }).click();
  expect(await page.evaluate(() => window.__coachFixture.classes[0].status)).toBe('scheduled');
  await cancelButton(page).click(); await reasonField(page).fill('Hall flooded');
  await page.evaluate(() => { (window as unknown as { __failRpc: string[] }).__failRpc = ['cancel_class']; });
  await page.getByRole('button', { name: 'Confirm cancel class', exact: true }).click();
  await expect(page.getByRole('alert').first()).toContainText('was not cancelled');
  await expect(reasonField(page)).toHaveValue('Hall flooded');
  expect(await page.evaluate(() => window.__coachFixture.classes[0].status)).toBe('scheduled');
});

// S-34 (P70): a single cancel leaves the family notice "not sent" until the notice actually went out; then the class is recorded as told, once.
test('CAN-E2E-05 the notice waits for the coach; a failed send marks nothing, a retry sends once and records the class as told', async ({ page }) => {
  await openFutureSchedule(page, () => { (window as unknown as { __announceFixture: { posts: string[]; fails: number } }).__announceFixture = { posts: [], fails: 1 }; });
  await cancelButton(page).click(); await reasonField(page).fill('Venue closed');
  await page.getByRole('button', { name: 'Confirm cancel class', exact: true }).click();
  const state = () => page.evaluate(() => (window.__coachFixture.classes[0] as unknown as { status: string; notice_state?: string }));
  await expect(page.getByText('Families have not been told about this change.')).toBeVisible();
  expect(await state()).toMatchObject({ status: 'cancelled', notice_state: 'not_sent' });
  const send = page.getByRole('button', { name: 'Send notice to 1 family', exact: true });
  await send.click();
  await expect(page.getByRole('alert').first()).toContainText('could not be sent');
  expect(await state()).toMatchObject({ notice_state: 'not_sent' });
  await send.click();
  await expect(page.getByText('In-app notice queued once for connected guardians').first()).toBeVisible();
  await expect.poll(async () => (await state()).notice_state).toBe('sent');
  await expect(send).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __announceFixture: { posts: string[] } }).__announceFixture.posts)).toHaveLength(1);
  expect(await page.evaluate(() => window.__coachFixture.calls.filter(c => c.endsWith('/rpc/mark_class_notice_sent')).length)).toBe(1);
});

test('CAN-E2E-03 restoring a cancelled class removes the reason', async ({ page }) => {
  await openFutureSchedule(page);
  await cancelButton(page).click(); await reasonField(page).fill('Hall flooded');
  await page.getByRole('button', { name: 'Confirm cancel class', exact: true }).click();
  await expect(page.getByText('Cancelled: Hall flooded')).toBeVisible();
  await page.getByRole('button', { name: /^Restore class Fictional Clay Class at/ }).click();
  await expect(page.getByRole('status')).toContainText('Class restored');
  await expect(page.getByText('Cancelled: Hall flooded')).toHaveCount(0);
  expect(await page.evaluate(() => (window.__coachFixture.classes[0] as unknown as { cancel_reason: string | null }).cancel_reason)).toBeNull();
});

test('INS-E2E-01 a batch instructor shows on the class; a class override replaces it; blank returns to the batch', async ({ page }) => {
  await openFutureSchedule(page, () => { window.__coachFixture.roster.batches[0].instructor = 'Coach Meera'; });
  await expect(page.getByText('Instructor: Coach Meera')).toBeVisible();
  await page.getByRole('button', { name: /^Edit class Fictional Clay Class at/ }).click();
  await page.getByLabel("Instructor for this class (optional, leave blank to use the batch's)").fill('Guest Ravi');
  await page.getByRole('button', { name: 'Save class', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Class saved');
  await expect(page.getByText('Instructor: Guest Ravi')).toBeVisible();
  await page.getByRole('button', { name: /^Edit class Fictional Clay Class at/ }).click();
  await page.getByLabel("Instructor for this class (optional, leave blank to use the batch's)").fill('');
  await page.getByRole('button', { name: 'Save class', exact: true }).click();
  await expect(page.getByText('Instructor: Coach Meera')).toBeVisible();
});

test('INS-E2E-02 a failed instructor save still saves the class and says what failed; an over-long name is refused first', async ({ page }) => {
  await openFutureSchedule(page);
  await page.getByRole('button', { name: /^Edit class Fictional Clay Class at/ }).click();
  const field = page.getByLabel("Instructor for this class (optional, leave blank to use the batch's)");
  await field.fill('x'.repeat(101)); await expect(field).toHaveValue('x'.repeat(100)); // the field itself caps the name at 100 characters
  await field.fill('Guest Ravi'); await page.evaluate(() => { (window as unknown as { __failRpc: string[] }).__failRpc = ['set_class_instructor']; });
  await page.getByRole('button', { name: 'Save class', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('instructor name could not be saved');
});

test('INS-E2E-03 the batch form saves an instructor and the batch card shows it', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: 'Edit Fictional Clay Class', exact: true }).click();
  await page.getByRole('textbox', { name: 'Instructor (optional)', exact: true }).fill('Coach Meera');
  await page.getByRole('button', { name: 'Save batch', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Batch saved');
  await expect(page.getByText('Instructor: Coach Meera')).toBeVisible();
});
