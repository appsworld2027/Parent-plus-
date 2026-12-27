// V6-SCR-43, route `sim`: compared with the locked prototype in all four subjects. V6-R-29: labelled hypothetical, only the numbers the coach sets.
import { expect, test, type Page } from '@playwright/test';
import { BATCHES, button, calls, fits, openToday, same, SUBJECTS, type Data, type Subject } from './w6-support';

/** Twelve children in each class at 1,500 rupees: the coach’s own numbers are V6’s sample ones here. */
const OWN = { batches: BATCHES.map(b => ({ ...b, monthly_fee_paise: 150000 })), enrolments: BATCHES.flatMap(b => Array.from({ length: 12 }, (_, i) => ({ id: `${b.id}e${i}`, batch_id: b.id, student_id: `k${i % 6}`, starts_on: '2026-01-01', ends_on: null }))) };
const open = async (page: Page, who: Subject = SUBJECTS[0], data: Data = {}) => { await openToday(page, who, { ...data, tables: { ...OWN, ...data.tables } }); await button(page, /^Growth/).click(); await button(page, /growth simulator/).click(); await expect(page.getByTestId('v6-sim')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
for (const who of SUBJECTS) test(`Growth simulator matches V6, ${who.id}`, async ({ page, browser }, info) => { await open(page, who); await same(page, browser, info, 'sim', who); });
test('moving the sliders changes both sums, in Indian figures, and sends nothing', async ({ page, browser }, info) => {
  await open(page); const before = (await calls(page)).length;
  await page.getByLabel('Students per batch', { exact: true }).fill('30'); await page.getByLabel('Monthly fee', { exact: true }).fill('5000');
  await expect(page.getByLabel('90 Potential students', { exact: true })).toBeVisible(); await expect(page.getByLabel('₹4,50,000 Illustrative monthly revenue', { exact: true })).toBeVisible();
  await same(page, browser, info, 'sim', SUBJECTS[0], { state: 'S.g={n:30,fee:5000}' });
  expect((await calls(page)).length).toBe(before);
});
test('the arrow keys move one step', async ({ page }) => {
  await open(page); await page.getByLabel('Monthly fee', { exact: true }).focus(); await page.keyboard.press('ArrowRight');
  await expect(page.getByText('₹1,600', { exact: true })).toBeVisible();
});
test('without batches it counts one and starts at the lowest place, never at V6’s sample numbers', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { class_sessions: [], batches: [], enrolments: [] } });
  await expect(page.getByLabel('4 Potential students', { exact: true })).toBeVisible();
});
test('a failed read says so and shows no sum', async ({ page }) => {
  await openToday(page); await button(page, /^Growth/).click(); await page.evaluate(() => { (window as any).__data.tables.class_sessions = { fail: 500 }; });
  await button(page, /growth simulator/).click(); await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(page.getByText('Potential students')).toHaveCount(0);
});
for (const [size, width] of [['S', 390], ['L', 390], ['L', 320], ['M', 430]] as const) test(`${size} text on a ${width}-wide phone: nothing is cut`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[2], { size }); await page.getByLabel('Monthly fee', { exact: true }).fill('5000'); await page.getByLabel('Students per batch', { exact: true }).fill('30'); await fits(page, 'sim');
});
