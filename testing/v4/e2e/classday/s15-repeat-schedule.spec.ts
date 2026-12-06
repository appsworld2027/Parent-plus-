// S-15 browser leg: repeating weekly classes. Preview first (saves nothing), Create saves each class once, a retry offers only the missing dates.
// Oracle: 05-scenarios.md S-15 and prototype v4 `repeat` (day chips, Generate up to, "Preview dates", P97). Fictional data; fixture backend (no real service). SCREENS=1 also writes a screenshot to the run folder.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../../e2e/support/backend';
import { snap } from './screens';

async function openRepeat(page: Page) {
  await backend(page, { academy: true, readyClass: true });
  await login(page);
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await page.getByRole('button', { name: 'Repeating schedule', exact: true }).click();
  await page.getByRole('combobox', { name: 'Batch for the repeating schedule', exact: true }).selectOption({ index: 1 });
  await page.getByRole('button', { name: 'Repeat a class weekly', exact: true }).click();
}
// P97 (option C, v4 control): "first date + number of weeks" is typed as that weekday's chip, Starting from and Generate up to.
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const plus = (d: string, k: number) => new Date(Date.parse(`${d}T12:00:00Z`) + k * 86_400_000).toISOString().slice(0, 10);
const fill = async (page: Page, date: string, weeks: string) => {
  for (const d of DAY) { const chip = page.getByRole('button', { name: d, exact: true }); if (await chip.getAttribute('aria-pressed') === 'true') await chip.click(); }
  await page.getByRole('button', { name: DAY[new Date(`${date}T12:00:00Z`).getUTCDay()], exact: true }).click();
  await page.getByLabel('Starting from', { exact: true }).fill(date); await page.getByLabel('Generate up to', { exact: true }).fill(plus(date, 7 * (Number(weeks) - 1)));
};
const classCount = (page: Page) => page.evaluate(() => window.__coachFixture.classes.length);

test('S-15 B1 Preview lists the dates and saves nothing; Create saves each class once; the notice names the count', async ({ page }) => {
  await openRepeat(page); const before = await classCount(page);
  await fill(page, '2027-03-06', '3'); await page.getByRole('button', { name: 'Preview dates', exact: true }).click();
  await expect(page.getByText('3 classes will be created')).toBeVisible();
  for (const d of ['2027-03-06', '2027-03-13', '2027-03-20']) await expect(page.getByText(d, { exact: false }).first()).toBeVisible();
  expect(await classCount(page)).toBe(before);
  await snap(page, 'S-15-repeat-preview');
  await page.getByRole('button', { name: 'Create 3 classes', exact: true }).click();
  await expect(page.getByText(/3 classes created in /)).toBeVisible();
  expect(await classCount(page)).toBe(before + 3);
});
test('S-15 B2 a retry after Create creates no duplicates: the same dates are skipped as already scheduled', async ({ page }) => {
  await openRepeat(page); await fill(page, '2027-03-06', '2');
  await page.getByRole('button', { name: 'Preview dates', exact: true }).click(); await page.getByRole('button', { name: 'Create 2 classes', exact: true }).click();
  await expect(page.getByText(/2 classes created in /)).toBeVisible(); const after = await classCount(page);
  await page.getByRole('button', { name: 'Preview dates', exact: true }).click();
  await expect(page.getByText('No classes to create')).toBeVisible(); await expect(page.getByText('already scheduled').first()).toBeVisible();
  expect(await classCount(page)).toBe(after);
});
test('S-15 B3 a rule that is not allowed (Generate up to before the start, or 53 weeks out) is refused with a message and nothing is planned', async ({ page }) => {
  await openRepeat(page);
  for (const w of ['0', '53']) { await fill(page, '2027-03-06', w); await page.getByRole('button', { name: 'Preview dates', exact: true }).click(); await expect(page.getByRole('alert').first()).toBeVisible(); await expect(page.getByText(/classes will be created/)).toHaveCount(0); }
});
test('S-15 B4 changing the rule after a preview removes the list and the Create button until a new preview', async ({ page }) => {
  await openRepeat(page); await fill(page, '2027-03-06', '3'); await page.getByRole('button', { name: 'Preview dates', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Create 3 classes', exact: true })).toBeVisible();
  await page.getByLabel('Generate up to', { exact: true }).fill('2027-03-27'); // 4 weeks
  await expect(page.getByRole('button', { name: /^Create \d+ classes?$/ })).toHaveCount(0);
});
