// V6-SCR-30 Sent and V6-SCR-51 what a parent sees are reached by really sending. This file: Sent. V6-R-08, V6-R-18.
import { expect, test } from '@playwright/test';
import { SESSIONS, SIZES, SUBJECTS, button, cutOff, people, same, sendOne, v6On } from './studentsBackend';

for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await sendOne(page, who);
  // V6's week is a sample (Monday and Tuesday taught, five planned); ours comes from the class dates, so its marks and count are set to the same facts.
  const v6 = await v6On(browser, who, 'sent', 'S.nsent=1'); await v6.evaluate(() => { document.querySelector('#p1 .chip')!.textContent = '2 of 3 this week'; [...document.querySelectorAll('#p1 .week i')].forEach((e, i) => { e.className = [0, 2].includes(i) ? 'd' : i === 4 ? 't' : ''; }); });
  await expect(page.getByTestId('v6-confetti')).toHaveCount(1); await page.waitForTimeout(3000);
  expect(await same(page, v6, 'sent', n => info.outputPath(n), [/^[🎉✨⭐🎈]$/u])).toEqual([]);
});
test('Back to Today, and the way to what the parent sees', async ({ page }) => {
  await sendOne(page); await page.getByText('Parent Plus view', { exact: true }).click(); await expect(page.getByTestId('v6-par_update')).toBeVisible();
  await button(page, 'Back').click(); await button(page, 'Back to Today').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
test('families that are not connected yet are told truthfully; a first week shows no rhythm (V6-R-18)', async ({ page }) => {
  const data = people(SUBJECTS[0], { class_sessions: SESSIONS.slice(3) }); (data.families as any[]).slice(1).forEach(f => { f.status = 'connected'; });
  await sendOne(page, SUBJECTS[0], { data }, false); await expect(page.getByText('1 family is not connected yet. Their update waits for up to 30 days.', { exact: true })).toBeVisible(); await expect(page.getByText('Your teaching rhythm', { exact: true })).toHaveCount(0);
});
test('with reduced motion nothing falls (V6-R-08)', async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await sendOne(page); await expect(page.getByTestId('v6-confetti')).toHaveCount(0); });
for (const [size, width] of SIZES) test(`${size} text at ${width}: nothing is cut or overlaps`, async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width, height: 812 }); await sendOne(page, SUBJECTS[2], { size }); expect(await cutOff(page, 'sent', width)).toEqual([]); });
