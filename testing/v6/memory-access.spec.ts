// The four memory screens for everybody (V6-SCR-57, 60, 61, 62): the phone's text at 200 percent, room for a finger, and what a screen reader meets.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { over, twice } from './bigText';
import { keptIn, lessonOf, openMemory, ready, v6With } from './memoryFixture';
import { controls, layout } from './w7/a11y-kit';

const PAGES: [string, string, Record<string, string>, string?][] = [['chist', 'Overview', { batch: 'b1' }], ['chist', 'Moments', { batch: 'b1' }, 'Moments'], ['chist', 'Activities', { batch: 'b1' }, 'Activities'], ['crec', 'review', { session: 'mon1', batch: 'b1' }], ['crec', 'before deleting', { session: 'mon1', batch: 'b1' }, 'Delete this review'], ['actm', 'moments', { activity: 'own:gallery walk', session: 'mon1' }], ['teach', 'page', {}]];
async function show(page: Page, browser: Browser, [route, , params, tap]: (typeof PAGES)[number], width: number) {
  const v6 = await v6With(browser, route, 'drawing', `act('rvdemo:kept',1);`), { kept, data } = await keptIn(v6, 'drawing'); data.session_plans = [await lessonOf(v6, 'drawing', ['confidence'])];
  await page.setViewportSize({ width, height: 812 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await openMemory(page, route, params, { kept, data }); await ready(page); if (tap) await page.getByRole('button', { name: tap, exact: true }).click();
}
for (const width of [390, 320]) for (const p of PAGES) test(`200 percent text, ${p[0]} ${p[1]}, ${width}`, async ({ page, browser }) => {
  await show(page, browser, p, width); await twice(page); await page.waitForTimeout(400); await page.screenshot({ path: test.info().outputPath('twice.png') });
  expect([...(await layout(page)).filter(l => !/^OVER/.test(l)), ...await over(page)]).toEqual([]); expect((await page.getByTestId('v6-body').last().boundingBox())!.height).toBeGreaterThan(width === 390 ? 300 : 200);
});
for (const p of PAGES) test(`every control has a name and room for a finger, ${p[0]} ${p[1]}`, async ({ page, browser }) => { await show(page, browser, p, 390); expect((await controls(page)).filter(c => !c.name || c.w < 44 || c.h < 44).map(c => `${c.name}: ${c.w} by ${c.h}`)).toEqual([]); });
