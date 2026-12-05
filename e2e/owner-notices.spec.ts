import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';
// D-K5-ALERT part 2: Today owner-notice card for urgent support cases. Owner only; no child content; fails closed. Fictional data only.
// Also closes P70's NOT RUN item: a Coach does not see the "I cannot teach today" card.
test.use({ viewport: { width: 390, height: 844 } });
const notice = (id: string, reference: string) => ({ id, academy_id: 'academy-test', case_id: `case-${id}`, kind: 'urgent_case', reference, created_at: '2026-12-05T10:00:00Z', read_at: null });
async function seed(page: Page, seedData: { rows?: unknown[]; failLoad?: boolean; staff?: 'admin' | 'coach' }) {
  await page.addInitScript(d => {
    if (sessionStorage.getItem('__owner_notices')) return;
    sessionStorage.setItem('__owner_notices', JSON.stringify({ rows: d.rows ?? [], failLoad: !!d.failLoad, marks: [] }));
    if (d.staff) sessionStorage.setItem('__staff_role', d.staff);
  }, seedData);
}
async function today(page: Page) {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 15000 });
}
const marks = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('__owner_notices') ?? '{}').marks as string[]);
const reads = (page: Page) => page.evaluate(() => Number(JSON.parse(sessionStorage.getItem('__owner_notices') ?? '{}').reads ?? 0));

test('ON-E1 owner with no notices: no card and no error line', async ({ page }) => {
  await seed(page, {}); await today(page);
  await expect(page.getByRole('button', { name: 'I cannot teach today', exact: true })).toBeVisible();
  await expect(page.getByText(/needs you$/)).toHaveCount(0); await expect(page.getByText('Could not check urgent cases')).toHaveCount(0);
});
test('ON-E2 owner with two notices: Mark as seen clears one; Open case opens Support and safety', async ({ page }) => {
  await seed(page, { rows: [notice('n1', 'SC-AB12CD'), notice('n2', 'SC-EF34GH')] }); await today(page);
  await expect(page.getByText('Urgent case SC-AB12CD needs you', { exact: true })).toBeVisible();
  expect(await reads(page)).toBeGreaterThan(0);
  await expect(page.getByText('Urgent case SC-EF34GH needs you', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Mark as seen', exact: true }).first().click();
  await expect(page.getByText('Urgent case SC-AB12CD needs you', { exact: true })).toHaveCount(0);
  expect(await marks(page)).toEqual(['n1']);
  await page.getByRole('button', { name: 'Open case', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Support and safety', exact: true })).toBeVisible();
});
test('ON-E3 read failure: no notice, only the quiet line', async ({ page }) => {
  await seed(page, { rows: [notice('n1', 'SC-AB12CD')], failLoad: true }); await today(page);
  await expect(page.getByText('Could not check urgent cases', { exact: true })).toBeVisible();
  await expect(page.getByText(/^Urgent case/)).toHaveCount(0);
});
for (const staff of ['coach', 'admin'] as const) test(`ON-E4 a signed-in ${staff} never sees the urgent-case card${staff === 'coach' ? ' nor "I cannot teach today"' : ''}`, async ({ page }) => {
  await seed(page, { rows: [notice('n1', 'SC-AB12CD')], staff }); await today(page);
  // Anchor: Today has loaded its data (Spotlight reads after sign-in), then give a would-be notice read time to land.
  await expect(page.getByText('Spotlight today', { exact: true })).toBeVisible(); await page.waitForTimeout(1500);
  expect(await reads(page)).toBe(0);
  await expect(page.getByText(/^Urgent case/)).toHaveCount(0); await expect(page.getByText('Could not check urgent cases')).toHaveCount(0);
  if (staff === 'coach') await expect(page.getByRole('button', { name: 'I cannot teach today', exact: true })).toHaveCount(0);
  else await expect(page.getByRole('button', { name: 'I cannot teach today', exact: true })).toBeVisible();
});
