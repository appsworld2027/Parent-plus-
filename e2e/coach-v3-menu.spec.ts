import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';
// Coach Plus V3 Menu and the Signed in toast. Oracle: prototype V.more ("Menu", "New in v3"), docs/product/coach-v3-menu-toast.
test.use({ viewport: { width: 390, height: 844 } });
async function menu(page: Page) {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible();
}
const row = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const OWNER = ['Reports', 'Messages and announcements', 'Updates', 'Trials', 'Batches', 'Profile', 'Staff and roles', 'Support and safety', 'Settings and account', 'Activity history'];
const NEW = ['All coach journeys', 'My Teaching Path', 'Child cards', 'My Class Page', 'Waitlist and seats', 'My Week', 'Packs, terms, camps', 'Quick start'];

test('MENU-01 the Menu is a row list in V3 order, with New in v3 above it, and no old Setup & support content on the root', async ({ page }) => {
  await menu(page);
  for (const name of [...NEW, ...OWNER]) await expect(row(page, name)).toBeVisible();
  const ys = async (names: string[]) => Promise.all(names.map(async n => (await row(page, n).boundingBox())!.y));
  for (const list of [NEW, OWNER]) { const y = await ys(list); expect(y).toEqual([...y].sort((a, b) => a - b)); }
  expect((await row(page, NEW[0]).boundingBox())!.y).toBeLessThan((await row(page, OWNER[0]).boundingBox())!.y);
  await expect(page.getByText('Setup & support')).toHaveCount(0);
  for (const gone of ['Connection status', 'Prepare diagnostic report', 'Run safe error check', 'Mark this day as a holiday']) await expect(page.getByText(gone, { exact: true })).toHaveCount(0);
  await expect(page.getByText('Report a problem', { exact: true })).toHaveCount(0);
  // FB16 (founder, 17 Dec 2026): one plain Sign out at the foot of the menu, under Account; it is a control, not one of the V3 rows.
  await expect(row(page, 'Sign out')).toHaveCount(1);
});
test('MENU-02 rows open their existing screens', async ({ page }) => {
  await menu(page);
  await row(page, 'Profile').click();
  await expect(page.getByRole('heading', { name: 'Provider profile', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await row(page, 'My Class Page').click(); // FB16-D4: the listing is merged into My Class Page
  await expect(page.getByRole('heading', { name: 'My Class Page', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await row(page, 'Batches').click();
  await expect(page.getByRole('tab', { name: 'Students', exact: true })).toHaveAttribute('aria-current', 'page');
});
// QA-DEF-902 / QA-DEF-2208 / QA-DEF-2506 (P104): Updates, My Teaching Path and Quick start open their own v4 pages (V.updates, V.paths, V.quick), never a tab.
test('MENU-07 Updates, My Teaching Path and Quick start open their v4 pages with a way back', async ({ page }) => {
  await menu(page);
  for (const [name, heading] of [['Updates', 'Updates'], ['My Teaching Path', 'My Teaching Path'], ['Quick start', 'Start with one class']] as const) {
    await row(page, name).click();
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    await expect(page.locator('[role="tab"][aria-current="page"]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Go back', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible();
  }
});
test('MENU-03 Reports, Staff and roles, Trials and My Week open a page with a way back to the Menu', async ({ page }) => {
  await menu(page);
  for (const [name, text] of [['Reports', 'Reports'], ['Staff and roles', 'Staff and roles'], ['Trials', 'Trials'], ['My Week', 'My Week']] as const) {
    await row(page, name).click();
    await expect(page.getByRole('heading', { name: text, exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Go back', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible();
  }
});
test('MENU-04 a row with no screen yet says Not built yet and is never a dead tap', async ({ page }) => {
  await menu(page);
  for (const name of ['Activity history', 'All coach journeys', 'Waitlist and seats']) {
    await row(page, name).click();
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await expect(page.getByText('Not built yet', { exact: true })).toBeVisible();
    await row(page, 'Back to the menu').click();
    await expect(page.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible();
  }
});
// QA-DEF-2907 (P104): v4 V.support is the case list, "Open a case" and a safeguarding note; developer diagnostics are a dev-only route (?devtools=1).
test('MENU-05 Support and safety shows the case list, Open a case, the safeguarding note and the font licence, not developer diagnostics', async ({ page }) => {
  await menu(page);
  await row(page, 'Support and safety').click();
  await expect(page.getByRole('heading', { name: 'Support and safety', exact: true })).toBeVisible();
  await expect(page.getByText('Not an emergency service. In immediate danger, call 112.', { exact: true })).toBeVisible();
  await expect(row(page, 'Open a case')).toBeVisible();
  await expect(page.getByText(/^Safeguarding:/)).toBeVisible();
  for (const gone of ['Connection status', 'Development checks', 'Prepare diagnostic report', 'Run safe error check', 'Add case']) await expect(page.getByText(gone, { exact: true })).toHaveCount(0);
  await expect(page.getByText(/coding partner/i)).toHaveCount(0);
  await expect(page.getByText(/Bricolage|licen[sc]e/i).first()).toBeVisible();
});
test('MENU-06 Settings and holidays are under Settings and account; Sign out is only in the menu', async ({ page }) => {
  await menu(page);
  await row(page, 'Settings and account').click();
  await expect(page.getByRole('heading', { name: 'Settings and account', exact: true })).toBeVisible();
  await expect(row(page, 'Settings')).toBeVisible();
  await expect(row(page, 'Sign out')).toHaveCount(0); // founder 17 Dec: one Sign out, at the foot of the menu
  await expect(page.getByText('Holidays', { exact: false }).first()).toBeVisible();
  await row(page, 'Settings').click();
  await expect(page.getByRole('heading', { name: /settings/i }).first()).toBeVisible();
});
test('MENU-07 the Signed in toast goes away by itself', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  const toast = page.getByTestId('action-feedback').filter({ hasText: 'Signed in' });
  await expect(toast).toBeVisible({ timeout: 15000 });
  await expect(toast).toHaveCount(0, { timeout: 9000 });
});
// QA-DEF-2208 (P104): Today "Speak feedback" opens the v4 Speak screen (V.speak), not the typed Post form.
test('TODAY-SPEAK Speak feedback on Today opens the Speak screen', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Speak feedback', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Speak feedback', exact: true })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('heading', { name: 'Post update', exact: true })).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Collect Feedback', exact: true })).not.toHaveAttribute('aria-current', 'page');
});
