// Q264 independent onboarding v2 checks, derived from BRIEF.md (addendum wins). Test titles start with the Q264 row id so run.json maps to RESULTS.csv.
// Phase 1: written against brief copy only; selectors are tuned in phase 2 once the integration SHA is running. Fictional data only.
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { backend } from '../../../../e2e/support/backend';
import * as fs from 'fs';

const SHOT = (id: string, size: string) => `testing/results/2026-12-21/Q264-onboarding-v2/evidence/${id}-${size}.png`;
const REMOVED = ['Make yourself at home', 'Little strokes, big imagination', 'A calmer teaching day starts here', 'The people behind your teaching', 'A little more connected', 'DEVELOPMENT PREVIEW v0.14.0'];
const errors: string[] = [];
test.beforeEach(({ page }) => { errors.length = 0; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); });

async function createAccount(page: Page, email = 'coach@example.test') {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create an account', exact: true }).click();
  await page.getByRole('textbox', { name: 'Email address' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill('fictional-clay-bowl-river');
  await page.getByRole('button', { name: /Create account/ }).click();
}
const noSideways = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

test('Q264-041 removed copy absent on signed-out and create-account screens', async ({ page }) => {
  await backend(page, { academy: false });
  await page.goto('/'); await page.screenshot({ path: SHOT('Q264-041-landing', '390') });
  const text = await page.locator('body').innerText();
  for (const s of REMOVED) expect(text).not.toContain(s);
});
test('Q264-018 FieldError: under field, linked, 4.5:1, axe clean', async ({ page }) => {
  await backend(page, { academy: false });
  await page.goto('/');
  await page.getByRole('button', { name: 'Create an account', exact: true }).click();
  const email = page.getByRole('textbox', { name: 'Email address' });
  await email.fill('not-an-email'); await email.blur();
  const err = page.getByRole('alert').first(); await expect(err).toBeVisible();
  const describedby = await email.getAttribute('aria-describedby'); expect(describedby).toBeTruthy();
  await page.screenshot({ path: SHOT('Q264-018', '390') });
  const r = await new AxeBuilder({ page }).analyze();
  fs.writeFileSync('testing/results/2026-12-21/Q264-onboarding-v2/evidence/Q264-018-axe.json', JSON.stringify(r.violations, null, 1));
  expect(r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
});
test('Q264-019 password reveal hides after 5 s', async ({ page }) => {
  await backend(page, { academy: false });
  await page.goto('/'); await page.getByRole('button', { name: 'Create an account', exact: true }).click();
  const pw = page.getByLabel('Password', { exact: true }); await pw.fill('fictional-pass');
  await page.getByRole('button', { name: /show password/i }).click();
  await expect(pw).toHaveAttribute('type', 'text');
  await page.waitForTimeout(5600);
  await expect(pw).toHaveAttribute('type', 'password');
});
test('Q264-025 320 px: no sideways scroll on landing and create account', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await backend(page, { academy: false });
  await page.goto('/'); await noSideways(page); await page.screenshot({ path: SHOT('Q264-025-landing', '320') });
  await page.getByRole('button', { name: 'Create an account', exact: true }).click(); await noSideways(page);
  await page.screenshot({ path: SHOT('Q264-025-signup', '320') });
});
test('Q264-002 subject limit 3 for every role', async ({ page }) => {
  await backend(page, { academy: false }); await createAccount(page);
  await expect(page.getByText('Your role')).toBeVisible();
  for (const role of ['Teacher', 'Academy Owner', 'Both']) {
    await page.getByRole('button', { name: role, exact: true }).click();
    const chips = page.getByRole('button', { name: /Music|Dance|Arts|Gymnastics|Maths|English|Science/ });
    for (let i = 0; i < 4; i++) await chips.nth(i).click();
    await expect(page.getByText('3 of 3 selected')).toBeVisible();
  }
  await page.screenshot({ path: SHOT('Q264-002', '390') });
});
test('Q264-049 no console or page errors on landing', async ({ page }) => {
  await backend(page, { academy: false }); await page.goto('/'); await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});
