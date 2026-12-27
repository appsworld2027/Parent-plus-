// V6-SCR-35 WhatsApp kit, compared with the locked prototype in all four subjects; no word is cut at any phone width or text size.
import { expect, test } from '@playwright/test';
import { SUBJECTS, compare, cutOff, go, open } from './identityFixture';

for (const who of SUBJECTS) test(`${who.id}: matches V6`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, who); await go(page, 'wa');
  expect(await compare(page, browser, who, 'wa', n => info.outputPath(n))).toEqual([]);
});
for (const width of [320, 430]) for (const size of ['S', 'L'] as const) test(`nothing is cut off at ${width} wide with text size ${size}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 });
  await open(page, SUBJECTS[2], { size }); await go(page, 'wa');
  expect(await cutOff(page, 'wa')).toEqual([]);
});
test('a group of one child is one member (QA-DEF-13532)', async ({ page }) => {
  await open(page, SUBJECTS[0], { children: 1 }); await go(page, 'wa'); await expect(page.getByText('Group banner · Group · 1 member', { exact: true })).toBeVisible();
});
