// Q25 (Q18 lane B3): owner menu entries vs their v4 prototype views, real preview + parentplus-dev.
// Read-only: signs in an existing fictional owner and only opens screens. Needs Q25_OWNER_EMAIL and Q25_PW
// (never committed); skipped without them. Oracle: coach-plus-prototype-v4.html V.paths, V.cards, V.classpage, V.feetypes.
import { expect, test, type Page } from '@playwright/test';

const email = process.env.Q25_OWNER_EMAIL;
const password = process.env.Q25_PW;

async function signIn(page: Page) {
  await page.goto('/');
  await page.getByLabel('Email address').fill(email!);
  await page.getByLabel('Password', { exact: true }).fill(password!);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('☰', { exact: true }).first()).toBeVisible({ timeout: 30_000 });
}
async function openRow(page: Page, title: string) {
  await page.getByText('☰', { exact: true }).first().click();
  await page.getByText(title, { exact: true }).first().click();
}

test.describe('Q25 menu v4 views', () => {
  test.beforeEach(() => {
    if (!email || !password) throw new Error('BLOCKED precondition: Q25_OWNER_EMAIL / Q25_PW not set');
  });

  test('Q25-MENU-01 My Class Page opens its own view (QA-DEF-902 part fixed)', async ({ page }) => {
    await signIn(page);
    await openRow(page, 'My Class Page');
    await expect(page.getByText('Your own page for WhatsApp. It is not a public directory.')).toBeVisible();
  });

  for (const [row, heading] of [['My Teaching Path', 'My Teaching Path'], ['Child cards', 'child cards'], ['Packs, terms, camps', 'Packs, terms and camps']] as const) {
    test(`QA-DEF-902 ${row} opens its v4 view, not a general tab`, async ({ page }) => {
      test.fail(true, 'QA-DEF-902: still opens Students or Fees at 605aba0f');
      await signIn(page);
      await openRow(page, row);
      await expect(page.getByRole('tab', { selected: true })).toHaveCount(0, { timeout: 5_000 });
      await expect(page.getByText(new RegExp(heading, 'i')).first()).toBeVisible({ timeout: 5_000 });
    });
  }

  test('Q25-MENU-02 Not built yet rows are honest pages with a way back', async ({ page }) => {
    await signIn(page);
    for (const row of ['All coach journeys', 'Waitlist and seats', 'Activity history']) {
      await openRow(page, row);
      await expect(page.getByText('Not built yet').first()).toBeVisible();
      await page.getByText('Back to the menu').click();
    }
  });
});
