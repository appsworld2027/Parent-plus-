// The shell with V6 on: a coach with an academy reaches every tab and the menu from V6 Today, whether V6 has that screen yet or the earlier one
// still stands in (V6-R-01), and comes back to Today each time. It stays true as lanes ship their screens.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';

const bar = (page: Page) => page.getByTestId('v6-bottombar'), today = (page: Page) => page.getByTestId('v6-today'), earlier = (page: Page) => page.getByTestId('workspace-scroll');
/** The tab the earlier app marks when it stands in for a V6 route. */
const STANDS_IN: Record<string, string> = { Classes: 'Schedule', Students: 'Students', Feedback: 'Collect Feedback' };
async function home(page: Page) {
  if (await earlier(page).isVisible()) await page.getByRole('tab', { name: 'Today', exact: true }).click();
  else if (await bar(page).isVisible()) await bar(page).getByRole('button', { name: 'Home', exact: true }).click();
  else await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(today(page)).toBeVisible();
}
test('signed in with V6 on: every tab and the menu open from Today and lead back, with no page error', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await backend(page, { academy: true, readyClass: true });
  await page.goto('/'); await page.getByRole('button', { name: 'I already have an account', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(today(page)).toBeVisible();
  expect((await bar(page).getByRole('button').allInnerTexts()).map(t => t.trim().split('\n').pop())).toEqual(['Home', 'Classes', 'Record', 'Students', 'Feedback']);
  for (const [tab, old] of Object.entries(STANDS_IN)) {
    await bar(page).getByRole('button', { name: tab, exact: true }).click();
    await expect(page.getByTestId(`v6-${tab.toLowerCase()}`).or(earlier(page))).toBeVisible();
    if (await earlier(page).isVisible()) await expect(page.getByRole('tab', { name: old, exact: true })).toHaveAttribute('aria-current', 'page');
    await home(page);
  }
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page.getByTestId('v6-menu').or(earlier(page))).toBeVisible();
  // Fees has no V6 tab: it is in the menu, and until then on the earlier app's own bar.
  if (await earlier(page).isVisible()) { await page.getByRole('tab', { name: 'Fees', exact: true }).click(); await expect(page.getByTestId('v6-fees').or(page.getByRole('tab', { name: 'Fees', exact: true, selected: true }))).toBeVisible(); }
  await home(page);
  expect(errors).toEqual([]);
});
