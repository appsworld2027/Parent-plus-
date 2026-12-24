// V6-SCR-42, route `observe`: compared with the locked prototype in all four subjects.
// V6-FIX-11: the prototype's "36 to 39" is a sample sum. Nine classes over Monday, Wednesday and Friday really vary from 36 to 42 in the next twelve months,
// so only that number is rewritten in the prototype before it is measured.
import { expect, test, type Page } from '@playwright/test';
import { button, fits, openToday, same, SESSIONS, SUBJECTS, type Data, type Subject } from './w6-support';

const open = async (page: Page, who: Subject = SUBJECTS[0], data: Data = {}) => { await openToday(page, who, data); await button(page, /^Growth/).click(); await button(page, /schedule observations/).click(); await expect(page.getByTestId('v6-observe')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
const real = () => document.querySelectorAll('#p1 .li .g').forEach(e => { e.textContent = e.textContent!.replace('36 to 39', '36 to 42'); });
for (const who of SUBJECTS) test(`Schedule observations matches V6, ${who.id}`, async ({ page, browser }, info) => { await open(page, who); await same(page, browser, info, 'observe', who, { edit: real }); });
test('with an hour between classes it says there is breathing room, as V6 does', async ({ page, browser }, info) => {
  await open(page, SUBJECTS[0], { tables: { class_sessions: SESSIONS.filter(s => s.batch_id !== 'b2') } });
  await same(page, browser, info, 'observe', SUBJECTS[0], { state: `S.sessions=S.sessions.filter(x=>x.hr!==17&&x.name!=='Intermediate')`, edit: () => document.querySelectorAll('#p1 .li .g').forEach(e => { e.textContent = e.textContent!.replace('24 to 27', '24 to 28'); }) });
});
test('one class a week is told in the singular, and is no "great rhythm"', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { class_sessions: SESSIONS.filter(s => s.batch_id === 'b1' && new Date(s.starts_at).getUTCDay() === 1) } });
  await expect(page.getByText('1 session a week. A gentle start.', { exact: true })).toBeVisible();
  await expect(page.getByText('Some months will have 4 to 5 sessions.', { exact: false })).toBeVisible();
});
test('no schedule: V6’s empty card leads to the schedule step', async ({ page, browser }, info) => {
  await open(page, SUBJECTS[0], { tables: { class_sessions: [], batches: [], enrolments: [] } }); await same(page, browser, info, 'observe', SUBJECTS[0], { state: 'S.sessions=[]' });
  await button(page, 'Add my schedule').click(); await expect(page.getByTestId('v6-b_schedule')).toBeVisible();
});
test('a failed read says so and observes nothing', async ({ page }) => {
  await openToday(page); await button(page, /^Growth/).click(); await page.evaluate(() => { (window as any).__data.tables.class_sessions = { fail: 500 }; });
  await button(page, /schedule observations/).click(); await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(page.getByText('rhythm', { exact: false })).toHaveCount(0);
});
for (const [size, width] of [['S', 390], ['L', 390], ['L', 320], ['M', 430]] as const) test(`${size} text on a ${width}-wide phone: nothing is cut`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[3], { size }); await fits(page, 'observe');
});
// P280 finding 6: only the owner may plan classes, so nobody else is sent to do it.
for (const role of ['admin', 'coach'] as const) test(`nothing planned, ${role}: no "Add my schedule", which the database would refuse`, async ({ page }) => {
  // Straight from Today: Growth itself is the owner’s.
  await openToday(page, SUBJECTS[0], { role, tables: { class_sessions: [] } }); await button(page, /schedule observations/i).click(); await expect(page.getByTestId('v6-observe')).toBeVisible(); await expect(page.getByText('When the owner adds classes, we can observe your rhythm.', { exact: true })).toBeVisible();
  await expect(button(page, 'Add my schedule')).toHaveCount(0); await button(page, 'Back to Today').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
