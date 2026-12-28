// V6.6 section 5 on the browser's own store (IndexedDB): what stays on the phone, for how long, and what happens when the tab closes in the middle, the phone is full, or the browser has no store. The rules themselves: tests/v66-record-store.test.ts.
// The first part runs the store's own files on an empty page; the second part the whole app.
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { button, openMenu, openToday } from './w6-support';

/** The store's own files as they are, each as a module of one small script. */
const part = (name: string) => `parts['./${name}']=(()=>{const exports={};${ts.transpileModule(readFileSync(`src/v6/record/store/${name}.ts`, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText}
;return exports})();`;
const CODE = `(()=>{const parts={},require=n=>parts[n];${part('store')}${part('browser')}window.Phone={...parts['./store'],...parts['./browser']}})()`;
const EMPTY = 'https://phone.test/';
declare const Phone: any;
/** `ahead`: the phone's clock is that many hours later. */
const ready = async (page: Page, ahead = 0) => { await page.evaluate(CODE); await page.evaluate(h => { const w = window as any; w.store = Phone.phoneStore(Phone.browserShelf(), () => Date.now() + h * 3_600_000); w.sound = (n: number, t = 'audio/webm') => { const b = new Uint8Array(n); for (let i = 0; i < n; i += 65_536) crypto.getRandomValues(b.subarray(i, i + 65_536)); return new Blob([b], { type: t }); }; w.why = (p: Promise<unknown>) => p.then(() => 'kept', (e: any) => e.why ?? String(e)); }, ahead); };
const fresh = async (page: Page, ahead = 0) => { await page.route(EMPTY, r => r.fulfill({ contentType: 'text/html', body: '<title>empty</title>' })); await page.goto(EMPTY); await ready(page, ahead); };
/** Everything the browser holds, read without the store's own rules. */
const inside = (page: Page) => page.evaluate(async () => { const db = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('coachplus-on-this-phone', 1); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onupgradeneeded = () => { r.result.createObjectStore('rows', { keyPath: 'key' }); r.result.createObjectStore('sounds'); }; });
  const t = db.transaction(['rows', 'sounds']), get = <T,>(q: IDBRequest<T>) => new Promise<T>(ok => { q.onsuccess = () => ok(q.result); }), [rows, keys, all] = await Promise.all([get(t.objectStore('rows').getAll()), get(t.objectStore('sounds').getAllKeys()), get(t.objectStore('sounds').getAll())]); db.close();
  return { rows: rows.filter((r: any) => r.kind !== 'left').map((r: any) => ({ key: r.key, parts: r.parts.map((p: any) => [`${r.key}|${p.id}`, p.bytes]) })), sounds: keys.map((k, i) => [k, (all[i] as ArrayBuffer).byteLength]) }; });
const whole = (x: Awaited<ReturnType<typeof inside>>) => expect(x.rows.flatMap(r => r.parts).sort()).toEqual([...x.sounds].sort());

test.describe('the browser’s own store', () => {
  test('a sound and a draft are the same after the page was opened again; 25 hours take the draft, 31 days the sound', async ({ page }) => {
    await fresh(page); await page.evaluate(async () => { const s = (window as any).store; await s.keep('ana', 'r1', new Blob(['la la'], { type: 'audio/webm;codecs=opus' }), 12, 'warm-up.webm'); await s.saveDraft('ana', 'review', { words: 'Aarav balanced' }, [{ id: 'd1', blob: new Blob(['hm'], { type: 'audio/mp4' }), seconds: 3 }]); });
    const seen = () => page.evaluate(async () => { const s = (window as any).store, a = await s.sound('ana', 'r1'), d = await s.draft('ana', 'review'); return [a && [await a.blob.text(), a.blob.type, a.seconds, a.name], d && [d.data.words, await d.sounds[0].blob.text(), d.sounds[0].blob.type], await s.sound('ben', 'r1'), await s.kept('ben')]; });
    await page.reload(); await ready(page); expect(await seen()).toEqual([['la la', 'audio/webm;codecs=opus', 12, 'warm-up.webm'], ['Aarav balanced', 'hm', 'audio/mp4'], null, []]);
    await page.reload(); await ready(page, 25); expect((await seen())[1]).toBeNull(); await page.evaluate(() => (window as any).store.sweep()); expect((await inside(page)).rows.map(r => r.key)).toEqual(['sound|ana|r1']); whole(await inside(page));
    await page.reload(); await ready(page, 31 * 24); expect((await seen())[0]).toBeNull(); await page.evaluate(() => (window as any).store.sweep()); expect(await inside(page)).toEqual({ rows: [], sounds: [] });
  });
  test('the tab closes in the middle of a write: the whole of it is there, or nothing, and what was there before stays', async ({ context }) => {
    const first = await context.newPage(); await fresh(first); await first.evaluate(() => (window as any).store.keep('ana', 'old', (window as any).sound(1000), 1));
    for (const wait of [0, 2, 10, 40]) { const page = await context.newPage(); await fresh(page); await page.evaluate(() => { const w = window as any; for (let i = 0; i < 3; i++) void w.store.keep('ana', `big${i}`, w.sound(12_000_000), 180); void w.store.saveDraft('ana', 'record', { words: 'x' }, [{ id: 'd', blob: w.sound(8_000_000), seconds: 1 }]); }); await first.waitForTimeout(wait); await page.close(); const now = await inside(first); whole(now); expect(now.rows.map(r => r.key)).toContain('sound|ana|old'); }
  });
  test('two windows change the same draft at once: one of them is there, whole', async ({ context }) => {
    const [a, b] = [await context.newPage(), await context.newPage()]; await fresh(a); await fresh(b); const save = (p: Page, n: number) => p.evaluate(async x => { const w = window as any; for (let i = 0; i < 8; i++) await w.why(w.store.saveDraft('ana', 'record', { from: x, i }, [{ id: `s${x}${i % 2}`, blob: w.sound(20_000 + x), seconds: 1 }])); }, n);
    await Promise.all([save(a, 1), save(b, 2)]); const now = await inside(a); whole(now); expect(now.rows).toHaveLength(1);
  });
  test('the phone is full: it says so, nothing half is left, and what was there stays', async ({ page, context }) => {
    await fresh(page); const cdp = await context.newCDPSession(page); await cdp.send('Storage.overrideQuotaForOrigin', { origin: EMPTY.slice(0, -1), quotaSize: 1_000_000 }); // before the first write: Chromium remembers the room it found
    await page.evaluate(() => (window as any).store.keep('ana', 'old', (window as any).sound(1000), 1));
    expect(await page.evaluate(() => { const w = window as any; return w.why(w.store.keep('ana', 'big', w.sound(9_000_000), 180)); })).toBe('full'); expect(await page.evaluate(() => { const w = window as any; return w.why(w.store.saveDraft('ana', 'review', {}, [{ id: 'd', blob: w.sound(9_000_000), seconds: 1 }])); })).toBe('full');
    const now = await inside(page); whole(now); expect(now.rows.map(r => r.key)).toEqual(['sound|ana|old']); await cdp.send('Storage.overrideQuotaForOrigin', { origin: EMPTY.slice(0, -1) });
  });
  for (const [name, how] of [['has no store', 'none'], ['forbids it, as some private windows do', 'forbids'], ['refuses to open it', 'refuses']] as const) test(`a browser that ${name}: nothing breaks, nothing is claimed`, async ({ page }) => {
    await page.addInitScript(h => { const open = h === 'forbids' ? () => { throw new DOMException('no', 'SecurityError'); } : () => { const r: any = { error: new DOMException('A mutation operation was attempted on a database that did not allow mutations.', 'InvalidStateError') }; setTimeout(() => r.onerror?.()); return r; }; Object.defineProperty(window, 'indexedDB', { value: h === 'none' ? undefined : { open } }); }, how); await fresh(page);
    expect(await page.evaluate(async () => { const w = window as any, s = w.store; await s.sweep(); await s.wipe('ana'); await s.only('ana'); await s.remove('ana', 'x'); await s.dropDraft('ana', 'record'); s.arrive('ana'); return [await w.why(s.keep('ana', 'x', w.sound(3), 1)), await w.why(s.saveDraft('ana', 'record', {}, [])), await s.any('ana'), await s.sound('ana', 'x'), await s.kept('ana'), await s.draft('ana', 'record')]; })).toEqual(['blocked', 'blocked', false, null, [], null]);
  });
  test('a store that opens and never ends a step: it is given up, and what was asked after it goes on', async ({ page }) => {
    await page.clock.install(); await page.addInitScript(() => { const q = () => ({}), table = () => ({ getAll: q, get: q, put: q, delete: q }), db = { transaction: () => ({ objectStore: table, abort: () => undefined }), close: () => undefined }; Object.defineProperty(window, 'indexedDB', { value: { open: () => { const r: any = { result: db }; Promise.resolve().then(() => r.onsuccess()); return r; } } }); }); await fresh(page);
    await page.evaluate(() => { const w = window as any, s = w.store; w.out = []; for (const p of [w.why(s.any('ana')), w.why(s.wipe('ana')), w.why(s.dropDraft('ben', 'record')), w.why(s.dropDraft('ben', 'record'))]) p.then((x: string) => w.out.push(x)); }); await page.clock.runFor(41_000); await expect.poll(() => page.evaluate(() => (window as any).out)).toEqual(['failed', 'failed', 'failed', 'failed']);
  });
  test('the browser cleared it: the sound is simply not here, and the next one is kept', async ({ page }) => {
    await fresh(page); expect(await page.evaluate(async () => { const w = window as any; await w.store.keep('ana', 'r1', w.sound(5), 1); await new Promise(ok => { indexedDB.deleteDatabase(Phone.NAME).onsuccess = ok; }); return [await w.store.sound('ana', 'r1'), await w.store.any('ana'), await w.why(w.store.keep('ana', 'r2', w.sound(5), 1)), (await w.store.kept('ana')).length]; })).toEqual([null, false, 'kept', 1]);
  });
});

test.describe('in the app', () => {
  const put = async (page: Page, owner: string) => { await ready(page); await page.evaluate(async o => { const w = window as any; await w.store.keep(o, 'r1', w.sound(500), 5); await w.store.saveDraft(o, 'review', { words: 'Aarav balanced' }, []); }, owner); }, keys = async (page: Page) => (await inside(page)).rows.map(r => r.key).sort();
  const me = (page: Page) => page.evaluate(() => { for (const area of [sessionStorage, localStorage]) for (const v of Object.values({ ...area }) as string[]) { const m = /"user":\{"id":"([^"]+)"/.exec(decodeURIComponent(v.replace(/%(?![0-9A-F]{2})/g, '%25'))); if (m) return m[1]!; } throw new Error('nobody is signed in'); });
  test('signing out asks, says what goes, and then nothing is left; staying keeps it', async ({ page }) => {
    await openToday(page); const id = await me(page); await put(page, id); await openMenu(page); await button(page, /Settings/).click(); await button(page, 'Sign out').click(); await expect(page.getByTestId('v6-sheet')).toContainText('Sound you kept, unfinished recordings and drafts are only on this phone.');
    await button(page, 'Stay signed in').click(); expect(await keys(page)).toHaveLength(2); await button(page, 'Sign out').click(); await button(page, 'Remove and sign out').click(); await expect(button(page, 'I already have an account')).toBeVisible(); expect(await inside(page)).toEqual({ rows: [], sounds: [] });
  });
  test('another coach signs in on the same phone: what the last one left is gone, and the own things stay', async ({ page }) => {
    await page.goto('/'); await put(page, 'coach-before'); expect(await keys(page)).toHaveLength(2); await openToday(page); await put(page, await me(page)); await expect.poll(() => keys(page), { timeout: 10_000 }).toEqual([`draft|${await me(page)}|review`, `sound|${await me(page)}|r1`]);
  });
  test('a second tab where nobody is signed in, and the first one closed and opened again, leave the sound alone; the same coach finds it after signing in', async ({ page, context }) => {
    await openToday(page); const id = await me(page); await put(page, id); const none = (p: Page) => p.evaluate(() => { for (const area of [sessionStorage, localStorage]) for (const k of Object.keys(area)) if (/^sb-/.test(k)) area.removeItem(k); });
    const other = await context.newPage(); await other.goto('/'); await none(other); await other.reload(); await expect(button(other, 'I already have an account')).toBeVisible(); await other.waitForTimeout(500); expect(await keys(other)).toHaveLength(2);
    await page.close(); await other.reload(); await expect(button(other, 'I already have an account')).toBeVisible(); await other.waitForTimeout(500); expect(await keys(other)).toHaveLength(2);
    await openToday(other); await other.waitForTimeout(2_500); expect(await keys(other)).toEqual([`draft|${id}|review`, `sound|${id}|r1`]);
  });;
  test('signed out: a sheet that saves late, or another window, puts nothing back', async ({ page }) => {
    await openToday(page); const id = await me(page); await put(page, id); await openMenu(page); await button(page, /Settings/).click(); await button(page, 'Sign out').click(); await button(page, 'Remove and sign out').click(); await expect(button(page, 'I already have an account')).toBeVisible();
    expect(await page.evaluate(o => { const w = window as any; return w.why(w.store.keep(o, 'late', w.sound(9), 1)); }, id)).toBe('signed-out'); expect(await inside(page)).toEqual({ rows: [], sounds: [] });
  });
  /** From the tap on Sign in to Today, and when the store was first asked after it. */
  const opening = async (page: Page, kind: 'none' | 'full' | 'silent') => {
    if (kind === 'full') { await page.goto('/'); await ready(page); await page.evaluate(async () => { const w = window as any; for (let i = 0; i < 60; i++) await w.store.keep('coach-before', `r${i}`, w.sound(500_000), 60); }); }
    await page.addInitScript(k => { const w = window as any, real = window.indexedDB; w.__asked = []; w.__today = 0; w.__in = 0; Object.defineProperty(window, 'indexedDB', { value: { open: (...a: [string, number]) => { w.__asked.push(performance.now()); return k === 'silent' ? {} : real.open(...a); } } });
      addEventListener('click', e => { if ((e.target as Element).closest?.('button,[role=button]')?.textContent === 'Sign in') w.__in = performance.now(); }, true); new MutationObserver(() => { if (!w.__today && document.querySelector('[data-testid=v6-today]')) w.__today = performance.now(); }).observe(document, { subtree: true, childList: true }); }, kind);
    await openToday(page); const after = () => page.evaluate(() => { const w = window as any; return w.__asked.filter((t: number) => t > w.__in).map((t: number) => Math.round(t - w.__today)); }); await expect.poll(async () => (await after()).length, { timeout: 10_000 }).toBeGreaterThan(0);
    return { today: await page.evaluate(() => Math.round((window as any).__today - (window as any).__in)), asked: (await after())[0] as number };
  };
  for (const [kind, name] of [['none', 'an empty store'], ['full', 'sixty sounds of another coach, 30 MB'], ['silent', 'a store that never answers']] as const) test(`opening the app does not wait for the store: ${name}`, async ({ page }) => {
    const m = await opening(page, kind); console.log(`${name}: Today ${m.today} ms after Sign in, the store asked ${m.asked} ms after Today`); expect(m.today, 'Home looks for an unfinished review as it opens (V6.6-CHG-44), but does not wait for the answer: the third store never gives one').toBeLessThan(2_000); if (kind === 'full') await expect.poll(() => keys(page), { timeout: 10_000 }).toEqual([]);
    await openMenu(page); await button(page, /Settings/).click(); await expect(page.getByTestId('v6-settings')).toBeVisible();
  });
});
