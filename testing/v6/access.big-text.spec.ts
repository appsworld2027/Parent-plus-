// The phone's own text size at 200 percent (P280, QA-DEF-13530; P125, 24 Dec 2026): on every V6 screen nothing is cut off, nothing lies over something else and nothing is out of reach. A large logo is accepted.
// The browser cannot take the phone's setting, so every word is made twice as big in the page, as the tester did.
import { expect, test, type Page } from '@playwright/test';
import { SCREENS, layout, reached } from './w7/a11y-kit';

const twice = (page: Page) => page.evaluate(() => { const all = [...document.querySelectorAll<HTMLElement>('body *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim()) || /INPUT|TEXTAREA/.test(e.tagName)).map(e => { const s = getComputedStyle(e); return [e, parseFloat(s.fontSize), parseFloat(s.lineHeight)] as const; });
  for (const [e, f, l] of all) { e.style.setProperty('font-size', `${f * 2}px`, 'important'); if (l) e.style.setProperty('line-height', `${l * 2}px`, 'important'); } });
const over = (page: Page) => page.evaluate(() => {
  const words: { t: string; lines: DOMRect[]; host: Element | null }[] = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) { const e = n.parentElement!, t = n.textContent!.trim(); if (!t || e.closest('[aria-hidden=true],script,style,noscript') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const r = document.createRange(); r.selectNodeContents(n); let host: Element | null = e; while (host && !/auto|scroll/.test(getComputedStyle(host).overflowY)) host = host.parentElement;
    words.push({ t, host, lines: [...r.getClientRects()].filter(q => q.width > 1 && q.height > 1) }); }
  const out: string[] = []; // half of a line's height or more: the tall letters of two close lines may touch
  words.forEach((a, i) => words.slice(i + 1).forEach(b => { if (a.host === b.host && a.lines.some(p => b.lines.some(q => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 3 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > Math.min(p.height, q.height) / 2))) out.push(`OVER "${a.t.slice(0, 25)}" / "${b.t.slice(0, 25)}"`); }));
  return out;
});
for (const width of [390, 320]) for (const [n, id, open] of SCREENS) if (id !== 'verify') test(`200 percent text, screen ${n} ${id}${width === 390 ? '' : `, ${width} wide (QA-DEF-15005)`}`, async ({ page }) => {
  test.setTimeout(60_000); await page.setViewportSize({ width, height: 812 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, {}); await reached(page, id); await twice(page); await page.waitForTimeout(400);
  await page.screenshot({ path: test.info().outputPath('twice.png') });
  // A field scrolls its own words; a long web address ends in … on purpose. Words over words are asked line by line: a sentence that goes on in another weight is not over itself.
  expect([...(await layout(page)).filter(l => !/^FIELD-CUT|^OVER|\/c(oach)?\//.test(l)), ...await over(page)]).toEqual([]);
  // Everything can still be reached: what does not fit scrolls, and the bars leave room for it.
  if (await page.getByTestId('v6-body').count()) expect((await page.getByTestId('v6-body').last().boundingBox())!.height).toBeGreaterThan(width === 390 ? 300 : 200); // at 320 the tabs and the bottom menu take two lines each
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
