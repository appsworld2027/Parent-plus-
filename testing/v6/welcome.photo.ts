// Takes the four app screens of Welcome from the running app (V6-R-49: photographed from the finished app, never drawn). scripts/photograph-welcome.mjs runs it; it is not a test.
// Each is the state V6 shows on that slide, in the same subject, with V6's own sample people, who are fictional. Every one of these screens is held to V6 in its own spec.
import { expect, test, type Page } from '@playwright/test';
import { KIDS, open as openClasses, toClass } from './classesFixture';
import { at, button, openMenu, openToday, SUBJECTS } from './w6-support';
import { signIn, SUBJECTS as COACHES, tab } from './studentsBackend';

/** V6's own cut: a little inside the edges of the phone, and without its clock row, the bottom bar or what lies under it. */
const CUT = { x: 5, y: 35, width: 380, height: 686 };
test.use({ deviceScaleFactor: 2 });
async function take(page: Page, name: string) {
  await expect(page.getByTestId('v6-loading')).toHaveCount(0);
  await page.addStyleTag({ content: '[data-testid=v6-bottombar], [data-testid=v6-bottombar] * { visibility: hidden !important }' }); // Record stands over the menu, and its glow would lie in the picture (V6.6)
  await page.mouse.move(0, 0); await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.waitForLoadState('networkidle'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(600);
  await page.screenshot({ path: `${process.env.V6_WELCOME_PHOTOS}/${name}.png`, clip: CUT });
}
test('today', async ({ page }) => { // Wednesday: Monday and Tuesday taught, three classes still to come
  const class_sessions = ['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-25', '2026-12-25'].map((d, i) => ({ id: `s${i}`, batch_id: 'b1', starts_at: at(d, i === 7 ? '18:00' : '16:00'), ends_at: at(d, i === 7 ? '19:00' : '17:00'), status: 'scheduled', attendance_revision: i < 5 ? 1 : 0 })); // weeks in a row are counted from classes that were really held
  await openToday(page, SUBJECTS[0], { now: at('2026-12-23', '13:50'), tables: { class_sessions } });
  await expect(page.getByText('4 weeks in a row', { exact: false })).toBeVisible(); await expect(page.getByText('2 of 5 this week', { exact: true })).toBeVisible(); await take(page, 'today');
});
test('attendance', async ({ page }) => {
  await openClasses(page, { subject: 'gymnastics' }); await toClass(page); await page.getByText('Attendance', { exact: true }).click(); await expect(page.getByTestId('v6-attendance')).toBeVisible();
  for (const child of KIDS.gymnastics) await page.getByRole('group', { name: child, exact: true }).getByRole('button', { name: child === 'Dev' ? 'Absent' : 'Present', exact: true }).click();
  await take(page, 'attendance');
});
test('feedback', async ({ page }) => {
  await signIn(page, COACHES[3]); await tab(page, 'Feedback'); for (const skill of [COACHES[3].skills[0], COACHES[3].skills[3]]) await button(page, skill).click();
  await take(page, 'feedback');
});
test('fees', async ({ page }) => {
  const five = KIDS.phonetics.slice(0, 5).sort(), id = (i: number) => `00000000-0000-4000-8000-00000000000${i}`;
  await openToday(page, SUBJECTS[1], { tables: {
    students: five.map((name, i) => ({ id: `k${i}`, name, archived_at: null })), enrolments: five.map((_, i) => ({ id: `e${i}`, batch_id: 'b1', student_id: `k${i}`, starts_on: '2026-01-01', ends_on: null })), enrolment_pauses: [],
    fee_invoice_balances: five.slice(0, 3).map((student_name, i) => ({ id: id(i), academy_id: 'academy-test', enrolment_id: `e${i}`, billing_month: '2026-12-01', due_on: '2026-12-31', amount_paise: 200000, paid_paise: 200000, balance_paise: 0, excess_paise: 0, test_paise: 0, student_name, batch_name: 'Beginners', created_at: at('2026-12-01', '09:00'), voided_at: null })),
  } });
  await openMenu(page); await button(page, /Fees/).click(); await expect(page.getByTestId('v6-fees')).toBeVisible(); await expect(page.getByText('₹2,000 · Paid', { exact: true })).toHaveCount(3); await take(page, 'fees');
});
