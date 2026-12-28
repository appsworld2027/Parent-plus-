// Readable pictures of every comparison, for a person: V6 and the app as they were compared, words included. Only with V6_GALLERY=<folder>; scripts/build-v6-side-by-side.mjs runs it and makes the pages.
// In this mode the point-by-point photographs of pixels.ts are not taken: the ordinary run does that.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { test, type Page } from '@playwright/test';
import { versions } from './notYet';

export const GALLERY = process.env.V6_GALLERY ?? '';
type Drawn = { route: string; subject: string; words: string[] };
export type Portrait = { side: 'v6' | 'app'; jpeg: Buffer; route?: string; subject?: string; /** Sample words of the prototype the test replaced: [what V6 says, what this data makes true]. */ changed?: [string[], string[]]; /** V6's words now, and those of the recorder's or review's sheet when one is open. */ words?: string[]; sheet?: string[]; /** Where the prototype's record sheet stands (seeSheet). */ held?: object };
const drawn = new WeakMap<Page, Drawn>();
let v6Side: Portrait | undefined, appSide: Portrait | undefined; // a sheet, waiting for its other side (seeSheet)
const words = (page: Page, root = '#p1'): Promise<string[]> => page.evaluate(sel => { const out: string[] = [], box = document.querySelector(sel); if (!box) return out; const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) { const t = (n.textContent ?? '').replace(/\s+/g, ' ').trim(); if (t && !n.parentElement!.closest('svg,.sb,.sim,.frb,.frn')) out.push(t); } return out; }, root);
const held = (page: Page): Promise<object | undefined> => page.evaluate(() => { if (!document.querySelector('#p1 .cr')) return undefined; const { c, o } = (0, eval)('({ c: S.cr ?? {}, o: crO ?? {} })'), at = { step: c.step, mode: c.mode, st: o.st, ai: c.ai?.st, ask: o.ask, fail: o.fail, shr: c.shr }; return Object.fromEntries(Object.entries(at).filter(([, v]) => v)); });
/** Remembers what the prototype said before a test touched it. */
export async function remember(page: Page, route: string) { v6Side = appSide = undefined; if (GALLERY) drawn.set(page, { route, subject: await page.evaluate(() => (0, eval)('S.exp')), words: await words(page) }); }

const HIDE = `.sb,.sim[data-review],.frb,.frn{visibility:hidden!important}*{caret-color:transparent!important}textarea{resize:none!important}
  #p1 .rm .s{animation:none!important;opacity:0!important}#p1 .rm .s:first-child{opacity:1!important}[data-testid=v6-weeks]>*{animation:none!important;opacity:0!important}[data-testid=v6-weeks]>*:first-child{opacity:1!important}`;
/** V6's review tags, which no picture shows. Two are V6's own words and stay: HYPOTHETICAL, and the tag on Google, which is simulated (docs/engineering/AUTH_GOOGLE.md). */
export const markReviewTags = (page: Page) => page.evaluate(() => document.querySelectorAll('.sim').forEach(e => e.toggleAttribute('data-review', !/HYPOTHETICAL/.test(e.textContent!) && !/^Sign up with Google/.test(e.closest('button')?.textContent ?? ''))));
/** The whole length of the screen, up to three phones tall. */
export async function portrait(page: Page, root: string): Promise<Portrait | undefined> {
  const ours = root === '#p1', size = page.viewportSize(); if (!ours && (!size || size.width < 388 || size.width > 390)) return undefined;
  await markReviewTags(page);
  const style = await page.addStyleTag({ content: HIDE });
  const over = await page.evaluate(sel => Math.max(0, ...[...document.querySelector(sel)!.querySelectorAll('*')].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 200).map(e => e.scrollHeight - e.clientHeight)), root), tall = Math.min(812 * 3, 812 + over);
  const long = ours ? await page.addStyleTag({ content: `#p1.phone{height:${tall}px!important}` }) : undefined; if (ours) await page.evaluate(() => (window as unknown as { refit?: () => void }).refit?.()); if (!ours) await page.setViewportSize({ width: size!.width, height: tall });
  await page.waitForTimeout(80); // not the page's own frames: some specs stop its clock
  const held = await page.evaluate(() => document.getAnimations().some(a => a.playState === 'paused'));
  const jpeg = await page.locator(root).screenshot({ type: 'jpeg', quality: 45, animations: held ? 'allow' : 'disabled' });
  await style.evaluate(e => (e as Element).remove()); await long?.evaluate(e => (e as Element).remove()); if (ours) await page.evaluate(() => (window as unknown as { refit?: () => void }).refit?.()); if (!ours && size) await page.setViewportSize(size);
  if (!ours) return { side: 'app', jpeg };
  const was = drawn.get(page), now = await words(page), left = [...now], gone = (was?.words ?? now).filter(w => { const i = left.indexOf(w); if (i >= 0) left.splice(i, 1); return i < 0; });
  return { side: 'v6', jpeg, route: was?.route, subject: was?.subject, changed: [gone, left], words: now, sheet: await words(page, '#p1 .hov.rv') };
}
export function hang(want: Portrait | undefined, got: Portrait | undefined, differences: string[] = [], /** Set: only looked at, under this title. */ looked?: string) {
  if (!GALLERY || !want?.route || !got) return;
  mkdirSync(GALLERY, { recursive: true });
  const { file, title: own } = test.info(), title = looked ?? own, [v6, app] = [want, got].map(p => createHash('sha1').update(p.jpeg).digest('hex').slice(0, 16)), name = `${want.route}-${want.subject}-${createHash('sha1').update(`${file}${title}${v6}${app}`).digest('hex').slice(0, 10)}`;
  writeFileSync(`${GALLERY}/${v6}.jpg`, want.jpeg); writeFileSync(`${GALLERY}/${app}.jpg`, got.jpeg);
  writeFileSync(`${GALLERY}/${name}.json`, JSON.stringify({ route: want.route, subject: want.subject, title, spec: file.split('/').pop(), v6: `${v6}.jpg`, app: `${app}.jpg`, changed: want.changed, words: want.words, sheet: want.sheet, held: want.held, version: versions(want.route).screen, differences, ...(looked && { looked: true }), retry: test.info().retry, taken: Date.now() }));
}
/** A sheet over a screen, on both sides as it was measured: the phone's own window, scrolled where the test left it. The prototype's side waits here for the app's; a worker runs one test at a time. */
const V6_SHEET = /^#p1 \.(cr|hov \.hsh)$/, APP_SHEET = /data-testid=v6-(record-sheet|review-sheet|check)/;
/** Takes the picture when `root` is a sheet, and says so. Only with V6_GALLERY; what is measured is measured before. */
export async function seeSheet(page: Page, root: string): Promise<boolean> {
  const ours = V6_SHEET.test(root), size = page.viewportSize(); if (!GALLERY || !(ours || (v6Side && APP_SHEET.test(root)))) return false;
  if (!ours && (size?.width ?? 0) !== 390) return false;
  const style = await page.addStyleTag({ content: `${HIDE} #p1 *{outline:none!important} /* the ring a script's own tap leaves in the prototype */` }), jpeg = await (ours ? page.locator('#p1') : page).screenshot({ type: 'jpeg', quality: 45 }); await style.evaluate(e => (e as Element).remove());
  if (ours) { v6Side = { side: 'v6', jpeg, route: 'today', subject: drawn.get(page)?.subject, words: await words(page), sheet: await words(page, '#p1 .hov.rv'), held: await held(page) }; appSide = undefined; } else appSide = { side: 'app', jpeg };
  return true;
}
/** Once both sides are there, with what the test found. */
export function hangSheet(differences: string[]) { if (v6Side && appSide) { hang(v6Side, appSide, differences); v6Side = appSide = undefined; } }
/** A pair for the eye alone: nothing on it is measured, and the page says so. */
export async function look(v6: Page, app: Page, route: string, subject: string, title: string) {
  const [want, got] = [await v6.locator('#p1').screenshot({ type: 'jpeg', quality: 45 }), await app.screenshot({ type: 'jpeg', quality: 45 })]; hang({ side: 'v6', jpeg: want, route, subject }, { side: 'app', jpeg: got }, [], title);
}
/** One state of the prototype by itself, for the left side of the founder's page (gallery.states.ts). */
export async function keep(page: Page, id: string, subject: string) {
  const p = (await portrait(page, '#p1'))!, file = `state-${createHash('sha1').update(`${subject} ${id}`).digest('hex').slice(0, 16)}`;
  mkdirSync(GALLERY, { recursive: true }); writeFileSync(`${GALLERY}/${file}.jpg`, p.jpeg); writeFileSync(`${GALLERY}/${file}.json`, JSON.stringify({ state: id, subject, v6: `${file}.jpg`, words: p.words, sheet: p.sheet, held: await held(page) }));
}
