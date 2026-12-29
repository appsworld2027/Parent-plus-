// The letters come last on a slow line: a coach who is still signed in waits for them alone, and what the app asks the server is asked meanwhile (PR #974). Fictional data.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { button } from './w6-support';

async function signedIn(page: Page, options: Parameters<typeof backend>[1] = {}) {
  await backend(page, { academy: true, readyClass: true, ...options }); await page.goto('/');
  await button(page, 'I already have an account').click(); await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await button(page, 'Sign in').click();
}
test('a coach still signed in: Home is asked for while the letters are on their way, and is seen only with them', async ({ page }) => {
  await signedIn(page); const home = page.getByTestId('v6-today'), opening = page.getByTestId('v6-opening'); await expect(home).toBeVisible({ timeout: 20_000 });
  let give = () => {}; const letters = new Promise<void>(r => { give = r; }); await page.route(/\.(ttf|woff2)/, async r => { await letters; await r.continue(); });
  await page.addInitScript(() => { const w = window as any, ask = w.fetch.bind(w); w.__asked = []; w.fetch = (to: any, how: any) => { w.__asked.push(String(to?.url ?? to)); return ask(to, how); }; }); await page.reload({ waitUntil: 'commit' }); await expect(opening).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as any).__asked.some((u: string) => /\/class_sessions/.test(u))), { timeout: 20_000 }).toBe(true); await page.waitForTimeout(1500);
  await expect(opening).toBeVisible(); await expect(home).toBeHidden(); await expect(page.getByRole('button')).toHaveCount(0); // not seen, not read out, not reached
  give(); await expect(home).toBeVisible(); await expect(opening).toHaveCount(0);
});
