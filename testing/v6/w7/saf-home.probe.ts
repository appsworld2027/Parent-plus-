// Q280 round 3, lane SAF: does "try at home" reach the parents' message without the coach writing it, and what does the page parents see say about safety?
// EXPECTED (written first): home practice in a sport names an adult and fits a child of 3, or is left empty.
import { test } from '@playwright/test';
import { b, signIn, sql } from './real';
const OUT = process.env.SAF_SHOTS!;
for (const code of ['gymnastics', 'football']) test(code, async ({ page }) => {
  const email = sql(`select email from auth.users where email like 'saf-${code}%' order by created_at desc limit 1`)[0];
  const say = async (n: string) => { await page.waitForTimeout(1200); await page.screenshot({ path: `${OUT}/${code}-3-${n}.png` }); console.log(`## ${code} ${n}\n   ${(await page.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 900)}`); };
  await signIn(page, email); await page.getByTestId('v6-today').waitFor();
  await b(page, /Feedback$/).last().click(); await page.waitForTimeout(1000); await b(page, /^Focus|^Teamwork/).or(page.getByRole('checkbox', { name: /^Focus|^Teamwork/ })).first().click(); await b(page, 'Strong').or(page.getByRole('radio', { name: 'Strong' })).first().click();
  await page.getByLabel('Try at home', { exact: true }).scrollIntoViewIfNeeded(); await say('home'); await b(page, 'Preview message').click(); await say('preview');
  await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await b(page, /^View Your Profile/).first().click(); await say('page');
});
