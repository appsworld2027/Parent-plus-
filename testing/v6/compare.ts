// Lock 4: opens the locked V6 prototype and the real app side by side and measures both the same way.
// Every word the prototype shows must be in the app, at the same place and size (within 2 points), in the same colour, size and weight. Every button too.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Browser, Page } from '@playwright/test';

export const LIMIT = 2;
export type Item = { kind: 'text' | 'button' | 'field'; text: string; x: number; y: number; w: number; h: number; color: string; size: number; weight: number; bg?: string; radius?: number; border?: string };
const PROTO = resolve('docs/product/coach-v6/prototype/coach-plus-v6.html');
const face = (w: number, f: string) => `@font-face{font-family:'Plus Jakarta Sans';font-weight:${w};src:url(data:font/ttf;base64,${readFileSync(resolve('assets/fonts', f)).toString('base64')})}`;
const FONTS = [[400, '400Regular'], [500, '500Medium'], [600, '600SemiBold'], [700, '700Bold'], [800, '800ExtraBold']].map(([w, n]) => face(w as number, `PlusJakartaSans_${n}.ttf`)).join('');

/** The prototype's phone, on `route`, with every animation held at `ms`. `state` is a line of the prototype's own script. */
export async function prototype(browser: Browser, route: string, { state = '', ms }: { state?: string; ms?: number } = {}): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 } });
  await page.route(/^https?:/, r => r.abort());
  await page.goto(`file://${PROTO}`);
  await page.addStyleTag({ content: `${FONTS} .frb,.frn{display:none!important}` });
  await page.evaluate(`S.fr=false;${state};L[1]={route:${JSON.stringify(route)},stack:[]};render()`);
  await page.evaluate(() => Promise.all([400, 500, 600, 700, 800].map(w => document.fonts.load(`${w} 16px 'Plus Jakarta Sans'`))));
  if (ms !== undefined) await page.evaluate(t => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; }), ms);
  return page;
}
/** Visible words and buttons inside `root`, measured from its inside top left corner. */
export function measure(page: Page, root: string): Promise<Item[]> {
  return page.evaluate(sel => {
    const box = document.querySelector(sel) as HTMLElement, o = box.getBoundingClientRect(), ox = o.x + box.clientLeft, oy = o.y + box.clientTop;
    const round = (n: number) => Math.round(n * 10) / 10, out: any[] = [];
    const seen = (e: Element | null) => { for (; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.5) return false; if (e === box) break; } return true; };
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const text = (n.textContent ?? '').replace(/\s+/g, ' ').trim(); if (!text || !seen(n.parentElement)) continue;
      const s = getComputedStyle(n.parentElement!), rects: DOMRect[] = [];
      // Word by word, so the invisible space where a line wraps is not counted.
      for (const m of (n.textContent ?? '').matchAll(/\S+/g)) { const range = document.createRange(); range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length); rects.push(...range.getClientRects()); }
      const x = Math.min(...rects.map(q => q.left)), y = Math.min(...rects.map(q => q.top)), r = { x, y, width: Math.max(...rects.map(q => q.right)) - x, height: Math.max(...rects.map(q => q.bottom)) - y };
      if (r.width) out.push({ kind: 'text', text, x: round(r.x - ox), y: round(r.y - oy), w: round(r.width), h: round(r.height), color: s.color, size: parseFloat(s.fontSize), weight: Number(s.fontWeight) });
    }
    // Corner radius as drawn (never more than half the box, so a 999 pill and a 15 pill agree) and the border that shows ('' = none).
    const edge = (s: CSSStyleDeclaration, r: DOMRect) => { const v = s.borderTopLeftRadius, n = parseFloat(v) || 0;
      return { radius: round(Math.min(v.endsWith('%') ? n / 100 * r.width : n, r.width / 2, r.height / 2)), border: parseFloat(s.borderTopWidth) && s.borderTopStyle !== 'none' ? s.borderTopColor : '' }; };
    // A checkbox or radio is a button to the person using it, however it is built.
    for (const b of box.querySelectorAll<HTMLElement>('button,[role=button],[role=checkbox],[role=radio],input[type=checkbox],input[type=radio]')) {
      if (!seen(b)) continue; const r = b.getBoundingClientRect(), s = getComputedStyle(b);
      out.push({ kind: 'button', text: b.getAttribute('aria-label') || ((b as HTMLInputElement).labels?.[0]?.textContent ?? b.textContent ?? '').trim(), x: round(r.x - ox), y: round(r.y - oy), w: round(r.width), h: round(r.height), color: '', size: 0, weight: 0, bg: s.backgroundColor, ...edge(s, r) });
    }
    for (const f of box.querySelectorAll<HTMLInputElement>('input:not([type=checkbox]):not([type=radio]),textarea')) {
      if (!seen(f)) continue; const r = f.getBoundingClientRect(), s = getComputedStyle(f);
      out.push({ kind: 'field', text: f.placeholder || f.getAttribute('aria-label'), x: round(r.x - ox), y: round(r.y - oy), w: round(r.width), h: round(r.height), color: s.color, size: parseFloat(s.fontSize), weight: Number(s.fontWeight), bg: s.backgroundColor, ...edge(s, r) });
    }
    return out;
  }, root);
}
const rgba = (c = '') => { const n = (c.match(/[\d.]+/g) ?? []).map(Number); return n.length < 4 ? [...n, 1] : n; };
const sameColour = (a?: string, b?: string) => { const [p, q] = [rgba(a), rgba(b)]; return (p[3] === 0 && q[3] === 0) || p.every((v, i) => Math.abs(v - q[i]) <= (i === 3 ? 0.02 : 3)); };
const borderOf = (c = '') => (!c || rgba(c)[3] === 0 ? 'none' : c);
/** What differs, in plain words. `skip` lists words that belong to the phone, not the app. */
export function differences(want: Item[], got: Item[], skip: string[] = []): string[] {
  const left = [...got], out: string[] = [];
  for (const w of want) {
    if (skip.includes(w.text)) continue;
    const near = left.filter(g => g.kind === w.kind && g.text === w.text).sort((a, b) => Math.abs(a.y - w.y) + Math.abs(a.x - w.x) - Math.abs(b.y - w.y) - Math.abs(b.x - w.x))[0];
    if (!near) { out.push(`missing ${w.kind} "${w.text}"`); continue; }
    left.splice(left.indexOf(near), 1);
    for (const k of ['x', 'y', 'w', 'h'] as const) if (Math.abs(near[k] - w[k]) > LIMIT) out.push(`"${w.text}" ${k}: V6 ${w[k]}, app ${near[k]}`);
    if (w.kind !== 'button') { if (near.size !== w.size) out.push(`"${w.text}" size: V6 ${w.size}, app ${near.size}`); if (Math.min(near.weight, 800) !== Math.min(w.weight, 800)) out.push(`"${w.text}" weight: V6 ${w.weight}, app ${near.weight}`); if (!sameColour(near.color, w.color)) out.push(`"${w.text}" colour: V6 ${w.color}, app ${near.color}`); }
    if (w.kind !== 'text' && !sameColour(near.bg, w.bg)) out.push(`"${w.text}" background: V6 ${w.bg}, app ${near.bg}`);
    if (w.kind !== 'text') {
      if (Math.abs((near.radius ?? 0) - (w.radius ?? 0)) > LIMIT) out.push(`"${w.text}" corner radius: V6 ${w.radius}, app ${near.radius}`);
      const [a, b] = [borderOf(w.border), borderOf(near.border)];
      if (a !== b && (a === 'none' || b === 'none' || !sameColour(a, b))) out.push(`"${w.text}" border: V6 ${a}, app ${b}`);
    }
  }
  for (const g of left) out.push(`not in V6: ${g.kind} "${g.text}"`);
  return out;
}
