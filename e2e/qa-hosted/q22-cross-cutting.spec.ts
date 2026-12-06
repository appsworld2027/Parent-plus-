// Q22 Lane D cross-cutting QA (6 Dec 2026, target 605aba0f): defects found hands-on against the
// preview with real run-scoped accounts, pinned here with the in-browser fixture transport so the
// check runs on every merge without backend writes. Read-only. Known defects use test.fail with the
// QA-DEF id in the title: when a defect is fixed the test turns red, then remove test.fail.
// Evidence: testing/2026-12-06/Q18-D/ (DEFECTS.md, screenshots).
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { backend, login } from '../support/backend';

async function coachHome(page: Page) {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 20000 });
}
const menuButton = (page: Page) => page.getByRole('banner').or(page.locator('body')).getByRole('button', { name: /^(Menu|Open support and diagnostics)$/ }).first();

test.describe('Q22 cross-cutting defects', () => {
  test('QA-DEF-2203 Space activates a bottom tab (ARIA tab pattern, WCAG 2.1.1)', async ({ page }) => {
    test.fail(!process.env.Q22_NOFAIL, 'QA-DEF-2203 open: Space does nothing on tabs and radios; only Enter works');
    await coachHome(page);
    await page.getByRole('tab', { name: 'Fees', exact: true }).focus();
    await page.keyboard.press('Space');
    await expect(page.getByRole('tab', { name: 'Fees', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 4000 });
  });

  test('QA-DEF-2206 Enter in the password field submits sign-in (v4: Enter presses the primary action)', async ({ page }) => {
    test.fail(!process.env.Q22_NOFAIL, 'QA-DEF-2206 open: Enter in Password does not sign in');
    await backend(page, { academy: true, readyClass: true }); await page.goto('/');
    await page.getByRole('textbox', { name: 'Email address' }).fill('coach@example.test');
    await page.getByLabel('Password', { exact: true }).fill('fictional-password');
    await page.getByLabel('Password', { exact: true }).press('Enter');
    await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 10000 });
  });

  test('QA-DEF-2202 header menu button is named "Menu" (v4 aria-label), not "Open support and diagnostics"', async ({ page }) => {
    test.fail(!process.env.Q22_NOFAIL, 'QA-DEF-2202 open: the ☰ button that opens the Menu is announced as support and diagnostics');
    await coachHome(page);
    await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeVisible({ timeout: 5000 });
  });

  test('QA-DEF-2207 forgot-password copy has no "coding partner" wording', async ({ page }) => {
    test.fail(!process.env.Q22_NOFAIL, 'QA-DEF-2207 open: "Never share it with your coding partner."');
    await backend(page, {}); await page.goto('/');
    await page.getByRole('button', { name: 'Forgot password?' }).click();
    await expect(page.getByRole('button', { name: 'Send recovery email' })).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/coding partner/i)).toHaveCount(0);
  });

  test('QA-DEF-2205 Staff role radios carry aria-checked (axe aria-required-attr)', async ({ page }) => {
    test.fail(!process.env.Q22_NOFAIL, 'QA-DEF-2205 open: role="radio" without aria-checked on Staff and roles');
    await coachHome(page);
    await menuButton(page).click();
    await page.getByRole('button', { name: 'Staff and roles', exact: true }).click();
    await expect(page.getByText('Staff and roles').first()).toBeVisible({ timeout: 10000 });
    const radios = await page.getByRole('radio', { name: /^Role / }).count();
    expect(radios, 'Fixture transport renders no staff invite form; real-backend evidence: testing/2026-12-06/Q18-D/screenshots/QA-DEF-2205--staff.png').toBeGreaterThan(0);
    const r = await new AxeBuilder({ page }).withRules(['aria-required-attr']).analyze();
    expect(r.violations.map(v => v.id)).toEqual([]);
  });

  test('QA-DEF-2208 Menu "My Teaching Path" opens a path screen, not Students', async ({ page }) => {
    test.fail(!process.env.Q22_NOFAIL, 'QA-DEF-2208 open: My Teaching Path and Child cards land on Students');
    await coachHome(page);
    await menuButton(page).click();
    await page.getByRole('button', { name: 'My Teaching Path', exact: true }).click();
    await expect(page.getByText('My Teaching Path').first()).toBeVisible({ timeout: 8000 });
  });

  test('QA-DEF-201/506 regression: "My week" appears once on Today and not on other tabs', async ({ page }) => {
    await coachHome(page); await page.waitForTimeout(2500);
    const count = async () => ((await page.locator('body').innerText()).match(/My week/g) ?? []).length;
    expect(await count()).toBeLessThanOrEqual(1);
    for (const tab of ['Schedule', 'Students', 'Fees']) {
      await page.getByRole('tab', { name: tab, exact: true }).click(); await page.waitForTimeout(1000);
      expect(await count(), tab).toBe(0);
    }
  });
  test('QA-DEF-2209 at 200% zoom (195x422 CSS px) bottom tab labels do not overlap', async ({ browser }) => {
    test.fail(!process.env.Q22_NOFAIL, 'QA-DEF-2209 open: tab labels overlap and header truncates at 200%');
    const ctx = await browser.newContext({ viewport: { width: 195, height: 422 }, deviceScaleFactor: 2 }); const page = await ctx.newPage();
    await coachHome(page);
    const rects = await page.evaluate(() => [...document.querySelectorAll('[role=tab]')].map(tab => {
      const w = document.createTreeWalker(tab, NodeFilter.SHOW_TEXT); let n: Node | null; const rs: DOMRect[] = [];
      while ((n = w.nextNode())) { if ((n.textContent ?? '').trim().length > 1) { const r = document.createRange(); r.selectNodeContents(n); rs.push(r.getBoundingClientRect()); } }
      return rs.map(r => ({ l: r.left, r: r.right }));
    }).flat());
    const overlaps = rects.slice(1).filter((r, i) => r.l < rects[i].r - 1).length;
    await ctx.close();
    expect(overlaps).toBe(0);
  });
});
