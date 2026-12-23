// Lane RULE: V6-R-38: an idea the coach marked "not relevant" on the account.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, SHOTS } from './real';
test('idea', async ({ page }) => { await signIn(page, readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rule/a.txt', 'utf8')); await page.getByTestId('v6-today').waitFor({ timeout: 20000 }); await page.waitForTimeout(1500); const reads: string[] = []; page.on('request', r => { if (/coach_saved/.test(r.url())) reads.push(r.url()); });
  await b(page, /^Ideas/).click(); await page.waitForTimeout(2000); await page.screenshot({ path: `${SHOTS}rule-k-idea.png` }); console.log((await page.evaluate(() => document.body.innerText)).replace(/\s*\n\s*/g, ' | ').slice(0, 200), 'reads of saved ideas:', reads.length);
  await page.getByText('Try this today').first().click(); await page.waitForTimeout(1200); console.log('controls', await page.getByRole('button').evaluateAll(e => e.map(x => x.getAttribute('aria-label') ?? x.textContent).join(' · '))); });
