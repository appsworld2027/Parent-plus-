// V6-SCR-51 what a parent sees, compared with the locked prototype after a real send. V6-R-24: only words that were sent.
import { expect, test, type Page } from '@playwright/test';
import { SIZES, SUBJECTS, V6_INSIDE, button, cutOff, same, sendOne, sent, v6On, type Setup, type Who } from './studentsBackend';

const open = async (page: Page, who: Who = SUBJECTS[0], setup: Setup = {}) => { await sendOne(page, who, setup); await page.getByText('Parent Plus view', { exact: true }).click(); await expect(page.getByTestId('v6-par_update')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await page.setViewportSize(V6_INSIDE); await open(page, who); const words = (await sent(page, 'save_observation'))[0][1].note_text;
  const v6 = await v6On(browser, who, 'par_update', `S.lastSent=${JSON.stringify(words)}`), subject = (await page.getByText(new RegExp(`^From ${who.coach} · `)).textContent())!;
  await v6.evaluate(s => { document.querySelector('#p1 .pub .eb')!.textContent = s; }, subject); // V6's "Drawing & Art" is a sample tag; ours is the coach's own subject
  expect(await same(page, v6, 'par_update', n => info.outputPath(n))).toEqual([]);
});
test('it shows the words that were sent, and names no other family', async ({ page }) => { await open(page); await expect(page.getByText((await sent(page, 'save_observation'))[0][1].note_text, { exact: true })).toBeVisible(); await expect(page.getByText(/Mira|Kabir|Diya/)).toHaveCount(0); });
test('a failed read says so and can be tried again', async ({ page }) => {
  await sendOne(page); await page.evaluate(() => { (window as any).__broken = ['observations']; }); await page.getByText('Parent Plus view', { exact: true }).click(); await expect(page.getByTestId('v6-error')).toBeVisible();
  await page.evaluate(() => { (window as any).__broken = []; }); await button(page, 'Try again').click(); await expect(page.getByText('Today in class', { exact: true })).toBeVisible();
});
for (const [size, width] of SIZES) test(`${size} text at ${width}: nothing is cut or overlaps`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[1], { size }); expect(await cutOff(page, 'par_update', width)).toEqual([]); });
