// Lock 4: opens the locked V6 prototype and the real app side by side and measures both the same way.
// Every word the prototype shows must be in the app, at the same place and size (within 2 points), in the same colour, size and weight. Every button too.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test, type Browser, type Page } from '@playwright/test';
import { GALLERY, hang, hangSheet, portrait, remember, seeSheet, type Portrait } from './gallery';
import { hint, html, versions } from './notYet';
import { NO_CASE, isScreen, photoDifferences, photograph, type Photo } from './pixels';

export const LIMIT = 2;
const PHOTO = Symbol('photo'), PORTRAIT = Symbol('portrait'), SCREEN = Symbol('screen');
export type Item = { kind: 'text' | 'button' | 'field' | 'picture'; text: string; x: number; y: number; w: number; h: number; color: string; size: number; weight: number; bg?: string; radius?: number; border?: string;
  /** Position in the document: the order a screen reader meets it. */ order?: number; /** How solid it is once every parent's opacity is applied. */ opacity?: number;
  /** A word of it is under something else or cut off. */ hidden?: boolean; italic?: boolean; underline?: boolean; hint?: { color: string; size: number };
  /** A picture: a small thumbnail of what it shows ('' when it did not load). The same picture at any resolution gives nearly the same one. */ look?: number[];
  /** The shadow under words ('none' without one). */ shadow?: string;
  /** The photograph of the whole screen it was measured on; travels with each item through a spec's own filter or map. */ [PHOTO]?: Photo; [PORTRAIT]?: Portrait; /** The prototype's screen it was measured on. */ [SCREEN]?: string };
/** The prototype has an address of its own: which file and which bottom bar it is, notYet.ts says for each screen. */
const PROTO = 'http://v6.prototype/', screenOf = new WeakMap<Page, string>();
const face = (w: number, f: string) => `@font-face{font-family:'Plus Jakarta Sans';font-weight:${w};src:url(data:font/ttf;base64,${readFileSync(resolve('assets/fonts', f)).toString('base64')})}`;
const FONTS = [[400, '400Regular'], [500, '500Medium'], [600, '600SemiBold'], [700, '700Bold'], [800, '800ExtraBold']].map(([w, n]) => face(w as number, `PlusJakartaSans_${n}.ttf`)).join('');

/** Prototypes left open by earlier tests of this worker. Each keeps its animations and its clock running, and together they slow every later test down. */
const opened = new Map<string, Page[]>();
async function closeEarlier() { const now = test.info().testId, old = [...opened].filter(([id]) => id !== now); for (const [id, pages] of old) { opened.delete(id); await Promise.all(pages.map(p => p.close().catch(() => undefined))); } return now; }
/** The prototype's screen without the drawn phone case (exactly 390 by 812, like the app), on `route`, with every animation held at `ms`. `state` is a line of the prototype's own script. */
/** V6 gives advice about the connection on every failure; the app only when the phone has none (QA-DEF-13507, 05-DECISIONS.md). For a server that refused, the prototype gets the app's sentence; place, size and colour stay V6's. */
export const serverRefused = (v6: Page) => v6.evaluate(() => { const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n = 0;
  for (let t = walk.nextNode(); t; t = walk.nextNode()) if (t.nodeValue === 'Your work is safe. Check your connection and try again.') { t.nodeValue = 'Your work is safe. Please try again in a moment.'; n++; } return n; });
/** Founder, 27 Dec 2026: many painted Indian avatars in place of V6's six small drawings. V6 shows the same pictures, names and two lines here, so the place, size and ground of every avatar is still compared with it. */
const LIBRARY = (f: string) => JSON.parse(readFileSync(resolve('src/library/data', f), 'utf8'));
let faces: { id: string; name: string; urls: { width: number; url: string }[] }[] | undefined;
async function avatars(page: Page, firstTab: 'Today' | 'Home') {
  // Every size, and below the one the app takes for that place (src/library/media.ts, three dots to a point): the same file, or the edges of a small face differ.
  faces ??= (LIBRARY('look.json').avatars as { id: string; name: string }[]).map(a => ({ id: a.id, name: a.name, urls: (LIBRARY('media.json').find((m: { id: string }) => m.id === `avatar/${a.id}`).files as { width: number; path: string }[]).map(f => ({ width: f.width, url: `data:image/webp;base64,${readFileSync(resolve(`public${f.path}`)).toString('base64')}` })) }));
  await page.evaluate(`(all => { AVKEYS.splice(0, 99, ...all.map(a => a.id)); all.forEach(a => { AVD[a.id] = { ...AVD.f1, ...AVD[a.id], n: a.name, urls: a.urls }; });
    let n = 0; av = (key, size, exp) => { const d = AVD[key] || AVD.f1, x = exp || S.exp, id = 'av' + ++n; return '<svg viewBox="0 0 64 64" width="' + size + '" height="' + size + '" role="img" aria-label="' + d.n + ' avatar" style="border-radius:50%"><defs><clipPath id="' + id + '"><circle cx="32" cy="32" r="32"/></clipPath></defs><circle cx="32" cy="32" r="32" fill="' + (PALS[x][S.pal] || PALS[x][0])[1] + '" opacity=".35"/><image href="' + (d.urls.find(f => f.width >= size * 3) || d.urls.at(-1)).url + '" width="64" height="64" preserveAspectRatio="xMidYMid slice" clip-path="url(#' + id + ')"/></svg>'; };
    const lines = [[/likeness\\. .* outfit and accessory\\./, 'likeness. Pick the one you like.'], [/^Other subjects get their own outfit and props automatically\\.$/, 'The big picture on ${firstTab} follows your subject.']], drawn = render;
    render = function () { drawn.apply(this, arguments); document.querySelectorAll('#p1 p.m').forEach(e => { for (const [from, to] of lines) if (from.test(e.textContent)) e.textContent = e.textContent.replace(from, to); }); }; })(${JSON.stringify(faces)})`);
}
export async function prototype(browser: Browser, route: string, { state = '', ms, is = versions(route) }: { state?: string; ms?: number; /** Only the founder's pictures of V6.6 itself ask for a version (gallery.states.ts); a comparison never does. */ is?: ReturnType<typeof versions> } = {}): Promise<Page> {
  const now = await closeEarlier(), page = await browser.newPage({ viewport: { width: 1200, height: 1000 }, ...(GALLERY ? { deviceScaleFactor: 2 } : {}) }); opened.set(now, [...opened.get(now) ?? [], page]);
  await page.route(/^https?:/, r => r.abort());
  await page.route(PROTO, r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: html(is) }));
  await page.goto(PROTO); screenOf.set(page, route);
  await page.addStyleTag({ content: `${FONTS} ${NO_CASE(812)} /* V6-FIX-15 */ #p1 .toast{right:auto!important;width:362px!important} .frb,.frn{display:none!important} /* drawn after the glass cards, or their blur takes some of the button's blue into the photograph; V6's own reference picture shows none */ #p1 .dock{will-change:transform} /* and, as in the app (88eda63d5), no card blurs while the main button stands in the bar: on GitHub the haze still came into one photograph of V6 (#908) */ #p1 .scr:has(~.dock) *{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}` });
  await avatars(page, is.bar === 'V6.5' ? 'Today' : 'Home'); // the app's own sentence names the first tab as the bar does
  // V6-FIX-14, approved 23 Dec 2026: Football's Purple is a little lighter, so the words on its buttons can be read.
  await page.evaluate(`PALS.football[1][0]='#966cf6';S.fr=false;${state};L[1]={route:${JSON.stringify(route)},stack:[]};render()`);
  await page.evaluate(() => { for (let i = 1; i < 50; i++) clearInterval(i); }); // the prototype turns its page tabs by itself every 3 seconds; a comparison holds one still
  await page.evaluate(() => Promise.all([400, 500, 600, 700, 800].map(w => document.fonts.load(`${w} 16px 'Plus Jakarta Sans'`))));
  if (ms !== undefined) await page.evaluate(t => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; }), ms);
  await remember(page, route);
  return page;
}
/** Visible words and buttons inside `root`, measured from its inside top left corner. */
export async function measure(page: Page, root: string): Promise<Item[]> {
  if (root === '#p1') await page.evaluate(() => (window as unknown as { refit?: () => void }).refit?.()); // the prototype with the app's own words in it: V6.5 decides again how close the cards are and where the main button stands
  // QA-DEF-504, 05-DECISIONS section 24: V6 names the next-class band "Next class, open plan", without the day and the hour that stand on it. Its own words, in their order, and then what it opens: the app has to say exactly that.
  await page.evaluate(() => document.querySelectorAll('.nxc') /* the prototype's own class; the app has none */.forEach(e => { const parts = [...e.querySelectorAll('.nx *')].filter(x => x.textContent!.trim() && !/^\W*$/.test(x.textContent!) && ![...x.children].some(c => c.matches('div,span,b,h1,h2,h3,p,small') && !c.matches('[data-cd]')) && !x.matches('[data-cd]')); e.setAttribute('aria-label', [...parts.map(x => x.textContent!.replace(/\s+/g, ' ').trim()), 'open plan'].join(', ')); }));
  // The same for the two cards under "Your page is ready": the words on V6's card, in their order, and then V6's own hidden name of it, both whole.
  await page.evaluate(() => document.querySelectorAll<HTMLElement>('#p1 button.c.sn[aria-label]') /* the prototype's; once, for a page measured twice */.forEach(e => { if (e.dataset.named) return; e.dataset.named = 'yes';
    const said: string[] = []; for (let w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), n = w.nextNode(); n; n = w.nextNode()) if (/[\p{L}\p{N}]/u.test(n.textContent!) && !n.parentElement!.closest('svg')) said.push(n.textContent!.replace(/\s+/g, ' ').trim());
    e.setAttribute('aria-label', [...said, e.getAttribute('aria-label')!].reduce((all, w) => `${all}${/[.!?…]$/.test(all) ? '' : ','} ${w}`)); }));
  // A subject's own words and pictures arrive as separate files; and a card under the pointer is drawn differently (motion.spec.ts).
  if (isScreen(root)) { await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => undefined); await page.mouse.move(0, 0); await page.waitForFunction(() => !document.getAnimations().some(a => a instanceof CSSTransition && a.playState === 'running'), undefined, { timeout: 2000 }).catch(() => undefined); }
  const items: Item[] = await page.evaluate(async sel => {
    // Ask what is really on top at each word, also where the thing on top lets taps through.
    const taps = document.head.appendChild(document.createElement('style')); taps.textContent = '*,*::before,*::after{pointer-events:auto!important}';
    const box = document.querySelector(sel) as HTMLElement, o = box.getBoundingClientRect(), ox = o.x + box.clientLeft, oy = o.y + box.clientTop;
    const round = (n: number) => Math.round(n * 10) / 10, out: any[] = [];
    const seen = (e: Element | null) => { for (; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.5) return false; if (e === box) break; } return true; };
    const all = [...box.querySelectorAll('*')];
    // Every node, words included, in document order (words after a child of their own parent come after that child).
    const nodes: Node[] = []; for (let w = document.createTreeWalker(box), n = w.nextNode(); n; n = w.nextNode()) nodes.push(n);
    const solid = (e: Element | null) => { let o = 1; for (; e && e !== box; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return Math.round(o * 100) / 100; };
    const has = (e: Element | null, pick: (s: CSSStyleDeclaration) => boolean) => { for (; e; e = e.parentElement) { if (pick(getComputedStyle(e))) return true; if (e === box) break; } return false; };
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const text = (n.textContent ?? '').replace(/\s+/g, ' ').trim(); if (!text || !seen(n.parentElement) || n.parentElement!.closest('svg')) continue; // letters drawn inside a picture belong to the picture, which is photographed
      const s = getComputedStyle(n.parentElement!), rects: DOMRect[] = [];
      // Word by word, so the invisible space where a line wraps is not counted.
      for (const m of (n.textContent ?? '').matchAll(/\S+/g)) { const range = document.createRange(); range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length); rects.push(...range.getClientRects()); }
      // Outside the window nothing can be asked; there it is not judged.
      const hidden = rects.some(q => { const top = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!top && !n.parentElement!.contains(top); });
      const x = Math.min(...rects.map(q => q.left)), y = Math.min(...rects.map(q => q.top)), r = { x, y, width: Math.max(...rects.map(q => q.right)) - x, height: Math.max(...rects.map(q => q.bottom)) - y };
      if (r.width) out.push({ kind: 'text', text, x: round(r.x - ox), y: round(r.y - oy), w: round(r.width), h: round(r.height), color: s.color, size: parseFloat(s.fontSize), weight: Number(s.fontWeight), order: nodes.indexOf(n), opacity: solid(n.parentElement), hidden, shadow: s.textShadow,
        italic: s.fontStyle !== 'normal', underline: has(n.parentElement, c => c.textDecorationLine.includes('underline')) });
    }
    // Corner radius as drawn (never more than half the box, so a 999 pill and a 15 pill agree) and the border that shows ('' = none).
    const edge = (s: CSSStyleDeclaration, r: DOMRect) => { const v = s.borderTopLeftRadius, n = parseFloat(v) || 0;
      return { radius: round(Math.min(v.endsWith('%') ? n / 100 * r.width : n, r.width / 2, r.height / 2)), border: parseFloat(s.borderTopWidth) && s.borderTopStyle !== 'none' ? s.borderTopColor : '' }; };
    // Without letters drawn inside a picture on it.
    const words = (b: Element) => { const copy = b.cloneNode(true) as Element; copy.querySelectorAll('svg text').forEach(t => t.remove()); return copy.textContent ?? ''; };
    // A checkbox or radio is a button to the person using it, however it is built.
    for (const b of box.querySelectorAll<HTMLElement>('button,a[href],summary,[role=button],[role=link],[role=tab],[role=switch],[role=menuitem],[role=checkbox],[role=radio],input[type=checkbox],input[type=radio]')) {
      if (!seen(b)) continue; const r = b.getBoundingClientRect(), s = getComputedStyle(b);
      out.push({ kind: 'button', text: b.getAttribute('aria-label') || ((b as HTMLInputElement).labels?.[0]?.textContent ?? words(b)).trim(), x: round(r.x - ox), y: round(r.y - oy), w: round(r.width), h: round(r.height), color: '', size: 0, weight: 0, bg: s.backgroundColor, ...edge(s, r), order: nodes.indexOf(b), opacity: solid(b) });
    }
    for (const f of box.querySelectorAll<HTMLInputElement>('input:not([type=checkbox]):not([type=radio]),textarea')) {
      if (!seen(f)) continue; const r = f.getBoundingClientRect(), s = getComputedStyle(f);
      const p = getComputedStyle(f, '::placeholder');
      out.push({ kind: 'field', text: f.placeholder || f.getAttribute('aria-label'), x: round(r.x - ox), y: round(r.y - oy), w: round(r.width), h: round(r.height), color: s.color, size: parseFloat(s.fontSize), weight: Number(s.fontWeight), bg: s.backgroundColor, ...edge(s, r),
        order: nodes.indexOf(f), opacity: solid(f), hint: f.placeholder ? { color: p.color, size: parseFloat(p.fontSize) } : undefined });
    }
    // What a picture shows, as 8 by 8 pixels of it: the same whether it came as data or from an address, small or large.
    const shape = new Map<string, number>();
    const thumb = async (src: string) => {
      const img = new Image(); if (!src.startsWith('data:') && !src.startsWith('file:')) img.crossOrigin = 'anonymous';
      img.src = src;
      try { await img.decode(); shape.set(src, img.naturalHeight / img.naturalWidth); const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d')!; g.drawImage(img, 0, 0, 8, 8); return [...g.getImageData(0, 0, 8, 8).data]; } catch { return []; }
    };
    for (const e of all) {
      const s = getComputedStyle(e), src = e instanceof HTMLImageElement ? e.currentSrc || e.src : /url\("(.*?)"\)/.exec(s.backgroundImage)?.[1];
      // Decoration that screen readers are told to skip is looked at by eye (the two sides draw it differently).
      if (!src || !seen(e) || e.closest('[aria-hidden=true]')) continue;
      // The part of it that shows: a picture is often larger than the box that crops it.
      // A picture is painted inside its own border, and a box that crops it does so inside that box's border.
      const inside = (el: Element) => { const q = el.getBoundingClientRect(), c = getComputedStyle(el), n = (v: string) => parseFloat(v) || 0;
        return { left: q.left + n(c.borderLeftWidth), top: q.top + n(c.borderTopWidth), right: q.right - n(c.borderRightWidth), bottom: q.bottom - n(c.borderBottomWidth) }; };
      const r = inside(e); let l = r.left, t = r.top, x2 = r.right, y2 = r.bottom;
      for (let up = e.parentElement; up && up !== box; up = up.parentElement) if (getComputedStyle(up).overflow !== 'visible') { const q = inside(up); l = Math.max(l, q.left); t = Math.max(t, q.top); x2 = Math.min(x2, q.right); y2 = Math.min(y2, q.bottom); }
      if (x2 <= l || y2 <= t) continue;
      const look = await thumb(src);
      // Scaled to the box's width, a background is one tile of the picture; what the browser repeats under it is not the picture.
      if (!(e instanceof HTMLImageElement) && /^100%( auto)?$/.test(s.backgroundSize) && shape.has(src)) y2 = Math.min(y2, r.top + (r.right - r.left) * shape.get(src)!);
      // Its own name, or that of the control that holds it (V6 paints a picture on the button itself; the app puts it just inside).
      const held = e.parentElement?.closest('button,[role=button],[role=img]');
      const name = e.getAttribute('alt') || e.getAttribute('aria-label') || (held && held !== box && box.contains(held) && held.getAttribute('aria-label')) || '';
      out.push({ kind: 'picture', text: name, x: round(l - ox), y: round(t - oy), w: round(x2 - l), h: round(y2 - t), color: '', size: 0, weight: 0, order: nodes.indexOf(e), opacity: solid(e), look });
    }
    taps.remove();
    return out;
  }, root);
  if (GALLERY) { if (await seeSheet(page, root)) return items; const seen = isScreen(root) || root.startsWith('#p1 .cap') ? await portrait(page, isScreen(root) ? root : '#p1') : undefined; // a sheet of V6 is shown with the screen behind it
    return seen ? items.map(i => ({ ...i, [PORTRAIT]: seen })) : items; }
  const photo = isScreen(root) ? await photograph(page, root) : undefined, screen = screenOf.get(page);
  return photo || screen ? items.map(i => ({ ...i, ...(photo && { [PHOTO]: photo }), ...(screen && { [SCREEN]: screen }) })) : items;
}
const rgba = (c = '') => { const n = (c.match(/[\d.]+/g) ?? []).map(Number); return n.length < 4 ? [...n, 1] : n; };
const sameColour = (a?: string, b?: string) => { const [p, q] = [rgba(a), rgba(b)]; return (p[3] === 0 && q[3] === 0) || p.every((v, i) => Math.abs(v - q[i]) <= (i === 3 ? 0.02 : 3)); };
// Measurements are kept to a tenth of a point, so their difference is too (256.1 - 254.1 is not exactly 2 to a computer).
const apart = (a: number, b: number) => Math.round(Math.abs(a - b) * 10) / 10;
const borderOf = (c = '') => (!c || rgba(c)[3] === 0 ? 'none' : c);
/** What differs, in plain words. `skip` lists words that belong to the phone, not the app. `added`: the exact words of each control that a recorded decision added to V6; those are left out, with the place they cover. */
export function differences(want: Item[], all: Item[], skip: string[] = [], added?: string | string[]): string[] {
  const names = added === undefined ? [] : [added].flat(), extra = all.filter(i => names.includes(i.text)), got = all.filter(i => !extra.includes(i));
  const left = [...got], out: string[] = [], met: Partial<Record<Item['kind'], Item[]>> = {};
  for (const w of [...want].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))) {
    if (skip.includes(w.text)) continue;
    const near = left.filter(g => g.kind === w.kind && g.text === w.text).sort((a, b) => Math.abs(a.y - w.y) + Math.abs(a.x - w.x) - Math.abs(b.y - w.y) - Math.abs(b.x - w.x))[0];
    if (!near) { out.push(`missing ${w.kind} "${w.text}"`); continue; }
    left.splice(left.indexOf(near), 1);
    if (/[\p{L}\p{N}]/u.test(w.text)) { // words are read in order; an icon or a tick on its own says nothing by its place
      const before = (met[w.kind] ??= []).at(-1);
      if (before && (near.order ?? 0) < (before.order ?? 0)) out.push(`"${w.text}" reading order: V6 has it after "${before.text}", the app before`);
      met[w.kind]!.push(near);
    }
    if (Math.abs((near.opacity ?? 1) - (w.opacity ?? 1)) > 0.05) out.push(`"${w.text}" opacity: V6 ${w.opacity}, app ${near.opacity}`);
    if (near.hidden && !w.hidden) out.push(`"${w.text}" is covered or cut off`);
    if (!!near.italic !== !!w.italic) out.push(`"${w.text}" italic: V6 ${!!w.italic}, app ${!!near.italic}`);
    if ((near.shadow ?? 'none') !== (w.shadow ?? 'none')) out.push(`"${w.text}" shadow: V6 ${w.shadow}, app ${near.shadow}`);
    if (!!near.underline !== !!w.underline) out.push(`"${w.text}" underline: V6 ${!!w.underline}, app ${!!near.underline}`);
    if (w.hint && near.hint) { if (!sameColour(near.hint.color, w.hint.color)) out.push(`"${w.text}" placeholder colour: V6 ${w.hint.color}, app ${near.hint.color}`); if (near.hint.size !== w.hint.size) out.push(`"${w.text}" placeholder size: V6 ${w.hint.size}, app ${near.hint.size}`); }
    if (w.kind === 'picture') {
      if (!near.look?.length) out.push(`"${w.text}" picture did not load`);
      else if (w.look?.length && w.look.reduce((sum, v, i) => sum + Math.abs(v - near.look![i]), 0) / w.look.length > 12) out.push(`"${w.text}" picture: the app shows a different one`);
    }
    for (const k of ['x', 'y', 'w', 'h'] as const) if (apart(near[k], w[k]) > LIMIT) out.push(`"${w.text}" ${k}: V6 ${w[k]}, app ${near[k]}`);
    if (w.kind === 'text' || w.kind === 'field') { if (near.size !== w.size) out.push(`"${w.text}" size: V6 ${w.size}, app ${near.size}`); if (Math.min(near.weight, 800) !== Math.min(w.weight, 800)) out.push(`"${w.text}" weight: V6 ${w.weight}, app ${near.weight}`); if (!sameColour(near.color, w.color)) out.push(`"${w.text}" colour: V6 ${w.color}, app ${near.color}`); }
    if ((w.kind === 'button' || w.kind === 'field') && !sameColour(near.bg, w.bg)) out.push(`"${w.text}" background: V6 ${w.bg}, app ${near.bg}`);
    if (w.kind === 'button' || w.kind === 'field') {
      if (apart(near.radius ?? 0, w.radius ?? 0) > LIMIT) out.push(`"${w.text}" corner radius: V6 ${w.radius}, app ${near.radius}`);
      const [a, b] = [borderOf(w.border), borderOf(near.border)];
      if (a !== b && (a === 'none' || b === 'none' || !sameColour(a, b))) out.push(`"${w.text}" border: V6 ${a}, app ${b}`);
    }
  }
  for (const g of left) out.push(`not in V6: ${g.kind} "${g.text}"`);
  hang(want[0]?.[PORTRAIT], all[0]?.[PORTRAIT], out); hangSheet(out);
  const every = [...out, ...photoDifferences(want[0]?.[PHOTO], got[0]?.[PHOTO], extra)], why = every.length ? hint(want[0]?.[SCREEN] ?? '') : undefined;
  if (why) console.log(why);
  return every;
}
