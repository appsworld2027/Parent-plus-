// Only with V6_GALLERY (scripts/build-v6-side-by-side.mjs): the prototype's own picture of every state V6.6 brings, for each subject, so the founder's page has a left side also where the app has no right side yet. Compares nothing.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { SCREEN_STATES, sheetStates, steps } from '../../scripts/v6-side-by-side-states.mjs';
import { prototype } from './compare';
import { GALLERY, keep } from './gallery';

const SUBJECTS = [['drawing', 'drawing'], ['phonetics', 'phonetics'], ['gymnastics', 'gym'], ['football', 'football']] as const;
const all = [...SCREEN_STATES, ...sheetStates(readFileSync('docs/product/coach-v6/03-SCREENS.md', 'utf8')).map(s => ({ ...s, route: 'today' }))];
for (const [subject, key] of SUBJECTS) for (const s of all) test(`prototype picture, ${subject}, ${s.id}`, async ({ browser }) => {
  test.skip(!GALLERY, 'only for the founder’s pages');
  const page = await prototype(browser, s.route, { state: `S.exp='${key}'`, is: { screen: 'V6.6', bar: 'V6.6' } }), broken: string[] = []; page.on('pageerror', e => broken.push(String(e)));
  for (const [i, line] of steps(s.parts).entries()) { if (i) await page.waitForTimeout(3000); if (line) await page.evaluate(line); }
  await expect(page.locator('#p1 .hov.rv')).toHaveCount('sheet' in s ? 1 : 0);
  expect(broken).toEqual([]);
  // The recorder's clock and bars stand still, so two runs give one picture.
  await page.evaluate(() => { for (let i = 1; i < 9999; i++) clearInterval(i); (document.activeElement as HTMLElement | null)?.blur(); });
  await keep(page, s.id, key); await page.close();
});
