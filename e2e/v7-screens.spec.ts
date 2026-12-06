// V7 G7 evidence: app screenshots of the teaching path talk step and approved path, for comparison with v4 prototype views `talk` and `paths`.
// Only runs the capture; assertions are minimal. Fictional data. Output goes to an UNTRACKED folder (test-results/v7-screens, git-ignored) so an
// ordinary e2e run never rewrites committed evidence. To refresh committed evidence on purpose: V7_SCREENS_DIR=testing/v4/runs/<date>-v7/screens.
import { expect, test } from '@playwright/test';
import { backend, login } from './support/backend';
import type { Page } from '@playwright/test';
const out = (n: string) => `${process.env.V7_SCREENS_DIR ?? 'test-results/v7-screens'}/app-${n}.png`;
test('V7 screens: talk step and approved path', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: 'Open batch Fictional Clay Class', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Teaching path', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Describe how you teach', exact: true }).click();
  await page.getByLabel('Your words (check and correct)', { exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: out('talk') });
  await page.getByLabel('Your words (check and correct)', { exact: true }).fill('First month we roll and pinch clay.');
  await page.getByRole('button', { name: 'Draft my path', exact: true }).click();
  await expect(page.getByText(/Template draft/)).toBeVisible();
  await page.getByRole('button', { name: 'Approve path', exact: true }).click();
  await expect(page.getByText('Approved version 1')).toBeVisible();
  await page.screenshot({ path: out('paths') });
});

// Monthly child card on the student profile (v4 view `card`). Fixture helper copied from monthly-report.spec.ts.
const BATCH = '00000000-0000-0000-0000-000000000031', STUDENT = '00000000-0000-0000-0000-000000000021', PAST = '00000000-0000-0000-0000-000000000902';
const IST = 5.5 * 3_600_000;
function classStart(now: number) {
  const local = new Date(now + IST);
  return new Date(Math.max(now - 2 * 3_600_000, Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - IST));
}
async function open(page: Page, withClass: boolean) {
  // Two hours ago, but never before this month began in the academy's time zone (IST, +05:30):
  // otherwise, just after midnight on the 1st, the class belongs to last month.
  const start = classStart(Date.now());
  const classes = withClass ? [{ id: PAST, batch_id: BATCH, starts_at: start.toISOString(), ends_at: new Date(start.getTime() + 3_600_000).toISOString(), room: 'Room 1', status: 'scheduled', attendance_revision: 1 }] : [];
  await page.addInitScript(([c, a]) => { if (!sessionStorage.getItem('__fictional_classes')) sessionStorage.setItem('__fictional_classes', JSON.stringify({ classes: c, attendance: a })); }, [classes, { [PAST]: { [STUDENT]: 'present' } }] as const);
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'View profile for Fictional Ria', exact: true }).click();
}
test('V7 screens: monthly child card', async ({ page }) => {
  await open(page, true);
  await expect(page.getByRole('button', { name: 'Approve card', exact: true })).toBeVisible();
  await page.getByText('This card compares no child with another.').scrollIntoViewIfNeeded();
  await page.screenshot({ path: out('card') });
  await page.getByRole('button', { name: 'Approve card', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Reopen to edit', exact: true })).toBeVisible();
  await page.screenshot({ path: out('card-approved') });
});

// v4 view `cards` ("<Month> child cards" with "Little to show" / "Ready to check" pills), opened from Menu > Child cards (P98).
test('V7 screens: month child cards list', async ({ page }) => {
  await open(page, true);
  await page.getByRole('tab', { name: 'Today', exact: true }).click();
  await page.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click();
  await page.getByRole('button', { name: 'Child cards', exact: true }).click();
  await expect(page.getByRole('heading', { name: /^[A-Z][a-z]+ child cards$/ })).toBeVisible();
  await expect(page.getByText('Built from attendance, class topics and your observations. You approve each one.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Open Fictional Ria card, 0 observations, Little to show$/ })).toBeVisible();
  const toast = page.getByRole('button', { name: 'Dismiss', exact: true }); if (await toast.isVisible()) await toast.click();
  await page.screenshot({ path: out('cards') });
  await page.getByRole('button', { name: /^Open Fictional Ria card/ }).click();
  await expect(page.getByRole('button', { name: 'Approve card', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back to child cards', exact: true }).click();
  await expect(page.getByRole('heading', { name: /child cards$/ })).toBeVisible();
});
