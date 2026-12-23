// V6-SCR-41, route `glance`: compared with the locked prototype in all four subjects. V6-R-28: sessions a week × 52 ÷ 12, one hour each.
import { expect, test, type Page } from '@playwright/test';
import { button, fits, openToday, same, SUBJECTS, type Data, type Subject } from './w6-support';

const open = async (page: Page, who: Subject = SUBJECTS[0], data: Data = {}) => { await openToday(page, who, data); await button(page, /^Growth/).click(); await button(page, /at a glance/i).click(); await expect(page.getByTestId('v6-glance')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
const NONE = { tables: { class_sessions: [], batches: [], enrolments: [] } };
for (const who of SUBJECTS) test(`At a glance matches V6, ${who.id}`, async ({ page, browser }, info) => { await open(page, who); await page.setViewportSize({ width: 388, height: 812 }); // the inside of V6's drawn phone, whose frame takes 2 points: one line of this screen ends within them
  await same(page, browser, info, 'glance', who); });
test('no schedule: V6’s empty card leads to the schedule step', async ({ page, browser }, info) => {
  await open(page, SUBJECTS[0], NONE); await same(page, browser, info, 'glance', SUBJECTS[0], { state: 'S.sessions=[]' });
  await button(page, 'Add my schedule').click(); await expect(page.getByTestId('v6-b_schedule')).toBeVisible();
});
test('a failed read says so and shows no number', async ({ page }) => {
  await openToday(page); await button(page, /^Growth/).click(); await page.evaluate(() => { (window as any).__data.tables.batches = { fail: 500 }; });
  await button(page, /at a glance/i).click(); await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(page.getByText('Hours / year')).toHaveCount(0);
});
for (const [size, width] of [['S', 390], ['L', 390], ['L', 320], ['M', 430]] as const) test(`${size} text on a ${width}-wide phone: nothing is cut`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[1], { size }); await fits(page, 'glance');
});
// P280 finding 6: only the owner may plan classes, so nobody else is sent to do it.
for (const role of ['admin', 'coach'] as const) test(`nothing planned, ${role}: no "Add my schedule", which the database would refuse`, async ({ page }) => {
  await open(page, SUBJECTS[0], { role, tables: { class_sessions: [] } }); await expect(page.getByText('When the owner adds classes, these numbers appear.', { exact: true })).toBeVisible();
  await expect(button(page, 'Add my schedule')).toHaveCount(0); await button(page, 'Back to Today').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
