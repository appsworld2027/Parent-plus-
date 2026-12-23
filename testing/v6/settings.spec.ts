// V6-SCR-49, route `settings`, beside the locked prototype, and its behaviour (V6-ACT-57 sign out).
// V6 draws the rows as plain lines; three of them also open what the product needs behind them (05-DECISIONS section 3), so those three are buttons.
import { expect, test, type Page } from '@playwright/test';
import { SUBJECTS, button, fits, openMenu, openToday, same, type Data, type Subject } from './w6-support';

const OPENS = /^(Notifications: class reminders|Support: message us|Privacy: parents only see what you approve)$/;
const open = async (page: Page, who: Subject = SUBJECTS[0], data: Data = {}) => { await openToday(page, who, data); await openMenu(page); await button(page, /Settings/).click(); await expect(page.getByTestId('v6-settings')).toBeVisible(); };
const heading = (page: Page, name: string) => page.getByTestId('v6-settings').getByRole('heading', { name, exact: true });

for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await open(page, who); await same(page, browser, info, 'settings', who, { opens: OPENS });
});
test('reminders, support and privacy open, and Back returns to Settings', async ({ page }) => {
  await open(page);
  await button(page, 'Notifications: class reminders').click(); await expect(heading(page, 'Notifications')).toBeVisible(); await expect(page.getByRole('switch').first()).toBeVisible();
  await button(page, 'Back').click();
  await button(page, 'Support: message us').click(); await expect(heading(page, 'Support')).toBeVisible();
  await button(page, 'Back').click();
  await button(page, 'Privacy: parents only see what you approve').click();
  await expect(page.getByRole('heading', { name: 'Change password' })).toBeVisible(); await expect(page.getByRole('heading', { name: 'Sign out of all devices' })).toBeVisible();
  await button(page, 'Back').first().click(); await expect(heading(page, 'Settings')).toBeVisible();
});
test('Sign out ends the session once', async ({ page }) => {
  await open(page); await button(page, 'Sign out').dblclick();
  await expect(button(page, 'I already have an account')).toBeVisible();
});
test('an unsent note is not thrown away without asking', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { for (const s of [sessionStorage, localStorage]) for (const k of ['parentplus.coach.attendance-draft.v1', 'parentplus.coach.observation-draft.v1']) s.setItem(k, 'unreadable'); });
  await button(page, 'Sign out').click(); await expect(page.getByTestId('v6-sheet')).toBeVisible();
  await button(page, 'Stay signed in').click(); await expect(page.getByTestId('v6-settings')).toBeVisible();
  await button(page, 'Sign out').click(); await button(page, 'Remove drafts and sign out').click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible(); // signed out, and told that the damaged draft itself could not be cleared
});
for (const [size, width] of [['S', 320], ['L', 320], ['L', 430]] as const) test(`${size} text fits a ${width}-wide phone`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[3], { size }); await fits(page, 'settings');
});
