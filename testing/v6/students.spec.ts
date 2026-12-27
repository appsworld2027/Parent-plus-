// V6-SCR-25 Students compared with the locked prototype in all four subjects, and its rules. V6-R-25.
import { expect, test } from '@playwright/test';
import { KID, SIZES, SUBJECTS, button, cutOff, people, same, signIn, tab, v6On } from './studentsBackend';

for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await signIn(page, who); await tab(page, 'Students');
  expect(await same(page, await v6On(browser, who, 'students'), 'students', n => info.outputPath(n))).toEqual([]);
});
test('with nobody on the list it says so as V6 does', async ({ page, browser }, info) => {
  await signIn(page, SUBJECTS[0], { data: people(SUBJECTS[0], { students: [], enrolments: [] }) }); await tab(page, 'Students');
  expect(await same(page, await v6On(browser, SUBJECTS[0], 'students', 'S.kids=[]'), 'students', n => info.outputPath(n))).toEqual([]);
  await button(page, 'Add students').click(); await expect(page.getByTestId('v6-addstudents')).toBeVisible();
});
test('a child without a class is on the list; one who left a class is not in it; one child is "1 child"', async ({ page }) => {
  const data = people(SUBJECTS[0]); data.students = (data.students as unknown[]).slice(0, 1); data.enrolments = [{ id: 'e', student_id: KID(0), batch_id: 'gone', starts_on: '2026-01-01', ends_on: null }];
  await signIn(page, SUBJECTS[0], { data }); await tab(page, 'Students');
  await expect(page.getByText('1 child', { exact: true })).toBeVisible(); await expect(page.getByText('Not in a class yet', { exact: true })).toBeVisible();
  await page.getByText('Aarav', { exact: true }).click(); await expect(page.getByTestId('v6-student')).toBeVisible();
});
test('a failed read says so and Try again reads again', async ({ page }) => {
  await signIn(page); await page.evaluate(() => { (window as any).__broken = ['students']; }); await tab(page, 'Students');
  await expect(page.getByTestId('v6-error')).toBeVisible(); await page.evaluate(() => { (window as any).__broken = []; });
  await button(page, 'Try again').click(); await expect(page.getByText('6 children', { exact: true })).toBeVisible();
});
for (const [size, width] of SIZES) test(`${size} text at ${width}: nothing is cut or overlaps`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await signIn(page, SUBJECTS[3], { size }); await tab(page, 'Students'); expect(await cutOff(page, 'students', width)).toEqual([]);
});
