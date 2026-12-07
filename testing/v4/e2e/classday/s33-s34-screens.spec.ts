// S-33 "I cannot teach today" and S-34 class cancelled: app screens for the G4 prototype comparison (README in the V4 run folder).
// Each journey asserts the prototype v4 wording before it captures; SCREENS=1 writes the PNGs. Fictional data; fixture backend.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../../e2e/support/backend';
import { snap } from './screens';

async function signIn(page: Page) {
  await page.addInitScript(() => { (window as any).__announceFixture = { posts: [], fails: 0 }; });
  await backend(page, { academy: true, readyClass: true }); await login(page);
}

test('S-33 screens: the unwell card, then "Today is cancelled" with each notice left to the coach', async ({ page }) => {
  const dayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  await page.clock.setFixedTime(new Date(`${dayIst}T00:30:00+05:30`)); // before the fixture class, so it is still left today
  await signIn(page);
  await page.getByRole('button', { name: 'I cannot teach today', exact: true }).click();
  const card = page.getByTestId('unwell-card');
  await expect(card.getByRole('heading', { name: 'I cannot teach today', exact: true })).toBeVisible();
  await expect(page.getByTestId('unwell-preview')).toContainText('1 class will be cancelled. No message goes out until you send it.');
  await snap(page, 'S-33-unwell', card);
  await page.getByRole('button', { name: 'Cancel today’s classes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Today is cancelled', exact: true })).toBeVisible();
  await expect(page.getByText('Send each notice yourself.')).toBeVisible();
  const send = page.getByRole('button', { name: /^Send notice to .+ families$/ }).first();
  await expect(send).toBeVisible();
  await snap(page, 'S-33-cancelled', send); // focus the send button so the heading, the notice text and the button are all on screen
});

test('S-34 screen: class Cancelled with the reason and "Families have not been told about this change."', async ({ page }) => {
  await signIn(page);
  await page.evaluate(() => { const c = (window as any).__coachFixture.classes[0]; c.starts_at = '2099-01-03T11:30:00.000Z'; c.ends_at = '2099-01-03T12:30:00.000Z'; });
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await page.getByRole('button', { name: 'Jump to a date', exact: true }).click();
  await page.getByLabel('Class date (YYYY-MM-DD)').fill('2099-01-03'); await page.getByRole('button', { name: 'Show date', exact: true }).click();
  await page.getByRole('button', { name: /^Cancel class Fictional Clay Class at/ }).click();
  await page.getByLabel('Reason for cancelling (families will see it)').fill('Heavy rain');
  await page.getByRole('button', { name: 'Confirm cancel class', exact: true }).click();
  await expect(page.getByText('Cancelled: Heavy rain')).toBeVisible();
  const note = page.getByText('Families have not been told about this change.');
  await expect(note).toBeVisible();
  await expect(page.getByRole('button', { name: /^Send notice to \d+ famil/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Restore class Fictional Clay Class at/ })).toBeVisible();
  await snap(page, 'S-34-class-cancelled', note);
});
