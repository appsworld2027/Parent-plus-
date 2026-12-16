// V4+ journey 197-15.08 (batch templates): save a batch as a template, list it under "Start from a template" on Add batch, and plan dates
// from it; planning creates nothing until Create. Failure case: a batch with no classes in the last 4 weeks saves nothing.
// Fictional coach and batch "Saturday Sketching" (Saturday 10:00 and 11:00); fixture clock = the browser's today. Flag on.
import { expect, test, type Page } from '@playwright/test';
import { seedCoach, signIn, type Coach } from './fixtures/coaches';
import { EMPTY_PAGE, stubCoachPage } from './fixtures/pageStub';

test.describe.configure({ timeout: 90_000 });
const SAT: Coach = { key: 'ananya', displayName: 'Ananya Rao', batches: [{ id: '00000000-0000-0000-0000-000000000341', name: 'Saturday Sketching', slots: [{ weekday: 6, start: '10:00' }, { weekday: 6, start: '11:00' }] }] };
const classCount = (page: Page) => page.evaluate(() => (JSON.parse(sessionStorage.getItem('__fictional_classes') ?? '{"classes":[]}').classes as unknown[]).length);

async function openBatch(page: Page, coach: Coach, opts: { recent: boolean }) {
  // fromDay -27 seeds the last four weeks of classes (and the next three, as the V4 fixture always does); noClasses leaves the batch with none.
  await seedCoach(page, coach, opts.recent ? { fromDay: -27 } : { noClasses: true }); await stubCoachPage(page, EMPTY_PAGE);
  await signIn(page);
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: `Open batch ${coach.batches[0].name}`, exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Batch templates', exact: true })).toBeVisible({ timeout: 20_000 });
}

test('197-15.08 save a batch as a template, plan Saturday 10:00 dates from it, nothing created until Create', async ({ page }, info) => {
  await openBatch(page, SAT, { recent: true });
  await page.getByRole('button', { name: 'Save this batch as a template', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: /^Saved as a template: / })).toBeVisible();
  const before = await classCount(page);
  await page.getByRole('button', { name: 'Repeat a class weekly', exact: true }).click();
  // Founder row uses 2026-12-05; the fixture clock is the real today, so start on the first Saturday after the fixture's seeded classes (no clashes).
  const d = new Date(Date.now() + 28 * 86_400_000); while (d.getUTCDay() !== 6) d.setUTCDate(d.getUTCDate() + 1);
  await page.getByRole('textbox', { name: 'Starting from', exact: true }).fill(d.toISOString().slice(0, 10));
  await page.getByRole('button', { name: /^Plan dates from /, }).first().click();
  // Saturday 10:00 fills the form and the dates are previewed; nothing exists yet.
  await expect(page.getByRole('button', { name: /^Create \d+ classes?$/ })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('textbox', { name: 'Start time', exact: true })).toHaveValue('10:00');
  await expect(page.getByRole('textbox', { name: 'End time', exact: true })).toHaveValue('11:00');
  await expect(page.getByRole('button', { name: 'Saturday', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/^8 classes will be created/)).toBeVisible();
  expect(await classCount(page)).toBe(before);
  await info.attach('197-15.08--planned', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
  // The saved template is offered on the Add batch form.
  await page.getByRole('button', { name: 'Back to batches', exact: true }).click();
  await page.getByRole('button', { name: 'Create a batch', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Start from a template', exact: true })).toBeVisible();
  await expect(page.getByText(/Saturday/).first()).toBeVisible();
  await info.attach('197-15.08--add-batch-template', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});

test('197-15.08 failure case: a batch with no recent classes says there are none to copy and saves nothing', async ({ page }, info) => {
  await openBatch(page, SAT, { recent: false });
  await page.getByRole('button', { name: 'Save this batch as a template', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'This batch has no recent classes to copy.' })).toBeVisible();
  await page.getByRole('button', { name: 'Repeat a class weekly', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Plan dates from / })).toHaveCount(0); // nothing was saved
  await info.attach('197-15.08--none-to-copy', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});
