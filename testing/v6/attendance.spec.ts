// V6-SCR-24, route `attendance`: compared with the locked prototype in all four subjects; "att" marks, Done saves once, a saved mark needs a reason.
import { expect, test, type Page } from '@playwright/test';
import { KIDS, SIZES, SUBJECTS, fits, open, press, same, sent, toClass, v6At, week } from './classesFixture';

const toAttendance = async (page: Page) => { await toClass(page); await page.getByText('Attendance', { exact: true }).click(); await expect(page.getByTestId('v6-attendance')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); await page.mouse.move(0, 0); };
const chip = (page: Page, child: string, mark: string) => page.getByRole('group', { name: child, exact: true }).getByRole('button', { name: mark, exact: true });
for (const [subject, key] of SUBJECTS) test(`matches V6, ${subject}`, async ({ page, browser }, info) => {
  await open(page, { subject }); await toAttendance(page); const [a, b] = KIDS[subject]; await chip(page, a, 'Present').click(); await chip(page, b, 'Absent').click(); await page.mouse.move(0, 0);
  await same(page, await v6At(browser, 'attendance', key, `S.att[S.kids[0]]='p';S.att[S.kids[1]]='a'`), 'attendance', info);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, { size }); await toAttendance(page); await fits(page, 'attendance', width); });
test('nobody is marked for the coach; leaving halfway keeps the marks and saves nothing', async ({ page }) => {
  await open(page); await toAttendance(page); await expect(page.locator('[data-testid=v6-attendance] [aria-pressed=true]')).toHaveCount(0);
  await chip(page, 'Aarav', 'Present').click(); await chip(page, 'Diya', 'Absent').click(); await press(page, 'Done', 'class');
  await expect(page.getByText('2 of 6 marked', { exact: true })).toBeVisible(); await expect(page.getByText(/4 children still to mark/)).toBeVisible(); expect(await sent(page, 'save_class_attendance_checked')).toEqual([]);
  await page.getByText('Attendance', { exact: true }).click(); await expect(chip(page, 'Diya', 'Absent')).toHaveAttribute('aria-pressed', 'true');
});
test('all marked: Done saves every child once; a later change asks why', async ({ page }) => {
  await open(page); await toAttendance(page); for (const k of KIDS.drawing) await chip(page, k, k === 'Kabir' ? 'Absent' : 'Present').click(); await press(page, 'Done', 'class');
  await expect(page.getByText('Attendance saved', { exact: true })).toBeVisible(); await expect(page.getByText('6 of 6 marked', { exact: true })).toBeVisible();
  const [save, ...more] = await sent(page, 'save_class_attendance_checked'); expect(more).toEqual([]); expect(save.marks.map((m: any) => m.status).sort()).toEqual(['absent', 'present', 'present', 'present', 'present', 'present']);
  await page.getByText('Attendance', { exact: true }).click(); await chip(page, 'Kabir', 'Present').click(); await press(page, 'Done');
  await expect(page.getByRole('button', { name: 'Save the change' })).toBeDisabled(); await page.getByLabel('Why is it changing?', { exact: true }).fill('Came late'); await press(page, 'Save the change', 'class');
  expect(await sent(page, 'correct_class_attendance')).toEqual([{ target_session: 'mon1', expected_revision: 1, changes: [{ student_id: 'k3', status: 'present' }], change_reason: 'Came late' }]);
});
test('a refusal keeps the marks', async ({ page }) => {
  await open(page, { refuse: { save_class_attendance_checked: '40001' } }); await toAttendance(page); for (const k of KIDS.drawing) await chip(page, k, 'Present').click(); await press(page, 'Done');
  await expect(page.getByText('This class changed meanwhile. Open it again and check.')).toBeVisible(); await expect(chip(page, 'Kabir', 'Present')).toHaveAttribute('aria-pressed', 'true');
});
test('safety notes stay in sight, and a failed read says so', async ({ page }) => {
  await open(page, { data: { ...week(), student_safety_notes: [{ student_id: 'k3', note: 'Peanut allergy' }] } }); await toAttendance(page); await expect(page.getByText('⚠ Kabir: Peanut allergy')).toBeVisible();
  await page.evaluate(() => { (window as any).__failTables = ['student_safety_notes']; }); await press(page, 'Back', 'class'); await page.getByText('Attendance', { exact: true }).click(); await expect(page.getByText(/Safety notes could not load/)).toBeVisible();
});
