// Look rules for a screen V6 does not draw (V6-XSC rows): there is no picture to compare with, so the rules of 02-DESIGN-SPEC.md are measured instead.
import { expect, type Page } from '@playwright/test';
import { LOOK } from '../../src/library';
import { INK } from '../../src/ui/v6/ink';
import { reach } from './reach';

export const SIZES = ['S', 'M', 'L'] as const, WIDTHS = [320, 390, 430] as const;
const rgb = (c: string) => { if (!c.startsWith('#')) return c.replace(/\s+/g, ''); const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return `rgb(${r},${g},${b})`; };
/** Every colour the library and the V6 ink list hold for one subject: its themes and its palettes. */
const allowed = (subject: string) => [...Object.values(INK), ...LOOK.palettes.filter(p => p.subject === subject).flatMap(p => [p.main, p.accent]), ...LOOK.themes.filter(t => t.subject === subject).flatMap(t => Object.values(t.colors))].map(c => rgb(String(c)));

/** What breaks a look rule inside `root`, in plain words: another font, a colour of its own, something cut off or lying over something else. */
export async function broken(page: Page, root: string, subject = 'drawing'): Promise<string[]> {
  return page.locator(root).evaluate((box, colours) => {
    const out: string[] = [], width = document.documentElement.clientWidth, ok = new Set(colours), plain = (c: string) => c.replace(/\s+/g, '');
    const shown = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('svg') && !e.closest('[aria-hidden=true]'); };
    const clear = (c: string) => /^rgba\(\d+,\d+,\d+,0\)$/.test(c);
    const say = (e: Element, what: string) => out.push(`${what}: "${(e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 40)}"`);
    const words: { e: Element; r: DOMRect }[] = [];
    for (const e of [box, ...box.querySelectorAll('*')]) {
      if (!shown(e)) continue;
      const s = getComputedStyle(e), r = e.getBoundingClientRect(), typed = /^(INPUT|TEXTAREA)$/.test(e.tagName), text = typed || [...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim());
      const past = e.matches('[data-testid=v6-toast],:has(> [data-testid=v6-toast])') ? 14 : 0; // V6's own message card, and the box that places it, runs 14 points past the phone's edge (measured in the prototype); its words and its button may not
      if (r.right > width + past + 1 || r.left < -1) say(e, `outside the phone (${Math.round(r.left)} to ${Math.round(r.right)})`);
      const back = plain(s.backgroundColor); if (!clear(back) && !ok.has(back)) say(e, `background ${back} is not in the library`);
      if (parseFloat(s.borderTopWidth) > 0 && !clear(plain(s.borderTopColor)) && !ok.has(plain(s.borderTopColor))) say(e, `line ${plain(s.borderTopColor)} is not in the library`);
      if (!text) continue;
      if (!/PlusJakartaSans/.test(s.fontFamily)) say(e, `font ${s.fontFamily.slice(0, 30)}`);
      if (!ok.has(plain(s.color))) say(e, `words in ${plain(s.color)}, not in the library`);
      const hint = typed ? (e as HTMLInputElement).placeholder : '';
      if (hint && e.tagName === 'INPUT' && !(e as HTMLInputElement).value) { const pen = document.createElement('canvas').getContext('2d')!; pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; if (pen.measureText(hint).width > e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) + 1) say(e, `hint cut off, ${hint}`); }
      if (!typed && (e.scrollWidth > e.clientWidth + 1 && s.display !== 'inline')) say(e, 'words cut off');
      if (!typed) for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent!.trim()) { const range = document.createRange(); range.selectNodeContents(n); for (const q of range.getClientRects()) words.push({ e, r: q }); }
    }
    for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
      const a = words[i], b = words[j]; if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue;
      const bar = (e: Element) => !e.closest('[data-testid=v6-body]'); if (bar(a.e) !== bar(b.e)) continue; // what scrolls passes under the bars
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 1 && h > 3) say(a.e, `lies over "${b.e.textContent!.trim().slice(0, 30)}"`);
    }
    return [...new Set(out)];
  }, allowed(subject));
}
/** Every control inside `root` answers in at least 44 by 44 points, measured the way a browser answers a tap. */
export async function touch(page: Page, root: string) {
  for (const b of await page.locator(root).locator('[role=button],[role=link],[role=switch],[role=radio],button,a').all()) {
    if (!await b.isVisible() || await b.evaluate(e => !!e.closest('[aria-hidden=true]'))) continue;
    const r = await reach(b), name = await b.evaluate(e => (e.getAttribute('aria-label') || e.textContent || '').trim());
    expect.soft(Math.min(r.w, r.h), `${name}: answers in ${r.w} by ${r.h}`).toBeGreaterThanOrEqual(44);
  }
}
/** The look rules at three widths, for a screen that is open. The text size is the coach's own, so a spec opens the screen once per size. */
export async function looks(page: Page, root: string, { subject = 'drawing', shot }: { subject?: string; /** Keeps a picture of each width under this name. */ shot?: (name: string) => string } = {}) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 812 }); await page.mouse.move(0, 0); await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); await page.waitForTimeout(100);
    if (shot) await page.screenshot({ path: shot(String(width)) });
    expect.soft(await broken(page, root, subject), `${width} points wide`).toEqual([]);
  }
  await page.setViewportSize({ width: 390, height: 812 });
}
/** The whole set: the look rules, then the touch areas. */
export async function rules(page: Page, root: string, options: Parameters<typeof looks>[2] = {}) { await looks(page, root, options); await touch(page, root); }
