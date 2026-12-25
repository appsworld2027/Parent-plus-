// Lane RULE: odd coaches: other subjects, no gender, skip, weekend and 45 minute weeks; look on a second device.
import { test, type Page } from '@playwright/test';
import { readFileSync, appendFileSync } from 'node:fs';
import { b, onboard, signIn, SHOTS, PASS } from './real';
const D = '/tmp/claude-0/s/088294314898/scratchpad/rule/', id = Date.now().toString(36);
const shot = async (p: Page, n: string) => { await p.waitForTimeout(900); await p.screenshot({ path: `${SHOTS}rule-${n}.png` }); const w = await p.evaluate(() => document.body.innerText.replace(/\s*\n\s*/g, ' | ')); console.log(`## ${n}: ${w.slice(0, 380)}`); };
test('look', async ({ page, browser }) => {
  const email = readFileSync(D + 'a.txt', 'utf8'); await signIn(page, email); await page.getByText('Personalize').first().waitFor({ timeout: 25000 });
  await b(page, 'Personalize your Profile').first().click(); for (const x of ['Ink Night', 'Professional', 'Large']) await page.getByText(x, { exact: true }).first().click(); await page.waitForTimeout(1500); await shot(page, 'e-look');
  const o = await browser.newContext({ viewport: { width: 390, height: 812 } }), p2 = await o.newPage(); await signIn(p2, email); await p2.getByText('Personalize').first().waitFor({ timeout: 25000 }); await p2.waitForTimeout(1500); await shot(p2, 'e-device2');
});
async function other(page: Page, name: string, subjects: string[], gender: string | null, week: string | null) {
  const email = `rule-${name}${id}@example.test`; appendFileSync(D + 'more.txt', `${name} ${email}\n`);
  await page.goto('/'); await b(page, /Get started/).click(); await page.getByLabel('Email', { exact: true }).fill(email); await page.getByLabel('Password', { exact: true }).fill(PASS); await page.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(page, 'Create account').click();
  await page.getByTestId('v6-profile').waitFor({ timeout: 15000 }); await page.getByLabel('Name', { exact: true }).fill('Dev Arora'); await page.getByText('+ Other').click(); await page.waitForTimeout(500);
  for (const s of subjects) await page.getByText(s, { exact: true }).first().click(); await shot(page, `${name}-pick`); await b(page, /^(Done|Use|Add|Close)/).first().click().catch(() => {}); if (gender) await page.getByText(gender, { exact: true }).first().click(); await shot(page, `${name}-profile`);
  await b(page, 'Continue').click(); await page.getByTestId('v6-academy').waitFor(); await shot(page, `${name}-academy`); await b(page, 'Continue').click(); await page.getByTestId('v6-b_schedule').waitFor();
  if (!week) { await b(page, 'I’ll add this later').click(); await page.waitForTimeout(2500); await shot(page, `${name}-later`); return; }
  await b(page, '⌨ Text').click(); await page.getByLabel('Your schedule', { exact: true }).fill(week); await b(page, 'Read my schedule').click(); await page.getByTestId('v6-b_review').waitFor(); await shot(page, `${name}-week`); await b(page, 'Confirm my week').click(); await b(page, /profile is ready/).click({ timeout: 15000 }); await shot(page, `${name}-snapshot`);
  await b(page, /Skip to Today/).click(); await page.getByText('Personalize').first().waitFor({ timeout: 15000 }); await shot(page, `${name}-today`); await b(page, /^Growth/).click(); await page.waitForTimeout(800); await shot(page, `${name}-growth`);
}
test('craft', async ({ page }) => other(page, 'craft', ['Craft'], 'Female', 'Sat Sun 9:00-9:45am Little hands'));
test('chess', async ({ page }) => other(page, 'chess', ['Chess'], 'Male', 'Sat 9am Openings'));
test('nogender', async ({ page }) => other(page, 'nogender', ['Martial arts'], null, null));
