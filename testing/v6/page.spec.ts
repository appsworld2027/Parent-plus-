// V6-SCR-39 Your page, V6-SCR-55 Page published, V6-SCR-56 Share your page: compared with the locked prototype in all four subjects; no word is cut at any phone width.
import { expect, test } from '@playwright/test';
import { SUBJECTS, button, calls, compare, cutOff, go, open } from './identityFixture';

for (const who of SUBJECTS) for (const live of [false, true]) test(`Your page, ${live ? 'live' : 'draft'}, ${who.id}: matches V6`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, who, { live }); await go(page, 'page');
  await page.addStyleTag({ content: '[data-testid=v6-correct-row]{display:none!important}' }); // the one row V6 does not draw, below the page (05-DECISIONS section 23); page-correct.spec.ts
  await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 9000 }); expect(await compare(page, browser, who, 'page', n => info.outputPath(n), live)).toEqual([]);
});
for (const who of SUBJECTS) test(`Page published, ${who.id}: matches V6`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, who); await go(page, 'published'); expect(await compare(page, browser, who, 'published', n => info.outputPath(n), true)).toEqual([]);
});
for (const who of SUBJECTS) test(`Share your page, ${who.id}: matches V6`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, who, { live: true }); await go(page, 'pubshare'); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 9000 }); expect(await compare(page, browser, who, 'pubshare', n => info.outputPath(n), true)).toEqual([]);
});
for (const who of SUBJECTS) test(`the coach looks at Ask & learn, ${who.id}: matches V6, with the coach’s menu (CHG-22)`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, who, { live: true }); await go(page, 'par_faq'); await expect(page.getByTestId('v6-bottombar')).toBeVisible(); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 9000 }); expect(await compare(page, browser, who, 'par_faq', n => info.outputPath(n), true)).toEqual([]);
});
for (const width of [320, 360, 430]) for (const screen of ['page', 'published', 'pubshare'] as const) test(`${screen}: nothing is cut off at ${width} wide`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[2], { live: screen === 'pubshare' }); await go(page, screen); expect(await cutOff(page, screen)).toEqual([]);
});
test('publish, celebrate, share, and Back returns to Your page; the coach’s own view counts no visit', async ({ page }) => {
  await open(page, SUBJECTS[0]); await go(page, 'published'); await expect(page.getByTestId('v6-bottombar')).toHaveCount(0); await expect(page.getByTestId('v6-pubshare')).toBeVisible({ timeout: 9000 });
  await button(page, 'Back').click(); await expect(page.getByTestId('v6-page')).toContainText('Your page is live'); expect((await calls(page)).filter(c => /event|enquiry/.test(c.name))).toEqual([]);
});
