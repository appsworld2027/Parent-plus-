// S-34 browser leg (CP-D8). Prototype v4 view `class`: after cancel the note "Families have not been told about this change." and
// a button "Send notice to N families"; after sending "In-app notice queued once for connected guardians"; restore says
// "Restored. No duplicate class was created." Fictional data; fixture backend.
import { expect, type Page } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { blockedPage } from './_blocked-page';
import { test } from '@playwright/test';

async function openClass(page: Page) {
  await page.addInitScript(() => { (window as any).__announceFixture = { posts: [], fails: 0 }; });
  await backend(page, { academy: true, readyClass: true }); await login(page);
  // One class on a fixed future Saturday (Sat 5 pm India time is 11:30 UTC) so it is always upcoming.
  await page.evaluate(() => { const c = (window as any).__coachFixture.classes[0]; c.starts_at = '2099-01-03T11:30:00.000Z'; c.ends_at = '2099-01-03T12:30:00.000Z'; });
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await page.getByRole('button', { name: 'Jump to a date', exact: true }).click();
  await page.getByLabel('Class date (YYYY-MM-DD)').fill('2099-01-03'); await page.getByRole('button', { name: 'Show date', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Edit class Fictional Clay Class at/ })).toBeVisible();
}
async function cancelForRain(page: Page) {
  await page.getByRole('button', { name: /^Cancel class Fictional Clay Class at/ }).click();
  await page.getByLabel('Reason for cancelling (families will see it)').fill('Heavy rain');
  await page.getByRole('button', { name: 'Confirm cancel class', exact: true }).click();
  await expect(page.getByText('Cancelled: Heavy rain')).toBeVisible();
}
const posts = (page: Page) => page.evaluate(() => (window as any).__announceFixture.posts as string[]);
const classes = (page: Page) => page.evaluate(() => (window as any).__coachFixture.classes.map((c: any) => ({ id: c.id, status: c.status, reason: c.cancel_reason ?? null })));

test('S-34 T1 cancelling for heavy rain shows status Cancelled with the reason and stores it', async ({ page }) => {
  await openClass(page); await cancelForRain(page);
  const list = await classes(page);
  expect(list).toHaveLength(1);
  expect(list[0]).toMatchObject({ status: 'cancelled', reason: 'Heavy rain' });
});
blockedPage('P42', 'S-34 T2 after the cancel the class page says "Families have not been told about this change." until the coach sends the notice', 'V1', async page => {
  await openClass(page); await cancelForRain(page);
  await expect(page.getByText('Families have not been told about this change.')).toBeVisible({ timeout: 3000 });
});
blockedPage('P42', 'S-34 T3 nothing is sent at cancel time; one tap on "Send notice" sends one in-app notice and a second tap sends none', 'V1', async page => {
  await openClass(page); await cancelForRain(page);
  expect(await posts(page), 'a family notice was posted at the moment of cancelling').toHaveLength(0);
  const send = page.getByRole('button', { name: /^Send notice to \d+ famil/ });
  await send.click({ timeout: 3000 });
  expect(await posts(page)).toHaveLength(1);
  await send.click({ timeout: 3000 }).catch(() => undefined);
  expect(await posts(page)).toHaveLength(1);
});
test('S-34 T4 restoring the cancelled class leaves one class, status Scheduled, no reason', async ({ page }) => {
  await openClass(page); await cancelForRain(page);
  await page.getByRole('button', { name: /^Restore class Fictional Clay Class at/ }).click();
  await expect(page.getByText('Cancelled: Heavy rain')).toHaveCount(0);
  const list = await classes(page);
  expect(list).toHaveLength(1);
  expect(list[0]).toMatchObject({ status: 'scheduled', reason: null });
});
test('S-34 T5 the notice is in the app only: no WhatsApp wording or link appears on the class page after a cancel', async ({ page }) => {
  await openClass(page); await cancelForRain(page);
  expect(await page.locator('body').innerText()).not.toMatch(/whatsapp/i);
  expect(await page.locator('a[href*="wa.me"], a[href*="whatsapp"]').count()).toBe(0);
});
test('S-34 T6 a failed cancel leaves the class Scheduled, tells nothing to families and keeps the reason typed', async ({ page }) => {
  await openClass(page);
  await page.getByRole('button', { name: /^Cancel class Fictional Clay Class at/ }).click();
  await page.getByLabel('Reason for cancelling (families will see it)').fill('Heavy rain');
  await page.evaluate(() => { (window as any).__failRpc = ['cancel_class']; });
  await page.getByRole('button', { name: 'Confirm cancel class', exact: true }).click();
  await expect(page.getByRole('alert').first()).toContainText('was not cancelled');
  expect((await classes(page))[0].status).toBe('scheduled');
  expect(await posts(page)).toHaveLength(0);
  await expect(page.getByLabel('Reason for cancelling (families will see it)')).toHaveValue('Heavy rain');
});
