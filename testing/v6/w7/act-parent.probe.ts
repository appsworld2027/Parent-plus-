// Lane ACT: the way into the parent sign-up from Create account, and back.
import { test } from '@playwright/test';
import { DIR, state } from './act';
test('parent door', async ({ page }) => {
  const s = async (n: string) => { await page.waitForTimeout(900); const x = await state(page); await page.screenshot({ path: `${DIR}pd-${n}.png` }); console.log(`${n} [${x.route}] ${page.url()} ${x.words.slice(0, 200)}`); };
  await page.goto('/'); await page.getByRole('button', { name: /Get started/ }).click(); await page.getByText('Parent', { exact: true }).first().click(); await s('parent');
  console.log(await page.evaluate(() => [...document.querySelectorAll('*')].filter(e => /^Sign up as a/.test(e.getAttribute('aria-label') ?? e.textContent ?? '') && e.children.length < 3).map(e => e.tagName + ':' + e.getAttribute('role') + ':' + e.getAttribute('aria-disabled')).join(' ')));
  await page.getByText('Sign up as a Coach').click(); await s('coach-again'); await page.getByText('Parent', { exact: true }).first().click().catch(() => undefined); await s('parent2'); await page.getByText('Back to sign in').click(); await s('back-to-sign-in'); await page.goto('/'); await s('fresh');
});
