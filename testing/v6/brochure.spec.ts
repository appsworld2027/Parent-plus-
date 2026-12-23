// V6-SCR-36 Programme brochure, compared with the locked prototype in all four subjects; no word is cut at any phone width or text size.
import { expect, test } from '@playwright/test';
import { SUBJECTS, compare, cutOff, go, open } from './identityFixture';

for (const who of SUBJECTS) test(`${who.id}: matches V6`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, who); await go(page, 'brochure');
  expect(await compare(page, browser, who, 'brochure', n => info.outputPath(n))).toEqual([]);
});
for (const width of [320, 430]) for (const size of ['S', 'L'] as const) test(`nothing is cut off at ${width} wide with text size ${size}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 });
  await open(page, SUBJECTS[2], { size }); await go(page, 'brochure');
  expect(await cutOff(page, 'brochure')).toEqual([]);
});
