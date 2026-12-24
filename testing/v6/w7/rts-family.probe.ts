// Lane RTS: what the family of Om sees on its own screen after rts_again.py.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PASS, b } from './real';
const D = '/tmp/claude-0/s/088294314898/scratchpad/rts/', E = '/home/user/Parent-plus-/testing/results/2026-12-23/Q280-v6-w7-names/evidence/';
test('family', async ({ page }) => {
  const v = JSON.parse(readFileSync(`${D}again.json`, 'utf8')); await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/parent');
  await page.getByLabel('Email address').first().fill(v.p); await page.locator('input[type=password]').first().fill(PASS); await b(page, 'Sign in').click(); await b(page, 'Refresh family records').waitFor({ timeout: 15000 }); await page.waitForTimeout(2500);
  for (const [x, n] of [['രോഹന്റെ', '01'], ['દિયાએ', '02'], ['অভিজিতের', '03']]) { const at = page.getByText(new RegExp(x)); console.log(x, await at.count()); if (await at.count()) { await at.first().scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await page.screenshot({ path: `${E}Q280N-NRTS-${n}--family.png` }); } }
});
