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
test('nobody is marked for the coach; Done halfway keeps the taps on the phone, and the class counts only what is saved', async ({ page }) => {
  await open(page); await toAttendance(page); await expect(page.locator('[data-testid=v6-attendance] [aria-pressed=true]')).toHaveCount(0);
  await chip(page, 'Aarav', 'Present').click(); await chip(page, 'Diya', 'Absent').click(); await press(page, 'Done', 'class');
  await expect(page.getByText('0 of 6 marked', { exact: true })).toBeVisible(); await expect(page.getByText(/4 children still to mark/)).toBeVisible(); expect(await sent(page, 'save_class_attendance_checked')).toEqual([]);
  await page.getByText('Attendance', { exact: true }).click(); await expect(chip(page, 'Diya', 'Absent')).toHaveAttribute('aria-pressed', 'true');
});
test('Back with unsaved marks asks first; staying keeps them on the screen, leaving saves nothing', async ({ page }) => {
  await open(page); await toAttendance(page); await press(page, 'Back', 'class'); await page.getByText('Attendance', { exact: true }).click();
  await chip(page, 'Aarav', 'Present').click(); await press(page, 'Back'); await expect(page.getByText('Leave without saving?', { exact: true })).toBeVisible();
  await press(page, 'Keep editing'); await expect(chip(page, 'Aarav', 'Present')).toHaveAttribute('aria-pressed', 'true');
  await press(page, 'Back'); await press(page, /^Leave/, 'class'); await expect(page.getByText('0 of 6 marked', { exact: true })).toBeVisible(); expect(await sent(page, 'save_class_attendance_checked')).toEqual([]);
});
test('offline: Done says the marks wait on this phone, leaves without a second question, and the class counts them as Today does (QA-DEF-13856)', async ({ page, context }) => {
  await open(page); await toAttendance(page); for (const k of KIDS.drawing) await chip(page, k, 'Present').click(); await context.setOffline(true); await press(page, 'Done', 'class');
  await expect(page.getByText('Not saved yet. Keep this page open: it saves by itself when you’re online')).toBeVisible(); await expect(page.getByText('Leave without saving?')).toHaveCount(0); await expect(page.getByText('6 of 6 marked', { exact: true })).toBeVisible(); expect(await sent(page, 'save_class_attendance_checked')).toEqual([]);
  await context.setOffline(false); await expect(page.getByText('6 of 6 marked', { exact: true })).toBeVisible();
});
test('two children with the same name can be told apart (V6-R-25)', async ({ page }) => {
  const data = week(); data.students[1] = { ...data.students[1], name: 'Aarav', age_years: 8 }; await open(page, { data }); await toAttendance(page);
  await expect(page.getByText('Aarav, age 6', { exact: true })).toBeVisible(); await expect(page.getByText('Aarav, age 8', { exact: true })).toBeVisible(); await chip(page, 'Aarav, age 8', 'Absent').click();
  await expect(chip(page, 'Aarav, age 6', 'Absent')).toHaveAttribute('aria-pressed', 'false'); await fits(page, 'attendance', 390);
});
test('Add students from an empty class puts the child into that class', async ({ page }) => {
  const data = week(); data.enrolments = data.enrolments.filter(e => e.batch_id !== 'b2'); await open(page, { data }); await toClass(page, 'Intermediate'); await page.getByText('No students yet', { exact: true }).click(); await expect(page.getByTestId('v6-addstudents')).toBeVisible();
  await page.getByLabel('Student names', { exact: true }).fill('Nila'); await press(page, 'Add these students', 'students');
  expect((await sent(page, 'save_student_profile')).map(a => [a.student_name, a.batch_ids])).toEqual([['Nila', ['b2']]]);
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
test('an academy admin sees the marks but is offered none: the database takes them from the owner and the class’s coach only', async ({ page }) => {
  const data = week(); data.attendance = [{ session_id: 'mon1', student_id: 'k0', status: 'present' }]; data.class_sessions[0].attendance_revision = 1;
  await open(page, { data, role: 'admin' }); await toAttendance(page); await expect(page.getByText('The owner and this class’s coach mark attendance.', { exact: true })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Aarav', exact: true }).getByText('Present', { exact: true })).toBeVisible(); await expect(page.getByText('Absent', { exact: true })).toHaveCount(0); await expect(page.getByTestId('v6-attendance').getByRole('button', { name: /^(Present|Absent|Done)$/ })).toHaveCount(0); await fits(page, 'attendance', 390);
});
test('an assigned coach still marks', async ({ page }) => { await open(page, { role: 'coach' }); await toAttendance(page); for (const k of KIDS.drawing) await chip(page, k, 'Present').click(); await press(page, 'Done', 'class'); expect(await sent(page, 'save_class_attendance_checked')).toHaveLength(1); });
for (const role of ['coach', 'admin']) test(`${role}: an empty class offers no Add students, because only the owner may`, async ({ page }) => {
  await open(page, { data: { ...week(), enrolments: [] }, role }); await toClass(page); await page.getByText('No students yet', { exact: true }).click(); await expect(page.getByTestId('v6-attendance').getByText('No students yet')).toBeVisible(); await expect(page.getByRole('button', { name: 'Add students' })).toHaveCount(0);
});
test('marks somebody else saved meanwhile are never written over: the coach is told, sees who differs, and a change asks why (V6-XSC-19)', async ({ page, context }) => {
  await open(page); await toAttendance(page); for (const k of KIDS.drawing) await chip(page, k, 'Present').click(); await context.setOffline(true); await press(page, 'Done', 'class');
  await page.evaluate(() => { const D = (window as any).__data, s = D.class_sessions.find((x: any) => x.id === 'mon1'); s.attendance_revision = 1; D.attendance = D.enrolments.filter((e: any) => e.batch_id === s.batch_id).map((e: any) => ({ session_id: 'mon1', student_id: e.student_id, status: e.student_id === 'k3' ? 'absent' : 'present' })); });
  await context.setOffline(false); const told = page.getByTestId('v6-refused'); await expect(told).toContainText('Attendance was not saved'); expect(await sent(page, 'correct_class_attendance')).toEqual([]);
  await press(page, 'Open attendance', 'attendance'); await expect(page.getByText('Not saved: what you see here is yours. The saved mark is different for Kabir. Tap Done to save yours, or change it back.', { exact: true })).toBeVisible(); await expect(chip(page, 'Kabir', 'Present')).toHaveAttribute('aria-pressed', 'true'); await expect(told).toHaveCount(0); await fits(page, 'attendance', 390);
  await press(page, 'Done'); await expect(page.getByRole('button', { name: 'Save the change' })).toBeDisabled(); await page.getByLabel('Why is it changing?', { exact: true }).fill('Came late'); await press(page, 'Save the change'); await expect(page.getByText('Attendance saved', { exact: true })).toBeVisible();
  expect(await sent(page, 'correct_class_attendance')).toEqual([{ target_session: 'mon1', expected_revision: 1, changes: [{ student_id: 'k3', status: 'present' }], change_reason: 'Came late' }]);
});
