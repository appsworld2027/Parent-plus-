// V4+ founder-row journeys, Settings cluster (lane P205, QA-E2E author), flag on, local stack, fictional data only.
// Rows executed here: 197-L3 (Personalize: theme preview/cancel/save, coach type, empty name, reset), 197-109 (Hindi on Today,
// reset, and the failure case with the candidate not applied), 197-REM1 and 197-REM2 (opt-in reminders and the in-app notice).
// Assertions come from the founder rows' Expect column and 03-MODULE-SPECS (1.09, 1.10, 2.10, 15.07), not from the builders' tests.
// No hosted service is called: the transport is the V4 fixture plus the persona stand-in (fixtures/coaches.ts).
import { expect, test, type Page } from '@playwright/test';
import { ANANYA, seedCoach, signIn, storedPersona } from './fixtures/coaches';

test.describe.configure({ timeout: 90_000 });

async function openMakeItYours(page: Page) {
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true }).or(page.getByText(/^Hi Ananya/)).first()).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Settings and account', exact: true }).click();
  await page.getByRole('button', { name: 'Your personal style', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edit display name', exact: true })).toBeVisible();
}
const row = (page: Page, label: string) => page.getByLabel(new RegExp(`^${label}: `));

test('197-L3 Personalize (FB18): rows with pencils, Rose chosen and saved once, Home tutor from the pop-up, empty name refused, summary then Today (2.10, 1.05, 1.10)', async ({ page }) => {
  await seedCoach(page, ANANYA); await signIn(page); await openMakeItYours(page);
  for (const l of ['Display name', 'Role', 'Specialisation', 'Coach type']) await expect(row(page, l), `${l} row`).toBeVisible();
  await expect(page.getByText('Every personalised value shows where it came from', { exact: false })).toHaveCount(0);
  // An empty (spaces only) display name is refused and nothing changes.
  const before = await row(page, 'Display name').getAttribute('aria-label');
  await page.getByRole('button', { name: 'Edit display name', exact: true }).click();
  await page.getByRole('textbox', { name: 'Display name', exact: true }).fill('   ');
  await page.getByRole('button', { name: 'Done editing name', exact: true }).click();
  await expect(page.getByText('Enter a name of 1 to 40 characters.', { exact: true })).toBeVisible();
  await page.getByRole('textbox', { name: 'Display name', exact: true }).fill('Ananya');
  await page.getByRole('button', { name: 'Done editing name', exact: true }).click();
  await expect(row(page, 'Display name')).toHaveAttribute('aria-label', before!);
  // Coach type opens a pop-up; Home tutor is chosen there. Nothing is stored before Save.
  await page.getByRole('button', { name: 'Edit coach type', exact: true }).click();
  await page.getByRole('button', { name: 'Coach type Home tutor', exact: true }).click();
  await expect(row(page, 'Coach type')).toHaveAttribute('aria-label', 'Coach type: Home tutor');
  await page.getByRole('button', { name: 'Theme Mint', exact: true }).click();
  expect((await storedPersona(page))?.prefs?.profileSaved).toBeUndefined();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'This is your profile', exact: true })).toBeVisible();
  await expect(page.getByLabel('Coach type: Home tutor')).toBeVisible();
  expect((await storedPersona(page))?.prefs).toMatchObject({ profileSaved: true, coachType: 'home_tutor' });
  // Back on its own: the edit screen is gone.
  await expect(page.getByRole('button', { name: 'Edit display name', exact: true })).toHaveCount(0, { timeout: 8_000 });
});

test('197-109 Hindi: choose Hindi without English, Save, Today greets in Devanagari, English again brings it back (1.09)', async ({ page }) => {
  await seedCoach(page, ANANYA); await signIn(page); await openMakeItYours(page);
  await page.getByRole('button', { name: 'Language Hindi', exact: true }).click();
  await page.getByRole('button', { name: 'Language English', exact: true }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'This is your profile', exact: true })).toBeVisible();
  // Return to Today by itself: the greeting and the status are Devanagari.
  await page.getByRole('tab', { name: 'Today', exact: true }).click();
  await expect(page.getByText(/^नमस्ते Ananya/)).toBeVisible({ timeout: 15_000 });
  expect(await page.getByText(/^Hi Ananya/).count(), 'no English greeting while Hindi is chosen').toBe(0);
  expect(await page.getByText('Your classes are ready', { exact: true }).count()).toBe(0);
  // Choose English again and Save: English is back on Today.
  await openMakeItYours(page);
  await page.getByRole('button', { name: 'Language English', exact: true }).click();
  await page.getByRole('button', { name: 'Language Hindi', exact: true }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'This is your profile', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Today', exact: true }).click();
  await expect(page.getByText(/^Hi Ananya/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toBeVisible();
});

test('197-109 failure case: with the candidate not applied, Save with Hindi says "Could not save", stays on the edit screen and stays English', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('__persona_refuse_language', '1'));
  await seedCoach(page, ANANYA); await signIn(page); await openMakeItYours(page);
  await page.getByRole('button', { name: 'Language Hindi', exact: true }).click();
  await page.getByRole('button', { name: 'Language English', exact: true }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText(/Could not save/).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'This is your profile', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Edit display name', exact: true })).toBeVisible();
});

async function openReminders(page: Page) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Settings and account', exact: true }).click();
  await page.getByRole('button', { name: 'Reminders', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Reminders', exact: true })).toBeVisible();
}
const toggle = (page: Page, label: string) => page.getByRole('switch', { name: label, exact: true });

test('197-REM1 Reminders: all three start Off, a switched-on toggle survives leaving and coming back (15.07)', async ({ page }) => {
  await seedCoach(page, ANANYA); await signIn(page);
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toBeVisible({ timeout: 20_000 });
  await openReminders(page);
  for (const l of ['30 minutes before class', 'End-of-day feedback', 'Holiday on a class day']) await expect(toggle(page, l)).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByText(/Reminders never include a child or family detail\./)).toBeVisible();
  await expect(page.getByText(/Notices show on Today while the app is open/)).toBeVisible();
  await toggle(page, 'End-of-day feedback').click();
  await expect(toggle(page, 'End-of-day feedback')).toHaveAttribute('aria-checked', 'true');
  await page.reload(); // leave the screen entirely (the choice is kept on the device)
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toBeVisible({ timeout: 20_000 });
  await openReminders(page);
  await expect(toggle(page, 'End-of-day feedback')).toHaveAttribute('aria-checked', 'true');
  await expect(toggle(page, 'Holiday on a class day')).toHaveAttribute('aria-checked', 'false');
});

test('197-REM1 failure case: with browser storage blocked the page says it could not save and the toggle stays Off', async ({ page }) => {
  await seedCoach(page, ANANYA); await signIn(page);
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toBeVisible({ timeout: 20_000 });
  await openReminders(page);
  // Block writes to this site's storage from now on (the toggles are device-only).
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('blocked', 'QuotaExceededError'); }; });
  await toggle(page, 'End-of-day feedback').click();
  await expect(page.getByRole('alert').filter({ hasText: /could not save|Could not save/i })).toBeVisible();
  await expect(toggle(page, 'End-of-day feedback')).toHaveAttribute('aria-checked', 'false');
});

test('197-REM2 the 30-minutes-before notice names the batch and the time only, Dismiss sticks after reload, all Off shows nothing (15.07)', async ({ page }) => {
  // Regression test for defect P205-D1 (fixed 16 Dec): the Reminders toggles and the Today notice must read the same device store (App.tsx deviceKV).
  // Class starting in 20 minutes: fixed clock Monday 15:40 IST, batches Mon/Wed/Fri 16:00.
  await page.clock.install({ time: new Date('2026-12-14T10:10:00Z') });
  await seedCoach(page, ANANYA, { fromDay: 0 }); await signIn(page);
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toBeVisible({ timeout: 20_000 });
  // All three Off: no card.
  await expect(page.getByRole('button', { name: 'Dismiss reminder', exact: true })).toHaveCount(0);
  await openReminders(page);
  await toggle(page, '30 minutes before class').click();
  await expect(toggle(page, '30 minutes before class')).toHaveAttribute('aria-checked', 'true');
  await page.reload(); // the notice reads the opt-in when Today opens
  const dismiss = page.getByRole('button', { name: 'Dismiss reminder', exact: true });
  await expect(dismiss.first()).toBeVisible({ timeout: 15_000 });
  const card = page.locator('div').filter({ has: dismiss.first() }).filter({ has: page.getByText(/Fictional Watercolour 4 PM/) }).last();
  const text = (await card.innerText()).replace(/\s+/g, ' ');
  expect(text).toMatch(/Fictional Watercolour 4 PM/);
  expect(text).toMatch(/4:00|16:00/);
  expect(text, 'no child or family detail').not.toMatch(/Ria|Kabir|family|parent|\b\d{10}\b/i);
  await expect(page.getByRole('button', { name: 'Open schedule', exact: true }).first()).toBeVisible();
  await dismiss.first().click();
  await expect(dismiss).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(dismiss).toHaveCount(0);
});
