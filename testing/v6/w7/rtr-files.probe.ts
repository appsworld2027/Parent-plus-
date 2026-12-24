// Lane RTR round 12: the files a coach shares (poster, card, brochure) with the coach's character: woman, man, no gender chosen. Fixtures (the app makes files only for an https address).
// EXPECTED: the poster file is the poster on the screen, with the character, no "Admissions open"; no gender: the neutral avatar.
import { test } from '@playwright/test';
import { SUBJECTS, button, go, open } from '../identityFixture';
const O = '/tmp/claude-0/s/088294314898/scratchpad/rtr/shots/';
for (const [k, i, f] of [['f', 0, {}], ['m', 3, {}], ['none', 0, { noGender: true }]] as const) for (const r of ['creative', 'card'] as const) test(`${r} ${k}`, async ({ page }) => { await open(page, SUBJECTS[i], { live: true, ...f }); await go(page, r); await page.waitForTimeout(900); await page.screenshot({ path: `${O}file-${r}-${k}-screen.png` }); const d = page.waitForEvent('download', { timeout: 15000 }); await button(page, 'Share').first().click(); const x = await d; await x.saveAs(`${O}file-${r}-${k}.png`); console.log(r, k, x.suggestedFilename(), (await page.locator('body').innerText()).slice(0, 260).replace(/\n/g, '|')); });
