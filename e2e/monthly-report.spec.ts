// Browser tests for M2-23 monthly progress report (MR-09..11). Rules: tests/monthly-report.test.ts.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';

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
test('MR-09 the coach prepares this month and sees attendance facts', async ({ page }) => {
  await open(page, true);
  await page.getByRole('button', { name: /^Prepare \w+ \d{4} report$/ }).first().click();
  await expect(page.getByText(/progress for Fictional Ria/)).toBeVisible();
  await expect(page.getByText(/attended 1 of 1/)).toBeVisible();
});
test('MR-10 a month with nothing recorded says so and offers no sharing', async ({ page }) => {
  await open(page, false);
  await page.getByRole('button', { name: /^Prepare \w+ \d{4} report$/ }).nth(1).click();
  await expect(page.getByText('Nothing was recorded this month.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Share report on WhatsApp' })).toHaveCount(0);
});
test('MR-13 a prepared report has no coach-notes section when only batch notes exist', async ({ page }) => {
  await open(page, true);
  await page.getByRole('button', { name: /^Prepare \w+ \d{4} report$/ }).first().click();
  await expect(page.getByText(/progress for Fictional Ria/)).toBeVisible();
  await expect(page.getByText('From the coach:')).toHaveCount(0);
});

test('CC-04/06 child card: one class is a short update; the coach adds what the class works on next and it appears in the text', async ({ page }) => {
  await open(page, true);
  await page.getByRole('button', { name: /^Prepare \w+ \d{4} report$/ }).first().click();
  await expect(page.getByText('Not much was recorded this month, so this is a short update.')).toBeVisible();
  await expect(page.getByText(/Next in class/)).toHaveCount(0);
  await page.getByLabel('What the class works on next (optional)', { exact: true }).fill('Fictional pinch pots');
  await expect(page.getByText(/Next in class: Fictional pinch pots/)).toBeVisible();
});
test('CC-07 an empty month ignores a typed next line and offers no sharing', async ({ page }) => {
  await open(page, false);
  await page.getByLabel('What the class works on next (optional)', { exact: true }).fill('Fictional pinch pots');
  await page.getByRole('button', { name: /^Prepare \w+ \d{4} report$/ }).nth(1).click();
  await expect(page.getByText('Nothing was recorded this month.')).toBeVisible();
  await expect(page.getByText(/Next in class/)).toHaveCount(0);
});
test('CC-08/11 a Next line with a deadline is left out with a message; an emoji at the cut does not crash the card', async ({ page }) => {
  await open(page, true);
  await page.getByRole('button', { name: /^Prepare \w+ \d{4} report$/ }).first().click();
  const next = page.getByLabel('What the class works on next (optional)');
  await next.fill('Ria must finish by Friday');
  await expect(page.getByText(/sounds like a deadline, rank or comparison/)).toBeVisible(); await expect(page.getByText(/Next in class:/)).toHaveCount(0);
  await next.fill('a'.repeat(119) + '😀😀');
  await expect(page.getByText(/Next in class: a+/)).toBeVisible(); await expect(page.getByRole('button', { name: 'Share report on WhatsApp' })).toHaveCount(0);
});
