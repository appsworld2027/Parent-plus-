// Browser tests for docs/product/quick-start-safety-card/ACCEPTANCE.md (QS-01..06). All data fictional; backend is the in-page fixture.
import { expect, test } from '@playwright/test';
import { backend, login } from './support/backend';

const form = (page: import('@playwright/test').Page) => ({
  name: page.getByLabel('Class name', { exact: true }), time: page.getByLabel('Start time today', { exact: true }), kids: page.getByLabel('Children names', { exact: true }),
  go: page.getByRole('button', { name: 'Create class and take attendance', exact: true }),
});
test('QS-01/04/06 a new coach starts a first class and lands on attendance with nobody marked; the form is gone afterwards', async ({ page }) => {
  await backend(page, { academy: true }); await login(page);
  await expect(page.getByText('Start your first class')).toBeVisible();
  const f = form(page); await f.name.fill('Fictional Saturday Art'); await f.time.fill('16:30'); await f.kids.fill('Fictional Aarav\nFictional Bela');
  await f.go.click();
  await expect(page.getByText('0/2 marked')).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Fictional Aarav: present', exact: true })).toHaveAttribute('aria-checked', 'false');
  await page.getByRole('tab', { name: 'Today', exact: true }).click();
  await expect(page.getByText('Start your first class')).toHaveCount(0);
});
test('QS-02 a coach who already has a class does not see the form', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByText('Your teaching workspace')).toBeVisible();
  await expect(page.getByText('Start your first class')).toHaveCount(0);
});
test('QS-03 invalid answers are refused with a plain message and nothing is created', async ({ page }) => {
  await backend(page, { academy: true }); await login(page);
  const f = form(page); await f.name.fill('Fictional Art'); await f.time.fill('4pm'); await f.kids.fill('Fictional Aarav');
  await f.go.click();
  await expect(page.getByText(/hours and minutes/)).toBeVisible();
  await f.time.fill('23:00'); await f.go.click(); await expect(page.getByText(/before 23:00/)).toBeVisible();
  await f.time.fill('16:30'); await f.kids.fill('  '); await f.go.click(); await expect(page.getByText(/at least one child/)).toBeVisible();
  expect(await page.evaluate(() => (window as any).__coachFixture.roster.batches.length)).toBe(0);
});
test('QS-05 a failed step says so, and tapping again finishes without creating anything twice', async ({ page }) => {
  await backend(page, { academy: true }); await login(page);
  await expect(page.getByText('Start your first class')).toBeVisible();
  await page.evaluate(() => { (window as any).__failTables = ['batches']; });
  const f = form(page); await f.name.fill('Fictional Art'); await f.time.fill('16:30'); await f.kids.fill('Fictional Aarav');
  await f.go.click();
  await expect(page.getByText(/The class could not be created\. Nothing is lost/)).toBeVisible();
  await page.evaluate(() => { (window as any).__failTables = []; });
  await f.go.click();
  await expect(page.getByText('0/1 marked')).toBeVisible();
  const counts = await page.evaluate(() => { const r = (window as any).__coachFixture.roster; return { b: r.batches.length, s: r.students.length }; });
  expect(counts).toEqual({ b: 1, s: 1 });
});
test('QS-05 after a partial failure, leaving Today and coming back still offers the unfinished class with the answers kept', async ({ page }) => {
  await backend(page, { academy: true }); await login(page);
  await expect(page.getByText('Start your first class')).toBeVisible();
  await page.evaluate(() => { (window as any).__failTables = ['save_class_session']; });
  const f = form(page); await f.name.fill('Fictional Art'); await f.time.fill('16:30'); await f.kids.fill('Fictional Aarav');
  await f.go.click(); await expect(page.getByText(/could not be scheduled/)).toBeVisible();
  await page.getByRole('tab', { name: 'Students', exact: true }).click(); await page.getByRole('tab', { name: 'Today', exact: true }).click();
  await expect(page.getByText('Start your first class')).toBeVisible(); await expect(f.name).toHaveValue('Fictional Art');
  await page.evaluate(() => { (window as any).__failTables = []; }); await f.go.click();
  await expect(page.getByText('0/1 marked')).toBeVisible();
  expect(await page.evaluate(() => { const r = (window as any).__coachFixture.roster; return [r.batches.length, r.students.length]; })).toEqual([1, 1]);
});
