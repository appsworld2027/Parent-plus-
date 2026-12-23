// V6-SCR-49, route `settings`, beside the locked prototype, and its behaviour (V6-ACT-57 sign out).
// V6 draws the rows as plain lines; three of them also open what the product needs behind them (05-DECISIONS section 3), so those three are buttons.
import { expect, test, type Page } from '@playwright/test';
import { SUBJECTS, button, calls, fits, openMenu, openToday, same, type Data, type Subject } from './w6-support';

const OPENS = /^(Notifications: class reminders|Support: message us|Privacy: parents only see what you approve)$/;
const open = async (page: Page, who: Subject = SUBJECTS[0], data: Data = {}) => { await openToday(page, who, data); await openMenu(page); await button(page, /Settings/).click(); await expect(page.getByTestId('v6-settings')).toBeVisible(); };
const heading = (page: Page, name: string) => page.getByTestId('v6-settings').getByRole('heading', { name, exact: true });

for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await open(page, who); await expect(page.getByTestId('v6-found')).toBeVisible();
  await page.evaluate(() => document.querySelector('[data-testid=v6-found]')!.remove()); // the one row V6 does not draw (P280 finding 7); without it everything is where V6 has it
  await same(page, browser, info, 'settings', who, { opens: OPENS });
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
// P280 finding 7, ruling P125 23 Dec 2026: V6 draws no way to be found, and its search shows only academies that chose it. Off unless the owner says so.
const ACADEMY = { id: 'academy-test', name: 'Fictional Test Academy', timezone: 'Asia/Kolkata', currency: 'INR', discoverable: false, area: null };
const FOUND = /^Let coaches find my academy/, set = async (page: Page) => (await calls(page)).filter(c => c[0] === 'academy_set_discovery').map(c => c[1]);
const answer = (page: Page, over: object) => page.evaluate(o => { const d = (window as any).__data; d.rpcs.academy_set_discovery = true; d.tables.academies = [{ ...d.tables.academies[0], ...o }]; }, over);
test('Let coaches find my academy: off at first; it needs an area, is saved, and can be stopped', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { academies: [ACADEMY] } }); const row = page.getByTestId('v6-found'); await expect(row).toContainText('Off'); expect(await set(page)).toEqual([]);
  await button(page, FOUND).click(); const go = button(page, 'Let coaches find it'); await expect(page.getByTestId('v6-sheet')).toContainText('see its name and area and can ask to join. You decide who joins.'); await expect(go).toBeDisabled();
  await page.getByLabel('Your area', { exact: true }).fill('I'); await expect(go).toBeDisabled(); await page.getByLabel('Your area', { exact: true }).fill(' Indiranagar '); await answer(page, { discoverable: true, area: 'Indiranagar' }); await go.click();
  await expect(row).toContainText('On'); expect(await set(page)).toEqual([{ p_discoverable: true, p_area: 'Indiranagar' }]);
  await button(page, FOUND).click(); await answer(page, { discoverable: false }); await button(page, 'Stop showing it').click(); await expect(row).toContainText('Off'); expect((await set(page)).at(-1)).toEqual({ p_discoverable: false, p_area: null });
});
test('Let coaches find my academy: Not now changes nothing; a failure is said and the row stays as it was', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { academies: [ACADEMY] }, rpcs: { academy_set_discovery: { fail: 500 } } });
  await button(page, FOUND).click(); await button(page, 'Not now').click(); expect(await set(page)).toEqual([]);
  await button(page, FOUND).click(); await page.getByLabel('Your area', { exact: true }).fill('Indiranagar'); await button(page, 'Let coaches find it').click(); await expect(page.getByTestId('v6-sheet').getByText('This was not saved. Check your connection and try again.', { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-found')).toContainText('Off');
});
for (const role of ['admin', 'coach'] as const) test(`only the owner decides whether the academy is found, ${role}`, async ({ page }) => { await open(page, SUBJECTS[0], { role }); await expect(button(page, 'Sign out')).toBeVisible(); await expect(page.getByTestId('v6-found')).toHaveCount(0); });
