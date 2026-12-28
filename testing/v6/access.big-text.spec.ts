// The phone's own text size at 200 percent (P280, QA-DEF-13530; P125, 24 Dec 2026): on every V6 screen nothing is cut off, nothing lies over something else and nothing is out of reach. A large logo is accepted.
// The browser cannot take the phone's setting, so every word is made twice as big in the page, as the tester did.
import { expect, test, type Page } from '@playwright/test';
import { bigger, over, twice } from './bigText';
import { SCREENS, layout, reached } from './w7/a11y-kit';

for (const width of [390, 320]) for (const [n, id, open] of SCREENS) if (id !== 'verify') test(`200 percent text, screen ${n} ${id}${width === 390 ? '' : `, ${width} wide (QA-DEF-15005)`}`, async ({ page }) => {
  test.setTimeout(60_000); await page.setViewportSize({ width, height: 812 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, {}); await reached(page, id); await twice(page); await page.waitForTimeout(400);
  await page.screenshot({ path: test.info().outputPath('twice.png') });
  // A field scrolls its own words; a long web address ends in … on purpose. Words over words are asked line by line: a sentence that goes on in another weight is not over itself.
  expect([...(await layout(page)).filter(l => !/^FIELD-CUT|^OVER|\/c(oach)?\//.test(l)), ...await over(page)]).toEqual([]);
  // Everything can still be reached: what does not fit scrolls, and the bars leave room for it.
  if (await page.getByTestId('v6-body').count()) expect((await page.getByTestId('v6-body').last().boundingBox())!.height).toBeGreaterThan(width === 390 ? 300 : 200); // at 320 the tabs and the bottom menu take two lines each
});
// Between V6's own size and 200 percent the words of the four tiles still fit beside the character, but the two buttons under it did not: they ran out of the card and towards the tiles (QA-DEF-15109).
for (const width of [390, 430]) for (const by of [1.2, 1.4, 1.6]) test(`${by * 100} percent text, Home at ${width}: the buttons under the character stay in the card and clear of the tiles`, async ({ page }) => {
  await page.setViewportSize({ width, height: 932 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await SCREENS.find(x => x[1] === 'today')![2](page, {}); await reached(page, 'today'); const home = page.getByTestId('v6-today'); await expect(home.getByText('View Your Profile', { exact: true })).toBeVisible(); await bigger(page, by); await page.waitForTimeout(400);
  const box = async (name: string) => (await home.getByRole('button', { name, exact: true }).last().boundingBox())!, tiles = await Promise.all(['Your week', 'Explore Class Activities'].map(box));
  for (const name of ['Personalize your Profile', 'View Your Profile']) { const b = await box(name); expect(b.x).toBeGreaterThanOrEqual(20); expect(b.x + b.width).toBeLessThanOrEqual(width - 20); for (const t of tiles) expect(b.x + b.width <= t.x || b.y + b.height <= t.y || t.x + t.width <= b.x).toBe(true); }
  expect((await over(page))).toEqual([]);
});
// Review of #827 (P284): the four tiles on Today stand two by two at V6's own sizes, also when the open screen changes its width (a phone turned, a folding phone opened).
for (const [from, to] of [[390, 430], [360, 780], [344, 720], [390, 844], [430, 390], [720, 344]] as const) test(`Today opened at ${from}, then ${to} wide: the four tiles stay two by two`, async ({ page }) => {
  await page.setViewportSize({ width: from, height: 812 }); await SCREENS.find(x => x[1] === 'today')![2](page, {}); await reached(page, 'today');
  const rows = async () => { const tops: number[] = []; for (const name of ['Your week', 'Record Feedback', 'Explore Class Activities', 'Try this today']) tops.push(Math.round((await page.getByTestId('v6-today').getByRole('button', { name, exact: true }).first().boundingBox())!.y)); return new Set(tops).size; };
  expect(await rows()).toBe(2); await page.setViewportSize({ width: to, height: 812 }); await page.waitForTimeout(600); expect(await rows()).toBe(2);
});
// Review of #827: on Welcome the words stand on the dark part and below the logo, on small phones too; what does not fit scrolls.
for (const [width, height] of [[390, 812], [360, 640], [320, 568]] as const) test(`200 percent text, Welcome at ${width} by ${height}: the words are below the logo, on the dark, and above the buttons`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/'); await reached(page, 'welcome'); await page.evaluate(() => document.fonts.ready); await twice(page); await page.waitForTimeout(500);
  const slide = page.getByTestId('v6-slide-0'), box = async (l: ReturnType<Page['locator']>) => (await l.boundingBox())!, logo = await box(page.getByLabel('Coach Plus', { exact: true })), lead = await box(slide.getByRole('heading')), start = page.getByRole('button', { name: 'Get started', exact: true });
  expect(lead.y).toBeGreaterThanOrEqual(logo.y + logo.height - 11); expect((await over(page))).toEqual([]);
  const all = await box(slide), dark = await slide.evaluate(e => Math.min(...[...e.querySelectorAll('stop')].filter(s => Number(s.getAttribute('stop-opacity')) >= 0.8).map(s => parseFloat(s.getAttribute('offset')!)))); expect(all.y + all.height * dark).toBeLessThanOrEqual(lead.y + 1);
  await start.scrollIntoViewIfNeeded(); await expect(start).toBeInViewport(); expect((await layout(page)).filter(l => /SIDEWAYS|CUT|OUTSIDE/.test(l))).toEqual([]);
});
for (const [width, height] of [[390, 812], [320, 568], [430, 932]] as const) test(`Welcome at V6's own text size does not scroll and keeps V6's fade, ${width} by ${height}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await page.goto('/'); await reached(page, 'welcome'); // on a short phone the fade starts higher (QA-DEF-13550)
  expect(await page.getByTestId('v6-slide-0').evaluate(e => [...[...e.querySelectorAll('svg')].pop()!.querySelectorAll('stop')].map(s => parseFloat(s.getAttribute('offset')!)))).toEqual(height === 568 ? [0, 0.2, 0.248, 0.428, 0.568, 1] : [0, 0.2, 0.42, 0.6, 0.74, 1]);
  expect(await page.getByTestId('v6-welcome').evaluate(e => [e, ...e.querySelectorAll('*')].filter(x => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 1).length)).toBe(0);
});
// GitHub's font draws the logo a little wider than this machine's (26 Dec 2026): it keeps to the two margins, so a wider font has room.
test('Create your account at 320 with 200 percent text: the logo keeps inside the margins (QA-DEF-15005)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 }); await SCREENS.find(x => x[1] === 'account')![2](page, {}); await reached(page, 'account'); await twice(page); const logo = page.getByLabel('Coach Plus', { exact: true });
  await expect.poll(() => logo.evaluate(e => { const r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(); return q.left >= 15.5 && q.right <= 304.5; })).toBe(true);
});
/** Where the hint in an empty field lies under a button that stands in the field. A hint is no text of the page, so it is measured as the browser draws it. */
const hintUnder = (page: Page) => page.evaluate(() => { const out: string[] = [], pen = document.createElement('canvas').getContext('2d')!;
  for (const f of document.querySelectorAll('input')) { if (!f.placeholder || f.value || !f.checkVisibility()) continue; const s = getComputedStyle(f), q = f.getBoundingClientRect(); pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; const end = q.left + parseFloat(s.paddingLeft) + pen.measureText(f.placeholder).width;
    if (end > q.right - parseFloat(s.paddingRight)) out.push(`"${f.placeholder}" is cut`);
    for (const b of f.parentElement!.querySelectorAll('[role=button],button')) { const r = b.getBoundingClientRect(); if (r.left < end && r.top < q.bottom - 4 && r.bottom > q.top + 4) out.push(`"${b.textContent}" lies on "${f.placeholder}"`); } }
  return out; });
for (const width of [390, 320]) for (const id of ['account', 'academy']) test(`200 percent text, ${id} at ${width}: a button in a field does not lie on its hint (QA-DEF-15012)`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await SCREENS.find(x => x[1] === id)![2](page, {}); await reached(page, id); await page.evaluate(() => document.fonts.ready); expect(await hintUnder(page)).toEqual([]); await twice(page); await expect.poll(() => hintUnder(page)).toEqual([]);
});
