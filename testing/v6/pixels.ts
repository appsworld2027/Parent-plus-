// Lock 4, the picture check: the same screen photographed in the prototype and in the app at the same size, and compared point by point.
// compare.ts measures words, buttons and pictures; this sees everything else: gradients, shadows, backgrounds, glow, blur, faded areas, wrong pictures.
// Words are made invisible in both photographs, because compare.ts already checks each one (place, size, weight, colour, shadow). So smoothing of letters needs no tolerance here.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { deflateSync, inflateSync } from 'node:zlib';
import { test, type Page } from '@playwright/test';
import { markReviewTags } from './gallery';

/** Same as LIMIT in compare.ts: a thing may sit up to 2 points away. */
const REACH = 2;
/** Of 255. Two gradients drawn by CSS and by SVG differ by 1 or 2 through rounding; an eye does not see 3. */
const TONE = 3;
/** Under the glow of Record the same edge 1 point lower also has a slightly other tint (measured: 4 to 6 of 255). Only there, and only for a colour that is looked for beside its place. */
const TINT = 6, SPREAD = 16;
/** Fewer different points than this close together are the edge of a curve, not a fault (a 4 by 4 dot is 16). */
const SPECK = 12;
const WIDTH = 390, HEIGHT = 812;

export type Shot = { w: number; h: number; rgb: Uint8Array; /** Where the glow of Record lies (V6.6). */ glow?: { x: number; y: number; w: number; h: number } };
/** The screen as it opens, and the same screen on a phone tall enough to show all of it (left out when everything already fits). */
export type Photo = { seen: Shot; whole?: Shot; /** How far it scrolls. */ over?: number };

// ---------- PNG, 8 bits a colour, as Chromium writes it ----------
export function decode(png: Buffer): Shot {
  let at = 8, w = 0, h = 0, n = 3; const parts: Buffer[] = [];
  while (at < png.length) {
    const size = png.readUInt32BE(at), type = png.toString('latin1', at + 4, at + 8), body = png.subarray(at + 8, at + 8 + size);
    if (type === 'IHDR') { w = body.readUInt32BE(0); h = body.readUInt32BE(4); n = body[9] === 6 ? 4 : 3; if (body[8] !== 8 || (body[9] !== 6 && body[9] !== 2) || body[12]) throw new Error('A kind of PNG this check does not read.'); }
    if (type === 'IDAT') parts.push(body);
    at += 12 + size;
  }
  const raw = inflateSync(Buffer.concat(parts)), line = w * n, out = new Uint8Array(line * h), rgb = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    const kind = raw[y * (line + 1)], from = y * (line + 1) + 1, to = y * line;
    for (let x = 0; x < line; x++) {
      const a = x >= n ? out[to + x - n] : 0, b = y ? out[to + x - line] : 0, c = x >= n && y ? out[to + x - line - n] : 0;
      let guess = 0;
      if (kind === 1) guess = a; else if (kind === 2) guess = b; else if (kind === 3) guess = (a + b) >> 1;
      else if (kind === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); guess = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[to + x] = raw[from + x] + guess;
    }
  }
  for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) rgb[i * 3 + k] = out[i * n + k];
  return { w, h, rgb };
}
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export function encode({ w, h, rgb }: Shot): Buffer {
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1);
  const chunk = (type: string, body: Buffer) => { const all = Buffer.concat([Buffer.from(type, 'latin1'), body]); let c = 0xffffffff; for (const b of all) c = CRC[(c ^ b) & 255] ^ (c >>> 8); const out = Buffer.alloc(all.length + 8); out.writeUInt32BE(body.length, 0); all.copy(out, 4); out.writeUInt32BE((c ^ 0xffffffff) >>> 0, all.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// ---------- taking the photographs ----------
/** Whole screens only: the prototype's phone, or one screen of the app. A single part has no page behind it to compare. */
export const isScreen = (root: string) => root === '#p1' || /^\[data-testid="?v6-/.test(root);
const QUIET = `*,*::before,*::after,::placeholder{-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;caret-color:transparent!important}
  .sb,[data-review],.frb,.frn{visibility:hidden!important}
  /* A QR code is a real one in the app and a sample in V6 (LANES.md rule 3): its white square is compared, the pattern on it is not. */
  #p1 .qr[data-real] i,[data-testid=v6-code] svg{visibility:hidden!important}
  /* A desktop browser's own drag corner; no phone draws it. */
  textarea{resize:none!important}
  /* The rotating week pictures: both on the first one. What moves when is checked in motion.spec.ts. */
  #p1 .rm .s{animation:none!important;opacity:0!important;transform:none!important}#p1 .rm .s:first-child{opacity:1!important}
  [data-testid=v6-weeks]>*{opacity:0!important;transition:none!important}[data-testid=v6-weeks]>*:first-child{opacity:1!important}`;
/** The prototype draws a phone case around its screen, which makes the screen 388 wide. Without the case it is 390, like the app.
 *  A second phone stands to the right; the shadow of its case would fall on this screen. */
export const NO_CASE = (h: number) => `.phone:not(#p1){visibility:hidden!important;box-shadow:none!important}#p1.phone{border:0!important;border-radius:0!important;box-shadow:none!important;max-height:none!important;width:${WIDTH}px!important;height:${h}px!important}`;
/** The prototype holds each character compressed a second time, coarser than the approved drawing in docs/product/coach-v6/assets that the app uses. For the photograph it shows the approved file.
 *  The four app screens on Welcome are photographs of the finished app (V6-R-49), so V6 shows those files too.
 *  compare.ts has by then compared the app with the prototype's own copy, so a wrong person or subject is still found there. */
async function approvedPictures(page: Page) {
  const shown = await page.evaluate(() => { const all: Record<string, string> = (0, eval)('IMG'), html = document.querySelector('#p1')!.outerHTML; return Object.keys(all).filter(k => /^(hero|shot)_/.test(k) && html.includes(all[k])); });
  for (const key of shown) {
    const file = key.startsWith('shot_') ? resolve(`public${(JSON.parse(readFileSync('src/library/data/media.json', 'utf8')) as { id: string; files: { path: string }[] }[]).find(m => m.id === `screen/${key.slice(5)}`)!.files[0].path}`) : resolve('docs/product/coach-v6/assets', `character_${key.slice(5).replace('gym_', 'gymnastics_').replace(/_(fe)?male$/, m => m.replace('_', '-'))}.jpg`), url = `data:image/jpeg;base64,${readFileSync(file).toString('base64')}`;
    await page.evaluate(async ([k, to]) => {
      const from: string = (0, eval)('IMG')[k];
      for (const e of document.querySelectorAll<HTMLElement>('#p1 *')) { if (e instanceof HTMLImageElement && e.src === from) { e.src = to; await e.decode(); } if (e.style.backgroundImage.includes(from)) { const i = new Image(); i.src = to; await i.decode(); e.style.backgroundImage = `url("${to}")`; } }
    }, [key, url] as const);
  }
}
/** The photograph that still waits for the one it is compared with. */
let waits: { page: Page; test: string; tall: number } | null = null;
/** The two lengths of one comparison may differ by the 2 points everything may; the second photograph then uses the height of the first. Only the second: an earlier comparison or test must not decide it (schedule.spec.ts:14 was unsteady for that). */
function heightOf(page: Page, tall: number): number {
  const now = test.info().testId, other = waits && waits.page !== page && waits.test === now ? waits.tall : null;
  waits = other === null ? { page, test: now, tall } : null;
  return other !== null && Math.abs(tall - other) <= 2 * REACH ? other : tall;
}
export async function photograph(page: Page, root: string): Promise<Photo | undefined> {
  const ours = root === '#p1', size = page.viewportSize();
  // Other phone widths have no prototype to compare with.
  if (!ours && (size?.width !== WIDTH || size.height !== HEIGHT)) return undefined;
  const style = async (css: string) => page.addStyleTag({ content: css });
  const quiet = await style(QUIET);
  // The review tool's tags; HYPOTHETICAL looks like one and is the product's own (V6-R-29).
  await markReviewTags(page);
  // The page snapshot draws V6's sample pattern itself (there is no page address yet), so there the pattern is compared.
  await page.evaluate(() => document.querySelectorAll('.qr').forEach(e => e.toggleAttribute('data-real', !e.closest('.qrw'))));
  if (ours) await approvedPictures(page);
  // The ring around Record never stops (V6.6): on both sides it stands at its start for the picture. How it turns is asked in record-bar.spec.ts.
  const held = await page.evaluate(() => { const ring = (a: Animation) => /^(aring|v6-ring)$/.test((a as CSSAnimation).animationName ?? ''), all = document.getAnimations(), was = all.some(a => a.playState === 'paused' && !ring(a)); all.filter(ring).forEach(a => { a.pause(); a.currentTime = 0; }); return was; });
  const glow = (): Promise<Shot['glow']> => page.evaluate(([sel, more]) => { const box = document.querySelector(sel as string)!, own = box.getBoundingClientRect(), n = more as number, r = [...box.querySelectorAll('[data-v6ring=glow]')].pop()?.getBoundingClientRect();
    return r && r.width ? { x: r.x - own.x - n, y: r.y - own.y - n, w: r.width + 2 * n, h: r.height + 2 * n } : undefined; }, [root, SPREAD] as const);
  const take = async (): Promise<Shot> => ({ ...decode(await page.locator(root).screenshot({ animations: held ? 'allow' : 'disabled' })), glow: await glow() });
  const scrolled = await page.evaluate(sel => { const box = document.querySelector(sel)!; return [...box.querySelectorAll('*')].map(e => (/auto|scroll/.test(getComputedStyle(e).overflowY) ? { over: e.scrollHeight - e.clientHeight, top: e.scrollTop, tall: e.clientHeight } : null)).filter(s => s && s.over > 0 && s.tall > 200) as { over: number; top: number }[]; }, root);
  const photo: Photo = { seen: await take() }, over = Math.max(0, ...scrolled.map(s => s.over)); photo.over = over;
  const tall = heightOf(page, HEIGHT + over); // asked also of a screen that does not scroll: it is one half of a comparison too
  if (over > REACH) {
    let long; if (ours) { long = await style(NO_CASE(tall)); await page.evaluate(() => (window as unknown as { refit?: () => void }).refit?.()); /* V6.5 decides again where the main button stands and how close the cards are, as the app does on a taller phone */ } else await page.setViewportSize({ width: WIDTH, height: tall });
    await page.evaluate(() => new Promise(r => { requestAnimationFrame(() => requestAnimationFrame(r)); }));
    photo.whole = await take();
    if (long) { await long.evaluate(e => (e as Element).remove()); await page.evaluate(() => (window as unknown as { refit?: () => void }).refit?.()); } else { await page.setViewportSize({ width: WIDTH, height: HEIGHT }); await page.evaluate(() => new Promise(r => { requestAnimationFrame(() => requestAnimationFrame(r)); })); }
    await page.evaluate(([sel, tops]) => { const all = [...document.querySelector(sel as string)!.querySelectorAll('*')].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight && e.clientHeight > 200); (tops as number[]).forEach((t, i) => { if (all[i]) all[i].scrollTop = t; }); }, [root, scrolled.map(s => s.top)] as const);
  }
  await quiet.evaluate(e => (e as Element).remove());
  return photo;
}

// ---------- comparing them ----------
/** Is the colour at point i of `one` found in `other` within REACH of that point? Each of red, green and blue may lie anywhere between the darkest and lightest there. */
function found(one: Shot, other: Shot, i: number, h: number, glow?: Place): boolean {
  const { w } = one, x = i % w, y = (i / w) | 0, tone = glow && x >= glow.x && x <= glow.x + glow.w && y >= glow.y && y <= glow.y + glow.h ? TINT : TONE;
  for (let k = 0; k < 3; k++) {
    let low = 255, high = 0;
    for (let ny = Math.max(0, y - REACH); ny <= Math.min(h - 1, y + REACH); ny++) for (let nx = Math.max(0, x - REACH); nx <= Math.min(w - 1, x + REACH); nx++) { const v = other.rgb[(ny * w + nx) * 3 + k]; if (v < low) low = v; if (v > high) high = v; }
    const v = one.rgb[i * 3 + k]; if (v < low - tone || v > high + tone) return false;
  }
  return true;
}
export type Region = { x: number; y: number; w: number; h: number; points: number; v6: string; app: string };
type Place = { x: number; y: number; w: number; h: number };
/** Areas that differ, largest first, except in the places `without`. A point is right when the other photograph has that colour within REACH of it, both ways round. */
export function regions(want: Shot, got: Shot, without: readonly Place[] = []): Region[] {
  const { w } = want, h = Math.min(want.h, got.h), a = want.rgb, b = got.rgb, bad = new Uint8Array(w * h), glow = got.glow ?? want.glow;
  // A point that agrees with the same point of the other photograph needs no search.
  const same = (i: number) => Math.abs(a[i] - b[i]) <= TONE && Math.abs(a[i + 1] - b[i + 1]) <= TONE && Math.abs(a[i + 2] - b[i + 2]) <= TONE;
  for (let i = 0; i < w * h; i++) if (!same(i * 3) && !(found(want, got, i, h, glow) && found(got, want, i, h, glow))) bad[i] = 1;
  for (const p of without) for (let y = Math.max(0, Math.floor(p.y) - 1); y <= Math.min(h - 1, p.y + p.h + 1); y++) for (let x = Math.max(0, Math.floor(p.x) - 1); x <= Math.min(w - 1, p.x + p.w + 1); x++) bad[y * w + x] = 0;
  const seen = new Uint8Array(w * h), out: Region[] = [], hex = (sum: number[], n: number) => `#${sum.map(v => Math.round(v / n).toString(16).padStart(2, '0')).join('')}`;
  for (let start = 0; start < w * h; start++) {
    if (!bad[start] || seen[start]) continue;
    const queue = [start]; seen[start] = 1; let x1 = w, y1 = h, x2 = 0, y2 = 0; const p = [0, 0, 0], q = [0, 0, 0];
    for (let n = 0; n < queue.length; n++) {
      const i = queue[n], x = i % w, y = (i / w) | 0; x1 = Math.min(x1, x); x2 = Math.max(x2, x); y1 = Math.min(y1, y); y2 = Math.max(y2, y);
      for (let k = 0; k < 3; k++) { p[k] += a[i * 3 + k]; q[k] += b[i * 3 + k]; }
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const nx = x + dx, ny = y + dy, m = ny * w + nx; if (nx >= 0 && nx < w && ny >= 0 && ny < h && bad[m] && !seen[m]) { seen[m] = 1; queue.push(m); } }
    }
    if (queue.length >= SPECK) out.push({ x: x1, y: y1, w: x2 - x1 + 1, h: y2 - y1 + 1, points: queue.length, v6: hex(p, queue.length), app: hex(q, queue.length) });
  }
  return out.sort((m, n) => n.points - m.points);
}
/** With V6_PIXELS_OUT=<folder>: V6, the app and the difference next to each other, for a person to look at. */
function keep(name: string, want: Shot, got: Shot, found: Region[]) {
  const dir = process.env.V6_PIXELS_OUT; if (!dir || !found.length) return;
  const h = Math.min(want.h, got.h), { w } = want, rgb = new Uint8Array(w * 3 * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) { const i = (y * w + x) * 3 + k, o = (y * w * 3 + x) * 3 + k; rgb[o] = want.rgb[i]; rgb[o + w * 3] = got.rgb[i]; rgb[o + w * 6] = Math.min(255, Math.abs(want.rgb[i] - got.rgb[i]) * 8); }
  for (const r of found) for (let x = r.x; x < r.x + r.w; x++) for (const y of [r.y, r.y + r.h - 1]) rgb.set([255, 0, 80], (y * w * 3 + x + w * 2) * 3);
  mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/${test.info().titlePath.slice(0, 3).join(' ').replace(/[^\w]+/g, '-')}-${name}.png`, encode({ w: w * 3, h, rgb }));
}
export function photoDifferences(want?: Photo, got?: Photo, without: readonly Place[] = []): string[] {
  if (!want || !got) return [];
  const out: string[] = [];
  const add = (name: string, a: Shot, b: Shot) => {
    if (a.w !== b.w || Math.abs(a.h - b.h) > 2 * REACH) { out.push(`picture, ${name}: V6 is ${a.w} by ${a.h}, the app ${b.w} by ${b.h}`); return; }
    const found = regions(a, b, without); keep(name.replace(/\W+/g, '-'), a, b, found);
    out.push(...found.map(r => `picture, ${name}: ${r.points} points differ at ${r.x},${r.y} (${r.w} by ${r.h}): V6 ${r.v6}, app ${r.app}`));
  };
  add('as it opens', want.seen, got.seen);
  // The first photograph already told; the long one adds what is below the fold.
  if (want.whole && got.whole) add('whole length', want.whole, got.whole);
  else if ((want.whole || got.whole) && Math.abs((want.over ?? 0) - (got.over ?? 0)) > REACH /* the 2 points everything may differ */) out.push(`picture: ${want.whole ? 'V6' : 'the app'} scrolls and ${want.whole ? 'the app' : 'V6'} does not`);
  return out;
}
