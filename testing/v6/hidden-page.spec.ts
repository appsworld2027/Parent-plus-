// V6-R-79, V6-R-77: whatever listens or films gives the microphone and the camera back when the page is hidden, and nothing leaves the phone before the coach's own tap, also not when a time limit runs out (QA-DEF-15055; P357, P314).
// One walk through every place, so that no new one comes in unseen: tests/v6-voice-words.test.ts fails when a file opens a microphone or camera that is not walked here. Chromium's pretend devices, fictional classes.
import { expect, test, type Page } from '@playwright/test';
import { openReview } from './class-review.support';
import { PHONE, allOff, away, openRecord, watch } from './record-support';
import { signIn, tab, toParents, SUBJECTS as CLASSES } from './studentsBackend';
import { SUBJECTS, button, openToday } from './w6-support';
import { SUBJECTS as WEEKS, atStepThree } from './week-support';

test.use({ ...PHONE, permissions: ['microphone', 'camera'] });
const press = (page: Page, name: string | RegExp) => button(page, name).first().click();
/** The review's own test page brings a pretend microphone, a real short tone: its tracks are remembered too. */
const remember = (page: Page) => page.evaluate(() => { const w = window as any, md = navigator.mediaDevices, ask = md.getUserMedia.bind(md); md.getUserMedia = async x => { const s = await ask(x); w.__tracks.push(...s.getTracks()); return s; }; });
const PLACES: readonly (readonly [name: string, start: (page: Page) => Promise<void>])[] = [
  ['Record, sound', async p => { await openToday(p, SUBJECTS[0]); await openRecord(p); await press(p, /^Record audio/); await press(p, 'Start recording'); }],
  ['Record, video', async p => { await openToday(p, SUBJECTS[0]); await openRecord(p); await press(p, /^Record video/); await expect(button(p, 'Flip')).toBeVisible(); await press(p, 'Start recording'); }],
  ['Record, the camera before a video', async p => { await openToday(p, SUBJECTS[0]); await openRecord(p); await press(p, /^Record video/); await expect(button(p, 'Flip')).toBeVisible(); }],
  ['Record, the camera for a photo', async p => { await openToday(p, SUBJECTS[0]); await openRecord(p); await press(p, /^Take a photo/); await expect(button(p, 'Flip')).toBeVisible(); }],
  ['the class review', async p => { await openReview(p); await remember(p); await press(p, 'Start recording'); }],
  ['Feedback, To parents, Voice', async p => { await signIn(p, CLASSES[0], {}); await tab(p, 'Feedback'); await toParents(p); await press(p, '🎙 Voice'); await press(p, 'Record feedback'); }],
  ['Class setup, Tap to speak', async p => { await atStepThree(p, WEEKS[0], { transcript: 'Beginners Monday 4 PM' }); await press(p, 'Tap to speak'); }],
  ['Class setup, the camera', async p => { await atStepThree(p, WEEKS[0]); await press(p, '📷 Photo'); await press(p, 'Tap to open the camera'); }],
];
/** Every timer of half a minute or more, so that a limit can run out at once. */
const limits = (page: Page) => page.addInitScript(() => {
  const w = window as any, set = w.setTimeout.bind(w), clear = w.clearTimeout.bind(w), long = new Map<number, () => void>();
  w.setTimeout = (f: any, ms?: number, ...a: any[]) => { const id = set((...x: any[]) => { long.delete(id); f(...x); }, ms, ...a); if ((ms ?? 0) >= 30_000) long.set(id, () => { clear(id); long.delete(id); f(...a); }); return id; };
  w.clearTimeout = (id: number) => { long.delete(id); clear(id); }; w.__runOut = () => { const all = [...long.values()]; for (const f of all) f(); return all.length; };
});
const alive = (page: Page) => page.evaluate(() => ((window as any).__tracks as MediaStreamTrack[]).filter(t => t.readyState === 'live').length);

for (const [name, start] of PLACES) test(`${name}: hidden, it neither listens nor films, and nothing is sent, also when its time runs out`, async ({ page }) => {
  await watch(page); await limits(page); await start(page); await expect.poll(() => alive(page)).toBeGreaterThan(0); await page.waitForTimeout(700); // it really listens or films
  // From here on every call to the functions and the file store counts, a real one and one a fake server would answer.
  const left: string[] = [], OUT = /\/functions\/v1\/|\/storage\/v1\//; page.on('request', r => { if (OUT.test(r.url())) left.push(r.url()); });
  await page.evaluate(src => { const w = window as any, inner = w.fetch.bind(w), out = new RegExp(src); w.__left = []; Object.defineProperty(w, 'fetch', { configurable: true, value: (i: any, o: any) => { const u = String(i?.url ?? i); if (out.test(u)) w.__left.push(u); return inner(i, o); } }); }, OUT.source);
  const nothing = async () => expect([...left, ...await page.evaluate(() => (window as any).__left as string[])]).toEqual([]);
  await away(page, true); await allOff(page); await page.evaluate(() => (window as any).__runOut()); await page.waitForTimeout(1200); await nothing(); expect(await alive(page)).toBe(0);
  await away(page, false); await page.waitForTimeout(1200); await nothing(); // back again: still only their own tap
});
