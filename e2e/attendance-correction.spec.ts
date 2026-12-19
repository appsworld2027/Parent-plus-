// P5-1 excused + P5-2 correction with reason and history. Fixture backend, fictional data only. Scenarios in docs/archive/checkpoints/coach-plus-p5/SCENARIOS.csv
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';

async function openAttendance(page: Page) {
  await backend(page, { academy: true, readyClass: true });
  await login(page);
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await page.getByRole('button', { name: 'Attendance for Fictional Clay Class at 16:00', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Class attendance', exact: true })).toBeVisible();
}
const save = (page: Page) => page.getByRole('button', { name: 'Save attendance to class', exact: true }).click();
async function saveAllPresent(page: Page) {
  await page.getByRole('button', { name: 'Mark all present', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Draft saved on this device');
  await save(page); await expect(page.getByRole('status')).toContainText('Attendance saved to your class');
}

test('EX-E2E-01 a child can be marked excused, saved and shown in the count', async ({ page }) => {
  await openAttendance(page);
  await page.getByRole('button', { name: 'Mark all present', exact: true }).click();
  await page.getByRole('radio', { name: 'Fictional Ria: excused', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Fictional Ria: excused', exact: true })).toBeChecked();
  await save(page);
  await expect(page.getByRole('status')).toContainText('Excused: 1');
  expect(await page.evaluate(() => Object.values(window.__coachFixture.attendance[window.__coachFixture.classes[0].id]))).toContain('excused');
});

test('HIST-E2E-01 correcting a saved mark needs a reason, saves, and the history shows it', async ({ page }) => {
  await openAttendance(page); await saveAllPresent(page);
  await expect(page.getByText('No saved marks changed yet.')).toBeVisible();
  await page.getByRole('radio', { name: 'Fictional Ria: absent', exact: true }).click();
  await expect(page.getByText('1 saved mark will be corrected.')).toBeVisible();
  const submit = page.getByRole('button', { name: 'Save correction with reason', exact: true });
  await expect(submit).toBeDisabled();
  await page.getByLabel('Reason for the correction').fill('Ab');
  await expect(page.getByText('at least 3 characters')).toBeVisible(); await expect(submit).toBeDisabled();
  await page.getByLabel('Reason for the correction').fill('Parent called: fever');
  await submit.click();
  await expect(page.getByRole('status')).toContainText('Correction saved: 1 mark changed');
  expect(await page.evaluate(() => window.__coachFixture.classes[0].attendance_revision)).toBe(2);
  await page.getByRole('button', { name: 'View attendance history', exact: true }).click();
  await expect(page.getByText('Fictional Ria: Present → Absent')).toBeVisible();
  await expect(page.getByText('Parent called: fever', { exact: false })).toBeVisible();
  await expect(page.getByText('Fictional Ria: marked Present')).toBeVisible();
});

test('HIST-E2E-02 a failed correction keeps the edit and the reason, and nothing changes on the server', async ({ page }) => {
  await openAttendance(page); await saveAllPresent(page);
  await page.getByRole('radio', { name: 'Fictional Ria: late', exact: true }).click();
  await page.getByLabel('Reason for the correction').fill('Arrived twenty minutes late');
  await page.evaluate(() => { (window as unknown as { __failCorrection: boolean }).__failCorrection = true; });
  await page.getByRole('button', { name: 'Save correction with reason', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('correction was not saved');
  await expect(page.getByRole('radio', { name: 'Fictional Ria: late', exact: true })).toBeChecked();
  await expect(page.getByLabel('Reason for the correction')).toHaveValue('Arrived twenty minutes late');
  expect(await page.evaluate(() => window.__coachFixture.classes[0].attendance_revision)).toBe(1);
  await page.evaluate(() => { (window as unknown as { __failCorrection: boolean }).__failCorrection = false; });
  await page.getByRole('button', { name: 'Save correction with reason', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Correction saved');
});

test('HIST-E2E-03 history of a class with no corrections lists first marks only; unsaved class has no history control', async ({ page }) => {
  await openAttendance(page);
  await expect(page.getByRole('button', { name: 'View attendance history', exact: true })).toHaveCount(0);
  await saveAllPresent(page);
  await page.getByRole('button', { name: 'View attendance history', exact: true }).click();
  await expect(page.getByText('First mark').first()).toBeVisible();
  await expect(page.getByText('→')).toHaveCount(0);
});

test('HIST-E2E-04 a history load failure is shown as a failure, not as an empty history', async ({ page }) => {
  await openAttendance(page); await saveAllPresent(page);
  await page.evaluate(() => { (window as unknown as { __failTables: string[] }).__failTables = ['attendance_history']; });
  await page.getByRole('button', { name: 'View attendance history', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('history could not be loaded');
  await expect(page.getByText('No history yet')).toHaveCount(0);
});
