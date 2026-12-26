// Portion 2 for the courses and growth lane, on fixtures. Expected: the "expected" column of testing/QA_SESSION_STATE.md for each number.
import { test } from '@playwright/test';
import { at, button, openMenu, openToday, SUBJECTS } from '../w6-support';
import { see, say } from './kit';
const D = SUBJECTS[0], none = { batches: [], class_sessions: [], students: [], enrolments: [], batch_teaching_paths: [] };
const cls = (names: string[], days = [21, 23, 25]) => ({ batches: names.map((name, i) => ({ id: `b${i + 1}`, name, archived_at: null, monthly_fee_paise: 200000 })), class_sessions: [0, 1, 2, 3].flatMap(w => days.flatMap(d => names.map((_, i) => { const date = new Date(Date.UTC(2026, 11, d + w * 7)).toISOString().slice(0, 10); return { id: `s${w}${d}${i}`, batch_id: `b${i + 1}`, starts_at: at(date, `${14 + i}:00`), ends_at: at(date, `${15 + i}:00`), status: 'scheduled', attendance_revision: 0 }; }))) });
test('13436 13855 no students, no classes', async ({ page }) => {
  await openToday(page, D, { tables: { ...cls(['Tue art']), students: [], enrolments: [], batch_teaching_paths: [] } }); await see(page, '13436--today');
  await page.getByTestId('v6-bottombar').getByRole('button', { name: 'Feedback' }).click(); await see(page, '13436--feedback');
});
test('13855 no class', async ({ page }) => {
  await openToday(page, D, { tables: none }); await see(page, '13855--today'); await openMenu(page); await button(page, /Growth/).first().click(); await see(page, '13855--growth'); await page.goBack(); await page.waitForTimeout(500); await page.getByTestId('v6-bottombar').getByRole('button', { name: 'Today' }).click(); await page.waitForTimeout(500);
  await button(page, 'Try this today').first().click().catch(e => say('13855 try', String(e).slice(0, 80))); await see(page, '13855--try');
});
test('13437 home tutor, 13446 names', async ({ page }) => {
  await openToday(page, D, { tables: { ...cls(['Home art'], [22, 24]), students: [{ id: 'k0', name: 'Aarav', archived_at: null }, { id: 'k1', name: 'Diya', archived_at: null }], enrolments: [0, 1].map(i => ({ id: `e${i}`, batch_id: 'b1', student_id: `k${i}`, starts_on: '2026-01-01', ends_on: null })) }, rpcs: { get_my_coach_page: { eligible: true, status: 'off', token: null, values: { area: 'At home' }, removed: [] } } });
  await see(page, '13437--today'); await button(page, /^Growth/).first().click(); await see(page, '13437--growth');
});
test('13446 eight classes', async ({ page }) => { await openToday(page, D, { tables: cls(['Little Hands', 'Big Hands', 'Colours', 'Clay', 'Paper', 'Ink', 'Oil', 'Chalk']) }); await see(page, '13446--today'); });
for (const [n, who] of [['drawing', D], ['football', SUBJECTS.find(s => s.id === 'football') ?? SUBJECTS[1]]] as const) test(`13443 ideas ${n}`, async ({ page }) => {
  await openToday(page, who); await button(page, 'Explore Class Activities').first().click(); await see(page, `13443--ideas-${n}`); await page.goBack(); await page.waitForTimeout(400);
  await button(page, /^Growth/).first().click(); await button(page, /expansion opportunities/i).first().click(); await see(page, `13443--opps-${n}`);
});
test('13568 confirmed', async ({ page }) => { await openToday(page, D, { tables: { ...cls(['Evening'], [22, 24]), batch_teaching_paths: [], class_teaching: { fail: 500 }, students: [], enrolments: [] } }); await see(page, '13568--today'); });
test('13568 with children', async ({ page }) => { await openToday(page, D, { tables: { ...cls(['Evening'], [22, 24]), batch_teaching_paths: [], class_teaching: { fail: 500 } } }); await see(page, '13568--today-children'); });
test('13575 type of coach', async ({ page }) => {
  await openToday(page, D, { tables: cls(['Weekend art'], [26]) }); await see(page, '13575--today'); await openMenu(page); await see(page, '13575--menu'); await button(page, /Settings/).first().click(); await see(page, '13575--settings');
  await button(page, /Coach type/).first().click(); await see(page, '13575--type'); await page.getByRole('radio', { name: /Independent/ }).or(button(page, /^Independent/)).first().click(); await page.waitForTimeout(500); await see(page, '13575--chosen'); say('13575 calls', await page.evaluate(() => (window as any).__calls.slice(-5)));
});
