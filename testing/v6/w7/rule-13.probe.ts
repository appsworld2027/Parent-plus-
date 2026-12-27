// Lane RULE: the words shown when a class is added on Fri 25 Dec (V6-R-23).
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, SHOTS } from './real';
test('friday', async ({ page }) => { await signIn(page, readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rule/more.txt', 'utf8').split('\n').filter(l => l.startsWith('chess ')).pop()!.split(' ')[1]); await page.getByTestId('v6-today').waitFor({ timeout: 20000 }); await b(page, /Classes$/).last().click(); await b(page, /^Fri /).first().click(); await b(page, /Add a class/).first().click(); await page.getByLabel('Time').fill('10am'); await page.getByLabel('Class name').fill('Endgames'); await b(page, /Add this class/).click(); await page.getByText('Class added on Fri').waitFor({ timeout: 8000 }); await page.waitForTimeout(700); await page.screenshot({ path: `${SHOTS}rule-m-fri.png` }); });
