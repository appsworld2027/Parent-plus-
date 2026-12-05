// Regression (P70, S-16 B1/B2 CI flake "two My week headings"): sibling cards on Today shared key={academy.id}; React warns
// "Encountered two children with the same key" and may duplicate a card (CI showed a stale "My week" left beside the live one). Fictional data.
import { expect, test } from '@playwright/test';
import { backend, login } from './support/backend';

test('TODAY-KEYS Today renders with unique sibling keys and exactly one My week card', async ({ page }) => {
  const warnings: string[] = [];
  page.on('console', m => { if (/same key/i.test(m.text())) warnings.push(m.text()); });
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('heading', { name: 'My week', exact: true })).toHaveCount(1, { timeout: 15000 });
  await expect(page.getByTestId('week-item').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click(); await page.getByRole('tab', { name: 'Today', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'My week', exact: true })).toHaveCount(1, { timeout: 15000 });
  expect(warnings, 'React duplicate-key warnings on Today').toEqual([]);
});

test('TODAY-KEYS-2 leaving Today for Families (and Workshops) leaves no stale "My week" card behind (P81 saw three above Families)', async ({ page }) => {
  const warnings: string[] = [];
  page.on('console', m => { if (/same key/i.test(m.text())) warnings.push(m.text()); });
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('heading', { name: 'My week', exact: true })).toHaveCount(1, { timeout: 15000 });
  await page.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click();
  await page.getByText('Families', { exact: true }).first().click();
  await expect(page.getByText('Loading your week…')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'My week', exact: true })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Today', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'My week', exact: true })).toHaveCount(1, { timeout: 15000 });
  await page.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click();
  await page.getByText('Workshops', { exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'My week', exact: true })).toHaveCount(0);
  expect(warnings, 'React duplicate-key warnings').toEqual([]);
});
