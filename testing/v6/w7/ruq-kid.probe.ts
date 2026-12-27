// Q301: a child opened from the list without a connection: how long nothing but grey blocks stands there. Real local services.
import { test } from '@playwright/test';
import { b, onboard } from './real';
import { OUT, note } from './ruq-kit';
for (const seen of [false, true]) test(`kid ${seen ? 'seen before' : 'never opened'}`, async ({ page, context }) => {
  await onboard(page, { email: `q301-kid-${seen}-${process.env.RUN ?? '1'}@example.test`, name: 'Ritu Sen', subjects: ['Drawing & Art'], gender: 'Female', week: 'Fri 4pm Beginners' }); const tab = (t: string) => page.getByRole('button', { name: new RegExp(`^${t}`) }).or(page.getByRole('tab', { name: new RegExp(`^${t}`) })).last().click();
  await tab('Students'); await b(page, /Add students/).first().click(); await page.getByRole('textbox').first().fill('Tara\nOm'); await b(page, 'Add these students').click(); const om = page.getByText('Om', { exact: true }).first(); await om.waitFor();
  if (seen) { await om.click(); await page.getByText('Not connected yet').waitFor(); await tab('Students'); await om.waitFor(); }
  await context.setOffline(true); await page.waitForTimeout(600); await om.click(); const out: string[] = [], t0 = Date.now();
  for (const s of [1, 3, 6, 10, 15, 22]) { await page.waitForTimeout(Math.max(0, s * 1000 - (Date.now() - t0))); out.push(`${s}s ${await page.evaluate(() => [...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid')).join(' ') + ' ' + document.body.innerText.replace(/\s+/g, ' ').slice(0, 260))}`); }
  await page.screenshot({ path: `${OUT}off/kid-${seen}.png` }); await context.setOffline(false); await page.waitForTimeout(3000); out.push('online ' + await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 160))); note('kid', { seen, out }); });
