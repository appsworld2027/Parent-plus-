// S-03 browser leg (CP-A5, CP-C1): a new coach taps Create twice quickly; one batch, three children, one class. Fictional data; fixture backend.
// Prototype v4 `quick` copy: heading "Start with one class", button "Create my class".
import { expect } from '@playwright/test';
import { test } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { blockedPage as blockedTest } from './blockedPage';

test('S-03 T11 Pinch pots with Ria, Aarav, Kiara: double-click Create makes 1 batch, 3 children and lands on attendance 0/3 marked', async ({ page }) => {
  await backend(page, { academy: true }); await login(page);
  await expect(page.getByText('Start your first class')).toBeVisible();
  await page.getByLabel('Class name', { exact: true }).fill('Pinch pots');
  await page.getByLabel('Start time today', { exact: true }).fill('17:00');
  await page.getByLabel('Children names', { exact: true }).fill('Ria\nAarav\nKiara');
  await page.getByRole('button', { name: 'Create class and take attendance', exact: true }).dblclick();
  await expect(page.getByText('0/3 marked')).toBeVisible();
  const counts = await page.evaluate(() => { const r = (window as any).__coachFixture.roster; return { batches: r.batches.length, students: r.students.length, names: r.students.map((s: any) => s.name).sort() }; });
  expect(counts).toEqual({ batches: 1, students: 3, names: ['Aarav', 'Kiara', 'Ria'] });
});

test('S-03 T12 a blank class name and an empty names box are refused with a message and create nothing', async ({ page }) => {
  await backend(page, { academy: true }); await login(page);
  const go = page.getByRole('button', { name: 'Create class and take attendance', exact: true });
  await page.getByLabel('Start time today', { exact: true }).fill('17:00'); await page.getByLabel('Children names', { exact: true }).fill('Ria');
  await go.click(); await expect(page.getByText('Enter a class name, up to 100 characters.')).toBeVisible();
  await page.getByLabel('Class name', { exact: true }).fill('Pinch pots'); await page.getByLabel('Children names', { exact: true }).fill('  ');
  await go.click(); await expect(page.getByText('Add at least one child so you can mark attendance.')).toBeVisible();
  expect(await page.evaluate(() => (window as any).__coachFixture.roster.batches.length)).toBe(0);
});

blockedTest('P41', 'S-03 T13 the first screen reads "Start with one class" with a "Create my class" button', 'V6', async ({ page }) => {
  await backend(page, { academy: true }); await login(page);
  await expect(page.getByText('Start with one class')).toBeVisible({ timeout: 3000 });
  await expect(page.getByRole('button', { name: 'Create my class', exact: true })).toBeVisible({ timeout: 3000 });
});
