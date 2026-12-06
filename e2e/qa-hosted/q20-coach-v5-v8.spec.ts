// Q20 (QA lane B1, Coach V5-V8): pins what Q20 found hands-on on 6 Dec 2026 at 605aba0f.
// Read-only: signs in with existing fictional run accounts (QA_Q20_COACH_EMAIL / QA_Q20_PARENT_EMAIL / QA_Q20_PASSWORD) and only reads screens.
// Skipped when the accounts are not provided. Known defects are pinned with test.fail and their QA-DEF id.
import { expect, test, type Page } from '@playwright/test';

const coach = process.env.QA_Q20_COACH_EMAIL || '';
const parent = process.env.QA_Q20_PARENT_EMAIL || '';
const password = process.env.QA_Q20_PASSWORD || '';

async function signIn(page: Page, email: string, asParent = false) {
  await page.goto('/');
  if (asParent) { await page.getByText('Sign up as a Parent').click(); await page.getByText('Back to sign in').click(); }
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}
async function openInvoice(page: Page, child: string) {
  await signIn(page, coach);
  await page.getByRole('tab', { name: /Fees/ }).click({ timeout: 30_000 });
  await page.getByRole('button', { name: new RegExp(child) }).first().click({ timeout: 20_000 });
  await expect(page.getByText(/Balance ₹/)).toBeVisible({ timeout: 20_000 });
}

test.describe('Q20 coach V5-V8 money and families', () => {
  test.beforeEach(() => {
    if (!coach || !password) throw new Error('BLOCKED precondition: QA_Q20_* accounts not provided');
  });
  test.setTimeout(150_000);

  test('Q20-P01 QA-DEF-507 fees month chips follow v4 (previous two months and current)', async ({ page }) => {
    test.fail(true, 'QA-DEF-507: chips show Nov, Dec, Jan on 6 Dec');
    await signIn(page, coach);
    await page.getByRole('tab', { name: /Fees/ }).click({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: 'Oct', exact: true })).toBeVisible({ timeout: 10_000 });
  });

  test('Q20-P02 invoice UPI link amount equals the balance', async ({ page }) => {
    await openInvoice(page, 'Ria Test');
    const balance = (await page.getByText(/^Balance ₹/).first().innerText()).replace(/[^\d]/g, '');
    await expect(page.getByText(new RegExp(`am=${balance}\\.00`))).toBeVisible();
  });

  test('Q20-P03 QA-DEF-2003 receipt time is shown in local format, not raw ISO', async ({ page }) => {
    test.fail(true, 'QA-DEF-2003: "Recorded 2026-12-06T04:14:45.578835+00:00"');
    await openInvoice(page, 'Kiara Test');
    await expect(page.getByText(/Recorded \d{4}-\d\d-\d\dT/)).toHaveCount(0);
  });

  test('Q20-P04 QA-DEF-2007 a future leave date is visible on the enrolment', async ({ page }) => {
    test.fail(true, 'QA-DEF-2007: Kiara leaves after 2026-12-31 but the row shows only "Active · From 2026-12-06"');
    await signIn(page, coach);
    await page.getByRole('tab', { name: /Students/ }).click({ timeout: 30_000 });
    await page.getByText('Kiara Test', { exact: true }).first().click();
    await expect(page.getByText(/2026-12-31|31 Dec/)).toBeVisible({ timeout: 10_000 });
  });

  test('Q20-P05 QA-DEF-2001 connected parent sees a pay by UPI / I have paid control', async ({ page }) => {
    if (!parent) throw new Error('BLOCKED precondition: parent account not provided');
    test.fail(true, 'QA-DEF-2001: no parent pay screen exists');
    await signIn(page, parent, true);
    await expect(page.getByText('Ria Test').first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: /I have paid/ })).toBeVisible({ timeout: 10_000 });
  });
});
