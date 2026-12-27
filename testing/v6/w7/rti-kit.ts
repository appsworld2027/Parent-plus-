// W7 round 8, lane RTI: what a screen reader would say, and a person who has only a keyboard.
import { appendFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
export const OUT = '/tmp/claude-0/s/088294314898/scratchpad/rti/';
export const say = (file: string, o: object, max = 600) => { appendFileSync(`${OUT}${file}.jsonl`, JSON.stringify(o) + '\n'); console.log(JSON.stringify(o).slice(0, max)); };
/** Keeps every page title, every address put in the history, every live message and every move of the focus, with its time. Survives a reload (sessionStorage). */
export const listen = (page: Page) => page.addInitScript(() => {
  const K = '__rti', w = window as any, all: any[] = JSON.parse(sessionStorage.getItem(K) ?? '[]'), t0 = Date.now();
  const add = (kind: string, words: string) => { all.push([Math.round(Date.now() - t0), kind, words]); try { sessionStorage.setItem(K, JSON.stringify(all.slice(-900))); } catch { /* full */ } }; w.__rti = all;
  const own = Object.getOwnPropertyDescriptor(Document.prototype, 'title')!; Object.defineProperty(document, 'title', { configurable: true, get: () => own.get!.call(document), set: v => { if (own.get!.call(document) !== v) add('title', String(v)); own.set!.call(document, v); } });
  for (const f of ['pushState', 'replaceState'] as const) { const was = history[f].bind(history); (history as any)[f] = (s: any, x: any, u: any) => { was(s, x, u); add('address', `${location.pathname}${location.search}${location.hash} ${JSON.stringify(s)}`); }; }
  document.addEventListener('focusin', e => { const x = e.target as HTMLElement; add('focus', `${x.getAttribute('role') ?? x.tagName.toLowerCase()}: ${(x.getAttribute('aria-label') ?? x.textContent ?? '').slice(0, 80)}`); });
  const LIVE = '[aria-live=polite],[aria-live=assertive],[role=alert],[role=status]', last = new WeakMap<Element, string>();
  const look = () => document.querySelectorAll(LIVE).forEach(e => { const s = (e.textContent ?? '').trim(); if (s !== (last.get(e) ?? '')) { last.set(e, s); if (s && !e.closest('[aria-hidden=true]')) add('live', `${e.getAttribute('role') ?? e.getAttribute('aria-live')}: ${s.slice(0, 160)}`); } });
  const start = () => { new MutationObserver(look).observe(document.documentElement, { subtree: true, childList: true, characterData: true }); look(); }; if (document.documentElement) start(); else document.addEventListener('DOMContentLoaded', start);
});
export const heard = (page: Page): Promise<[number, string, string][]> => page.evaluate(() => (window as any).__rti);
/** Role, name, state of the focused control, and whether the ring can be seen. */
export const at = (page: Page) => page.evaluate(() => { const e = document.activeElement as HTMLElement | null; if (!e || e === document.body) return { role: 'NOTHING', name: '', state: '', ring: false, y: -1, x: -1, sheet: false, seen: false };
  const r = e.getBoundingClientRect(), s = getComputedStyle(e), by = document.querySelector(`label[for="${e.id}"]`), mid = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.x + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.y + r.height / 2)));
  return { role: e.getAttribute('role') ?? e.tagName.toLowerCase(), name: (e.getAttribute('aria-label') || (e.id && by?.textContent) || e.textContent || (e as any).placeholder || '').trim().slice(0, 90), state: ['aria-checked', 'aria-pressed', 'aria-selected', 'aria-expanded', 'aria-current', 'aria-disabled', 'aria-invalid', 'aria-describedby'].map(a => e.getAttribute(a) && `${a.slice(5)}=${e.getAttribute(a)}`).filter(Boolean).join(), ring: s.outlineStyle !== 'none' && s.outlineWidth !== '0px', y: Math.round(r.y), x: Math.round(r.x), sheet: !!e.closest('[data-testid=v6-sheet]'), seen: !!mid && (e.contains(mid) || mid.contains(e)) }; });
export const flat = (a: Awaited<ReturnType<typeof at>>) => `${a.role} "${a.name}"${a.state ? ` (${a.state})` : ''}`;
/** Goes there with Tab only. Gives the names passed on the way; throws when it is not found. */
export async function tabTo(page: Page, name: string | RegExp, o: { max?: number; nth?: number; back?: boolean } = {}) {
  const way: string[] = []; let left = o.nth ?? 0;
  for (let i = 0; i < (o.max ?? 80); i++) { const a = await at(page); if (i > 0 || a.role !== 'main') { way.push(flat(a)); if (typeof name === 'string' ? a.name === name : name.test(a.name)) if (a.role !== 'main' && left-- <= 0) return { way, a }; } await page.keyboard.press(o.back ? 'Shift+Tab' : 'Tab'); }
  throw new Error(`not reached with Tab: ${name}; way: ${way.slice(0, 40).join(' > ')}`);
}
export const go = async (page: Page, name: string | RegExp, o: { max?: number; nth?: number; key?: string; wait?: number; back?: boolean } = {}) => { const r = await tabTo(page, name, o); await page.keyboard.press(o.key ?? 'Enter'); await page.waitForTimeout(o.wait ?? 900); return r; };
export const type = async (page: Page, name: string | RegExp, words: string) => { await tabTo(page, name); await page.keyboard.press('Control+A'); await page.keyboard.type(words); };
/** Every stop of Tab on this screen once round: control, place, ring; and where the order runs against the page. */
export async function round(page: Page) {
  const list: Awaited<ReturnType<typeof at>>[] = [], first: string[] = []; let trapped = true;
  for (let i = 0; i < 90; i++) { await page.keyboard.press('Tab'); const a = await at(page); const id = await page.evaluate(() => { const e = document.activeElement as any; return e === document.body ? 'body' : (e.__n ??= Math.random().toString(36)); }); if (id === 'body') { trapped = false; break; } if (first.includes(id)) break; first.push(id); list.push(a); }
  return { stops: list.length, noRing: list.filter(a => !a.ring).map(flat), noName: list.filter(a => !a.name).length, hidden: list.filter(a => !a.seen).map(flat), order: list.map(flat), leaves: !trapped };
}
