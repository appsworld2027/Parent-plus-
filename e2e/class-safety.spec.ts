// Browser tests for docs/product/quick-start-safety-card/ACCEPTANCE.md (SC-01..03). Fictional data.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';
import { istSafeNow } from './support/time';

async function openAttendance(page: Page, fixture: { note: string; saves: string[]; failLoad?: boolean }) {
  await page.clock.install({ time: istSafeNow() }); // the class is "today": one IST day for the whole test, also when the run crosses midnight in India
  await page.addInitScript(f => { (window as any).__safetyFixture = f; }, fixture);
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await page.getByRole('button', { name: /^Attendance for Fictional Clay Class/ }).click();
  await expect(page.getByText(/marked$/)).toBeVisible();
}
test('SC-01 a child with a safety note appears on the card at attendance, marked private to the coach', async ({ page }) => {
  await openAttendance(page, { note: 'Peanut allergy. Inhaler in blue bag.', saves: [] });
  await expect(page.getByText('Safety notes for this class (private to you)')).toBeVisible();
  await expect(page.getByText('Fictional Ria: Peanut allergy. Inhaler in blue bag.')).toBeVisible();
});
test('SC-02 no note, no card', async ({ page }) => {
  await openAttendance(page, { note: '', saves: [] });
  await expect(page.getByText('Safety notes for this class')).toHaveCount(0);
  await expect(page.getByText('Safety notes could not load')).toHaveCount(0);
});
test('SC-03 a failed load warns the coach and never reads as "no notes"', async ({ page }) => {
  await openAttendance(page, { note: '', saves: [], failLoad: true });
  await expect(page.getByText(/Safety notes could not load\. Check allergies and health needs yourself/)).toBeVisible();
});
