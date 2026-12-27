// Q301: V6's error, offline and loading states on screens 15 to 27, beside the prototype. The server refuses (500), the line is cut, or no answer comes, from the moment the screen is opened.
import { test } from '@playwright/test';
import { SCREENS, net, prepare } from './a11y-kit';
import { OUT, SUBJECTS, note } from './ruq-kit';
for (const [i, n] of [15, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26, 27].entries()) for (const mode of ['500', 'offline', 'hang'] as const) test(`state ${n} ${mode}`, async ({ page }) => {
  const subject = SUBJECTS[i % 4], [, id, go] = SCREENS.find(s => s[0] === n)!, near = n <= 20 ? 'today' : n <= 24 ? 'classes' : 'students'; await prepare(page, { subject }, mode, near); let err = '';
  await Promise.race([go(page, { subject }).catch(e => { err = String(e).slice(0, 160); }), page.waitForTimeout(14000)]); await page.waitForTimeout(1200);
  const w = await page.evaluate(() => ({ id: [...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid')).join(' '), words: document.body.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 700) }));
  await page.screenshot({ path: `${OUT}state/${n}-${mode}.png` }); note('state', { n, mode, want: id, subject, err, ...w }); });
