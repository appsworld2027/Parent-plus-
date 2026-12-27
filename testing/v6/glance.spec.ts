// V6-SCR-41, route `glance`: compared with the locked prototype in all four subjects. V6-R-28: sessions a week × 52 ÷ 12, one hour each.
import { DRAFT_NOTICE_EN, loadPack } from '../../src/curriculum';
import { expect, test, type Page } from '@playwright/test';
import { SESSIONS, at, button, fits, openToday, same, SUBJECTS, type Data, type Subject } from './w6-support';

const open = async (page: Page, who: Subject = SUBJECTS[0], data: Data = {}) => { await openToday(page, who, data); await button(page, /^Growth/).click(); await button(page, /at a glance/i).click(); await expect(page.getByTestId('v6-glance')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
/** The praise V6 draws needs a record: a class in each of the last four weeks (QA-DEF-13440), with its attendance saved (13618). */
const TAUGHT = { tables: { class_sessions: [...['2026-12-16', '2026-12-09', '2026-12-02', '2026-11-25'].map((d, i) => ({ id: `past${i}`, batch_id: 'b1', starts_at: at(d, '16:00'), ends_at: at(d, '17:00'), status: 'scheduled', attendance_revision: 1 })), ...SESSIONS] } };
const PLANNED = { tables: { class_sessions: TAUGHT.tables.class_sessions.map(s => ({ ...s, attendance_revision: 0 })) } };
const NONE = { tables: { class_sessions: [], batches: [], enrolments: [] } };
for (const who of SUBJECTS) test(`At a glance matches V6, ${who.id}`, async ({ page, browser }, info) => { await open(page, who, TAUGHT); await same(page, browser, info, 'glance', who); });
test('dates in the timetable alone earn no praise (QA-DEF-13618)', async ({ page }) => { await open(page, SUBJECTS[0], PLANNED); await expect(page.getByTestId('v6-glance').getByText(/^⚡/)).toBeVisible(); await expect(page.getByText(/structured, consistent/)).toHaveCount(0); });
test('no schedule: V6’s empty card leads to the schedule step', async ({ page, browser }, info) => {
  await open(page, SUBJECTS[0], NONE); await same(page, browser, info, 'glance', SUBJECTS[0], { state: 'S.sessions=[]' });
  await button(page, 'Add my schedule').click(); await expect(page.getByTestId('v6-b_schedule')).toBeVisible();
});
test('a failed read says so and shows no number', async ({ page }) => {
  await openToday(page); await button(page, /^Growth/).click(); await page.evaluate(() => { (window as any).__data.tables.batches = { fail: 500 }; });
  await button(page, /at a glance/i).click(); await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(page.getByText('Hours / year')).toHaveCount(0);
});
for (const [size, width] of [['S', 390], ['L', 390], ['L', 320], ['M', 430]] as const) test(`${size} text on a ${width}-wide phone: nothing is cut`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[1], { size, ...TAUGHT }); await fits(page, 'glance');
});
// P280 finding 6: only the owner may plan classes, so nobody else is sent to do it.
for (const role of ['admin'] as const) test(`nothing planned, ${role}: no "Add my schedule", which the database would refuse`, async ({ page }) => {
  await open(page, SUBJECTS[0], { role, tables: { class_sessions: [] } }); await expect(page.getByText('When the owner adds classes, these numbers appear.', { exact: true })).toBeVisible();
  await expect(button(page, 'Add my schedule')).toHaveCount(0); await button(page, 'Back to Today').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
for (const who of SUBJECTS) test(`a coach who has just set up is not praised for a record they do not have: V6’s card carries a tip of their course, ${who.id}`, async ({ page, browser }, info) => {
  await open(page, who); const screen = page.getByTestId('v6-glance'); await expect(screen.getByText(/^⚡/)).toBeVisible(); await expect(screen.getByText(/structured, consistent/)).toHaveCount(0);
  const shown = (await screen.getByText(/^⚡/).innerText()), own = (await loadPack(who.id)).tips!.filter(x => x.tags?.stages?.includes(7)).map(x => `⚡ ${x.title}. ${x.text}`); expect(own).toContain(shown);
  await same(page, browser, info, 'glance', who, { arg: [shown, ['gymnastics', 'football'].includes(who.id) ? DRAFT_NOTICE_EN : ''], edit: ([words, notice]) => { const p = document.querySelector('#p1 .scr>.c p')!; p.textContent = words; if (notice) p.parentElement!.insertAdjacentHTML('afterend', `<div class="banner">${notice}</div>`); } });
});
test('a coach’s facts could not be read: no tip rather than one for somebody else; the numbers stay', async ({ page }) => {
  await openToday(page); await button(page, /^Growth/).click(); await page.evaluate(() => { (window as any).__data.tables.enrolments = { fail: 500 }; (window as any).__data.tables.class_runs = { fail: 500 }; });
  await button(page, /at a glance/i).click(); await expect(page.getByText('Hours / year', { exact: true })).toBeVisible(); await page.waitForTimeout(500); await expect(page.getByTestId('v6-glance').getByText(/^⚡/)).toHaveCount(0);
});
