// What the tests of Record anything share: a phone with a pretend microphone and camera (Chromium's own), the prototype's sheet without what is in the prototype only, and what became of each microphone and camera the app was given.
import { expect, type Browser, type Page } from '@playwright/test';
import { measure, differences, prototype } from './compare';
import { NOW, PHONE_OWN, type Subject } from './w6-support';

const path = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
export const PHONE = { launchOptions: { ...(path && { executablePath: path }), args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] } };
export const RECORD = 'Record anything: audio, video, photo, file or words', sheet = (page: Page) => page.getByTestId('v6-record-sheet');
export const openRecord = async (page: Page) => { await page.getByTestId('v6-record').click(); await expect(sheet(page)).toBeVisible(); };
/** The clock of these tests stands still; a recording gets longer only by this. */
export const later = (page: Page, seconds: number) => page.clock.setFixedTime(new Date(new Date(NOW).getTime() + seconds * 1000));
/** Call before the page opens: every track the browser gives is remembered, and what the app keeps, sends and makes addresses for. */
export const watch = (page: Page) => page.addInitScript(() => {
  const w = window as any; w.__tracks = []; w.__urls = new Set(); w.__clicks = []; const md = navigator.mediaDevices, ask = md.getUserMedia.bind(md);
  md.getUserMedia = async want => { if (w.__refuse) throw new DOMException('no', w.__refuse); const s = await ask(want); w.__tracks.push(...s.getTracks()); return s; };
  const make = URL.createObjectURL, drop = URL.revokeObjectURL; URL.createObjectURL = o => { const u = make(o); w.__urls.add(u); return u; }; URL.revokeObjectURL = u => { w.__urls.delete(u); drop(u); };
});
/** Every microphone and camera the app was given is off, and at least one was given. */
export const allOff = (page: Page) => expect.poll(() => page.evaluate(() => { const t = (window as any).__tracks as MediaStreamTrack[]; return t.length > 0 && t.every(x => x.readyState === 'ended'); })).toBe(true);
export const urls = (page: Page) => page.evaluate(() => (window as any).__urls.size as number);
export const refuse = (page: Page, name: string | null) => page.evaluate(n => { (window as any).__refuse = n; }, name);
/** As when the coach goes to another app and comes back. */
export const away = (page: Page, on: boolean) => page.evaluate(h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); }, on);
/** What this phone's store holds. */
export const kept = (page: Page): Promise<{ key: string; kind: string; data?: any; sounds?: { id: string; type: string; size: number }[]; type?: string }[]> => page.evaluate(async () => {
  if (!(await indexedDB.databases()).some(d => d.name === 'coachplus-on-this-phone')) return []; const db = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('coachplus-on-this-phone'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  try { const rows = await new Promise<any[]>((ok, no) => { const q = db.transaction('rows').objectStore('rows').getAll(); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); return rows.map(r => ({ key: r.key, kind: r.kind, data: r.data, type: r.blob?.type, sounds: r.sounds?.map((s: any) => ({ id: s.id, type: s.blob.type, size: s.blob.size })) })); } finally { db.close(); }
});
/** The prototype's sheet in the state `act` brings, over the class that is over. SIMULATED and "Go on with a simulated recording" are in the prototype only (master, section 1). */
export async function drawn(browser: Browser, who: Subject, act: string) {
  const v6 = await prototype(browser, 'recs' /* a screen of V6.6: the one behind the sheet is not compared */, { state: `S.exp='${who.proto}';S.theme=0;S.pal=0;setStage(9)` });
  await v6.evaluate(`${act};for(let i=1;i<9999;i++)clearInterval(i)`);
  await v6.evaluate(() => { document.querySelectorAll('#p1 .cr .sim,#p1 .cr .vcam>svg').forEach(e => e.remove()); document.querySelectorAll('#p1 .cr button').forEach(b => { if (/simulated/.test(b.textContent!)) b.remove(); }); document.querySelectorAll('#p1 .cr .cbd .m').forEach(e => { e.innerHTML = e.innerHTML.trim(); });
    /* a switch is named by its own title; what stands under it is read after it */ document.querySelectorAll('#p1 .cr .swr').forEach(b => b.setAttribute('aria-label', b.querySelector('b')!.textContent!)); });
  await v6.addStyleTag({ content: '.cr,.cr *{animation:none!important}' });
  return v6;
}
export async function asDrawn(page: Page, browser: Browser, info: { outputPath: (n: string) => string }, who: Subject, act: string, { skip = [], root = 'v6-record-sheet', edit }: { skip?: string[]; root?: string; edit?: () => void } = {}) {
  const v6 = await drawn(browser, who, act); if (edit) await v6.evaluate(edit); await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.mouse.move(0, 0); await page.screenshot({ path: info.outputPath('app.png') });
  expect(differences(await measure(v6, '#p1 .cr'), await measure(page, `[data-testid=${root}]`), [...PHONE_OWN, ...skip])).toEqual([]); await v6.close();
}
