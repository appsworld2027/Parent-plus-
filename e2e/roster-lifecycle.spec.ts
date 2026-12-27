// P5-3 restore student/batch, P5-4 leave one batch. Fixture backend, fictional data only.
import { academyDay, addDaysTo } from './support/academyDay';
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';

async function openStudents(page: Page, mutate?: () => void, expectActive = true) {
  await backend(page, { academy: true, readyClass: true });
  await login(page);
  if (mutate) await page.evaluate(mutate);
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  if (expectActive) await expect(page.getByRole('button', { name: 'View profile for Fictional Ria', exact: true })).toBeVisible();
}
const noClasses = () => { window.__coachFixture.classes.length = 0; };

test('RST-E2E-01 an archived student is restored to the active list with an honest notice', async ({ page }) => {
  await openStudents(page);
  await page.getByRole('button', { name: 'View profile for Fictional Ria', exact: true }).click();
  await page.getByRole('button', { name: 'Archive Fictional Ria', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm archive', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Student archived');
  await page.getByRole('button', { name: 'Back to students', exact: true }).click();
  await page.getByRole('button', { name: 'Archived', exact: true }).click();
  await page.getByRole('button', { name: 'View profile for Fictional Ria', exact: true }).click();
  await page.getByRole('button', { name: 'Restore Fictional Ria', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Fictional Ria is back in your active list');
  await expect(page.getByRole('status')).toContainText('create a new invite');
  expect(await page.evaluate(() => window.__coachFixture.roster.students[0].archived_at)).toBeNull();
  await expect(page.getByRole('button', { name: 'Archive Fictional Ria', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back to students', exact: true }).click();
  await page.getByRole('button', { name: 'All batches', exact: true }).click();
  await expect(page.getByRole('button', { name: 'View profile for Fictional Ria', exact: true })).toBeVisible();
});

test('RST-E2E-02 a failed restore keeps the student archived and says so', async ({ page }) => {
  await openStudents(page, () => { window.__coachFixture.roster.students[0].archived_at = '2026-11-01T00:00:00Z'; }, false);
  await page.getByRole('button', { name: 'Archived', exact: true }).click();
  await page.getByRole('button', { name: 'View profile for Fictional Ria', exact: true }).click();
  await page.evaluate(() => { (window as unknown as { __failRpc: string[] }).__failRpc = ['restore_student']; });
  await page.getByRole('button', { name: 'Restore Fictional Ria', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Restoring could not be confirmed' })).toBeVisible();
  expect(await page.evaluate(() => window.__coachFixture.roster.students[0].archived_at)).not.toBeNull();
  await page.evaluate(() => { (window as unknown as { __failRpc: string[] }).__failRpc = []; });
  await page.getByRole('button', { name: 'Restore Fictional Ria', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('is back in your active list');
});

test('RST-E2E-03 a batch with no upcoming classes can be archived and restored', async ({ page }) => {
  await openStudents(page, noClasses);
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: 'See your batch Fictional Clay Class', exact: true }).click();
  await page.getByRole('button', { name: 'Archive batch Fictional Clay Class', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm archive batch', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Fictional Clay Class archived');
  await page.getByRole('button', { name: 'Archived batches', exact: true }).click();
  await expect(page.getByText('Archived · read only')).toBeVisible();
  await page.getByRole('button', { name: 'Restore batch Fictional Clay Class', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Fictional Clay Class is active again');
  expect(await page.evaluate(() => window.__coachFixture.roster.batches[0].archived_at)).toBeNull();
});

test('RST-E2E-04 a batch with an upcoming class cannot be archived and the reason is shown', async ({ page }) => {
  await openStudents(page, () => { const c = window.__coachFixture.classes[0]; c.starts_at = '2099-01-01T10:00:00.000Z'; c.ends_at = '2099-01-01T11:00:00.000Z'; });
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: 'See your batch Fictional Clay Class', exact: true }).click();
  await page.getByRole('button', { name: 'Archive batch Fictional Clay Class', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm archive batch', exact: true }).click();
  await expect(page.getByRole('alert').first()).toContainText('upcoming classes');
  expect(await page.evaluate(() => window.__coachFixture.roster.batches[0].archived_at)).toBeNull();
});

test('RST-E2E-05 restoring a batch whose name is now used by an active batch is refused', async ({ page }) => {
  await openStudents(page, () => { window.__coachFixture.roster.batches.push({ id: 'old-batch', name: ' fictional  clay class ', room: '', monthly_fee_paise: 0, archived_at: '2026-10-01T00:00:00Z' }); });
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: 'Archived batches', exact: true }).click();
  await page.getByRole('button', { name: /Restore batch/ }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'same name' })).toBeVisible();
  expect(await page.evaluate(() => window.__coachFixture.roster.batches[1].archived_at)).not.toBeNull();
});

// Must stay self-contained: Playwright serialises it into the page.
const twoBatches = () => {
  const r = window.__coachFixture.roster;
  r.batches.push({ id: 'batch-two', name: 'Fictional Pottery Club', room: '', monthly_fee_paise: 0, archived_at: null });
  r.enrolments.push({ id: 'enrol-two', student_id: r.students[0].id, batch_id: 'batch-two', starts_on: '2020-01-01', ends_on: null });
};
const twoBatchesAndMark = () => {
  const f = window.__coachFixture, r = f.roster;
  r.batches.push({ id: 'batch-two', name: 'Fictional Pottery Club', room: '', monthly_fee_paise: 0, archived_at: null });
  r.enrolments.push({ id: 'enrol-two', student_id: r.students[0].id, batch_id: 'batch-two', starts_on: '2020-01-01', ends_on: null });
  f.attendance[f.classes[0].id] = { [r.students[0].id]: 'present' };
};
async function openProfile(page: Page) { await page.getByRole('button', { name: 'View profile for Fictional Ria', exact: true }).click(); await expect(page.getByRole('button', { name: 'Leave Fictional Clay Class', exact: true })).toBeVisible(); }

test('END-E2E-01 leaving one batch ends only that enrolment, after validating the date', async ({ page }) => {
  await openStudents(page, twoBatches); await openProfile(page);
  await page.getByRole('button', { name: 'Leave Fictional Clay Class', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm leaving Fictional Clay Class', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'YYYY-MM-DD' })).toBeVisible();
  await page.getByLabel('Last class date in Fictional Clay Class (YYYY-MM-DD)').fill('2019-12-31');
  await page.getByRole('button', { name: 'Confirm leaving Fictional Clay Class', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'before the student joined' })).toBeVisible();
  const tomorrow = addDaysTo(academyDay(), 5);
  await page.getByLabel('Last class date in Fictional Clay Class (YYYY-MM-DD)').fill(tomorrow);
  await page.getByRole('button', { name: 'Confirm leaving Fictional Clay Class', exact: true }).click();
  await expect(page.getByRole('status')).toContainText(`will leave Fictional Clay Class after ${tomorrow}`);
  const ends = await page.evaluate(() => window.__coachFixture.roster.enrolments.map(e => [e.batch_id.slice(-2), e.ends_on]));
  expect(ends).toEqual([['31', tomorrow], ['wo', null]]);
});

test('END-E2E-02 a date before an already-marked class is refused with a plain reason; nothing changes', async ({ page }) => {
  await openStudents(page, twoBatchesAndMark);
  await openProfile(page);
  await page.getByRole('button', { name: 'Leave Fictional Clay Class', exact: true }).click();
  await page.getByLabel('Last class date in Fictional Clay Class (YYYY-MM-DD)').fill('2020-06-01');
  await page.getByRole('button', { name: 'Confirm leaving Fictional Clay Class', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'already has attendance after it' })).toBeVisible();
  expect(await page.evaluate(() => window.__coachFixture.roster.enrolments[0].ends_on)).toBeNull();
  await page.getByRole('button', { name: 'Keep in Fictional Clay Class', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Leave Fictional Clay Class', exact: true })).toBeVisible();
});

test('END-E2E-03 a failed leave keeps the form and the other batch untouched', async ({ page }) => {
  await openStudents(page, twoBatches); await openProfile(page);
  const soon = addDaysTo(academyDay(), 30);
  await page.evaluate(() => { (window as unknown as { __failRpc: string[] }).__failRpc = ['end_enrolment']; });
  await page.getByRole('button', { name: 'Leave Fictional Pottery Club', exact: true }).click();
  await page.getByLabel('Last class date in Fictional Pottery Club (YYYY-MM-DD)').fill(soon);
  await page.getByRole('button', { name: 'Confirm leaving Fictional Pottery Club', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'could not be confirmed' })).toBeVisible();
  await expect(page.getByLabel('Last class date in Fictional Pottery Club (YYYY-MM-DD)')).toHaveValue(soon);
  expect(await page.evaluate(() => window.__coachFixture.roster.enrolments.every(e => e.ends_on === null))).toBe(true);
});
