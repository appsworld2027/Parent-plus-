// V6-SCR-39 Your coaching page, compared with the locked prototype in all four subjects; no word is cut at any phone width or text size.
import { expect, test } from '@playwright/test';
import { SUBJECTS, compare, cutOff, go, open } from './identityFixture';

for (const who of SUBJECTS) test(`${who.id}: matches V6`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, who); await go(page, 'page');
  // The one row V6 does not draw: the quiet way to correct what parents read (05-DECISIONS), tested in page-correct.spec.ts.
  await page.getByTestId('v6-correct-row').evaluate(row => row.remove());
  expect(await compare(page, browser, who, 'page', n => info.outputPath(n))).toEqual([]);
});
for (const width of [320, 430]) for (const size of ['S', 'L'] as const) test(`nothing is cut off at ${width} wide with text size ${size}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 });
  await open(page, SUBJECTS[2], { size }); await go(page, 'page');
  expect(await cutOff(page, 'page')).toEqual([]);
});
