// V6-SCR-19, route `ideas`: compared with the locked prototype in all four subjects; a tap saves an idea to the coach's account.
import { expect, test, type Page } from '@playwright/test';
import { SIZES, SUBJECTS, fits, lesson, open, press, rewrite, same, sent, v6At } from './classesFixture';

const toIdeas = async (page: Page) => { await press(page, 'Explore Class Activities', 'ideas'); };
for (const [subject, key] of SUBJECTS) test(`matches V6, ${subject}`, async ({ page, browser }, info) => {
  await open(page, { subject }); await toIdeas(page); const v6 = await v6At(browser, 'ideas', key), { idea, whole } = await lesson(subject);
  await rewrite(v6, [['.art h3', 0, idea.title], ['.art .m', 0, idea.objective], ['.scr>button.c:not(.art) .m', 0, whole.sessionTemplates[0].stages.find(s => s.kind === 'warmup')!.title]]);
  await same(page, v6, 'ideas', info);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, { size }); await toIdeas(page); await fits(page, 'ideas', width); });
test('a tap saves the idea; a failed save never says saved', async ({ page }) => {
  await open(page); await toIdeas(page); await page.getByText('A calm closing ritual', { exact: true }).click(); await expect(page.getByText('Saved to your ideas', { exact: true })).toBeVisible(); expect(await sent(page, 'coach_saved_item_mark')).toEqual([{ item: 'v6-closing-ritual', new_state: 'saved', on_date: '2026-12-21' }]);
  await page.evaluate(() => { (window as any).__refuse = { coach_saved_item_mark: 'P0001' }; }); await page.getByText('Rainy-day backup', { exact: true }).click(); await expect(page.getByText(/That did not save/)).toBeVisible();
});
