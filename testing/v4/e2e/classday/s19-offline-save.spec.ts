// S-19 Offline save keeps the unsent draft: nothing saved, no success message, reconnect asks to review and never sends by itself.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../../e2e/support/backend';
import { snap } from './screens';

async function openAttendance(page: Page) {
  await backend(page, { academy: true, readyClass: true });
  await login(page);
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await page.getByRole('button', { name: 'Attendance for Fictional Clay Class at 16:00', exact: true }).click();
}
const revision = (page: Page) => page.evaluate(() => window.__coachFixture.classes[0].attendance_revision);

test('S-19 offline: Save is refused, marks stay as an unsent draft, no success text; reconnect asks to review and sends nothing', async ({ page, context }) => {
  await openAttendance(page);
  await page.getByRole('button', { name: 'Mark all present', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('Device draft saved');
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event('offline')));
  await page.getByRole('button', { name: 'Save attendance to class', exact: true }).click();
  await expect(page.getByText(/offline/i).first()).toBeVisible();
  await expect(page.getByText('Attendance saved to class')).toHaveCount(0);
  await snap(page, 'S-19-offline-draft', page.getByText(/offline/i).first());
  expect(await revision(page)).toBe(0);
  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByTestId('action-feedback').getByText(/Review your unsent attendance/i)).toBeVisible();
  expect(await revision(page)).toBe(0); // reconnecting never sends silently
});
