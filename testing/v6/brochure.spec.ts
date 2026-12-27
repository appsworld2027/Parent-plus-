// V6-SCR-36 Programme brochure, compared with the locked prototype in all four subjects; no word is cut at any phone width or text size.
import { expect, test } from '@playwright/test';
import { SUBJECTS, compare, cutOff, go, open } from './identityFixture';

for (const who of SUBJECTS) test(`${who.id}: matches V6`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, who); await go(page, 'brochure');
  expect(await compare(page, browser, who, 'brochure', n => info.outputPath(n))).toEqual([]);
});
test('the page shows what the file holds: a library line with a word that is also a child’s name is in neither (review P267)', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true }); await go(page, 'brochure'); const sheet = page.getByTestId('v6-brochure'), line = (words: string) => sheet.getByText(words, { exact: true }); for (const words of ['✓ Confidence', '✓ Colour sense', 'At a glance']) await expect(line(words)).toBeVisible();
  const other = await page.context().browser()!.newPage(); await open(other, SUBJECTS[0], { live: true, childName: 'Confidence' }); await go(other, 'brochure'); const now = other.getByTestId('v6-brochure'); await expect(now.getByText('✓ Colour sense', { exact: true })).toBeVisible(); await expect(now.getByText('✓ Confidence', { exact: true })).toHaveCount(0); await expect(now.getByText('At a glance', { exact: true })).toBeVisible(); await other.close();
  const third = await page.context().browser()!.newPage(); await open(third, SUBJECTS[0], { live: true, childName: 'Days' }); await go(third, 'brochure'); const last = third.getByTestId('v6-brochure'); await expect(last.getByText('✓ Colour sense', { exact: true })).toBeVisible(); await expect(last.getByText('At a glance', { exact: true })).toHaveCount(0); await third.close();
});
for (const width of [320, 430]) for (const size of ['S', 'L'] as const) test(`nothing is cut off at ${width} wide with text size ${size}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 });
  await open(page, SUBJECTS[2], { size }); await go(page, 'brochure');
  expect(await cutOff(page, 'brochure')).toEqual([]);
});
