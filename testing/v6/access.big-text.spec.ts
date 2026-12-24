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
for (const [n, id, open] of SCREENS) if (id !== 'verify') test(`200 percent text, screen ${n} ${id}`, async ({ page }) => {
  test.setTimeout(60_000); await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, {}); await reached(page, id); await twice(page); await page.waitForTimeout(400);
  await page.screenshot({ path: test.info().outputPath('twice.png') });
  // A field scrolls its own words; a long web address ends in … on purpose. Words over words are asked line by line: a sentence that goes on in another weight is not over itself.
  expect([...(await layout(page)).filter(l => !/^FIELD-CUT|^OVER|\/c(oach)?\//.test(l)), ...await over(page)]).toEqual([]);
  // Everything can still be reached: what does not fit scrolls, and the bars leave room for it.
  if (await page.getByTestId('v6-body').count()) expect((await page.getByTestId('v6-body').last().boundingBox())!.height).toBeGreaterThan(300);
});
// Review of #827 (P284): the four tiles on Today stand two by two at V6's own sizes, also when the open screen changes its width (a phone turned, a folding phone opened).
for (const [from, to] of [[390, 430], [360, 780], [344, 720], [390, 844], [430, 390], [720, 344]] as const) test(`Today opened at ${from}, then ${to} wide: the four tiles stay two by two`, async ({ page }) => {
  await page.setViewportSize({ width: from, height: 812 }); await SCREENS.find(x => x[1] === 'today')![2](page, {}); await reached(page, 'today');
  const rows = async () => { const tops: number[] = []; for (const name of ['Your week', 'Record Feedback', 'Explore Class Activities', 'Try this today']) tops.push(Math.round((await page.getByTestId('v6-today').getByRole('button', { name, exact: true }).first().boundingBox())!.y)); return new Set(tops).size; };
  expect(await rows()).toBe(2); await page.setViewportSize({ width: to, height: 812 }); await page.waitForTimeout(600); expect(await rows()).toBe(2);
});
