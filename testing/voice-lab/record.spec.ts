// Tab a, Recording, in real Chromium: the pretend microphone plays invented sound, nothing leaves this computer. IDs: docs/product/voice-lab/ACCEPTANCE.md part A.
import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { samplesOf } from '../../admin/voice-lab/wav.ts';
import { test, expect, type LabTest } from './support/lab.ts';
import { recording } from './support/samples.ts';
import { RATE, silence, speechLike, tone, wav } from './support/sound.ts';

const FILES = `${__dirname}/record-files/`, button = (at: Page | Locator, name: string | RegExp) => at.getByRole('button', { name, exact: typeof name === 'string' });
const rows = (tab: Locator) => tab.locator('[data-recording]'), message = (page: Page) => page.locator('#msgtext'), heard = (tab: Locator) => tab.getByTestId('clock');
/** Records with the button until the clock shows this many seconds. */
async function record(tab: Locator, seconds: number, start = 'Record') { await button(tab, start).click(); await expect(heard(tab)).toContainText(`0:0${seconds} `, { timeout: 15_000 }); }
async function stopped(tab: Locator, count = 1) { await button(tab, 'Stop').click(); await expect(rows(tab)).toHaveCount(count); }
const loud = (w: Uint8Array) => { const s = samplesOf(w); return Math.sqrt(s.reduce((n, x) => n + x * x, 0) / s.length); };
const plays = async (audio: Locator) => { await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0.2); };

test('VL-A-15 VL-H-08 before the first recording: what to do, and whose voices', async ({ lab, page }) => {
  const tab = await lab.open(); await expect(tab.getByText('Nothing is recorded yet.')).toBeVisible(); await expect(tab.getByText('Choose a recorder, press Record and say two or three sentences about an invented class.')).toBeVisible(); await expect(page.getByText('Adults’ voices and invented names only.')).toBeVisible(); await expect(button(tab, 'Record')).toBeEnabled();
});
test('VL-A-01 three recorders: what each does, state, where the sound goes, cost and limit; each asks the phone for its own settings', async ({ lab }) => {
  const tab = await lab.open(), want = [['Standard', true], ['Voice focus', { voiceIsolation: true, noiseSuppression: true, autoGainControl: true, echoCancellation: true }], ['Raw', { voiceIsolation: false, noiseSuppression: false, autoGainControl: false, echoCancellation: false }]] as const;
  await expect(tab.getByRole('radio', { name: 'Standard' })).toBeChecked(); let n = 0;
  for (const [name, audio] of want) {
    const o = tab.locator('.recorder', { has: tab.page().getByRole('radio', { name, exact: true }) }); await expect(o).toContainText('✓ Ready'); await expect(o).toContainText('Sound stays on this phone'); await expect(o).toContainText('Free'); await expect(o).toContainText('3 minutes'); await expect(o.getByTestId('does')).not.toBeEmpty();
    await tab.getByRole('radio', { name, exact: true }).check(); await record(tab, 1); await expect(tab.getByRole('radio', { name: 'Raw' })).toBeDisabled(); await stopped(tab, ++n); await expect(rows(tab).first()).toContainText(name); expect((await lab.mic.asked()).at(-1)).toEqual({ audio });
  }
  expect((await lab.stored()).recordings.map(r => r.recorder)).toEqual(['raw', 'focus', 'standard']);
});
test('VL-A-01 a recorder this phone cannot do is not offered and says why', async ({ lab, page }) => {
  await page.addInitScript(() => { navigator.mediaDevices.getSupportedConstraints = () => ({ echoCancellation: false }); }); const tab = await lab.open();
  for (const name of ['Voice focus', 'Raw']) { const o = tab.locator('.recorder', { has: page.getByRole('radio', { name, exact: true }) }); await expect(o).toContainText('✕ Not on this phone'); await expect(o).toContainText('This browser'); await expect(o.getByRole('radio')).toBeDisabled(); } await expect(button(tab, 'Record')).toBeEnabled();
});
test('VL-A-02 record, pause, go on, stop, play: pauses do not count', async ({ lab, page }) => {
  const tab = await lab.open(); await button(tab, 'Record').click(); await expect(button(tab, 'Pause')).toBeVisible();
  const active = await page.evaluate(async () => {
    const wait = (ms: number) => new Promise(r => setTimeout(r, ms)), at = (n: string) => [...document.querySelectorAll<HTMLButtonElement>('#panel-record button')].find(b => b.textContent === n && b.offsetParent)!, clock = () => Number(document.querySelector<HTMLElement>('[data-testid=clock]')!.dataset.seconds);
    let before = clock(); while (clock() === before) await wait(5); let sum = clock(), t = performance.now(); await wait(2000); at('Pause').click(); sum += (performance.now() - t) / 1000; await wait(300); before = clock(); await wait(1200); if (clock() !== before) throw new Error('the clock ran in the pause');
    at('Go on').click(); t = performance.now(); await wait(1500); at('Stop').click(); return sum + (performance.now() - t) / 1000;
  });
  await expect(rows(tab)).toHaveCount(1); const { recordings: [r] } = await lab.stored(), sound = await lab.sound(r.id); expect(Math.abs((sound.length - 44) / 2 / RATE - active)).toBeLessThan(0.3); expect(r).toMatchObject({ whole: true, recorder: 'standard' }); expect(r.quality!.missing).toBeLessThan(0.4); expect(loud(sound)).toBeGreaterThan(500);
  await button(rows(tab).first(), 'Play').click(); await plays(rows(tab).first().locator('audio')); expect(await lab.mic.open()).toBe(0); expect(lab.requests.filter(q => /voice-lab\/(?!options)/.test(q))).toEqual([]);
});
test('VL-A-03 the level moves while somebody talks', async ({ lab }) => {
  const tab = await lab.open(); await button(tab, 'Record').click(); const meter = tab.getByRole('meter', { name: 'How loud' }), seen = new Set<number>(); await expect.poll(async () => { seen.add(await meter.evaluate((m: HTMLMeterElement) => m.value)); return seen.size; }).toBeGreaterThan(3); expect(Math.max(...seen)).toBeGreaterThan(0.4); await expect(tab.getByText('Come closer', { exact: false })).toHaveCount(0); await stopped(tab);
});
test('VL-A-03 silence: come closer, and it goes away after Stop', async ({ lab, page }) => {
  await page.addInitScript(() => { const m = navigator.mediaDevices, ask = m.getUserMedia.bind(m); m.getUserMedia = async w => { const s = await ask(w); s.getAudioTracks().forEach(t => { t.enabled = false; }); return s; }; });
  const tab = await lab.open(); await button(tab, 'Record').click(); await expect(tab.getByRole('status').getByText('Come closer. It is too quiet.')).toBeVisible({ timeout: 8000 }); await stopped(tab); await expect(tab.getByText('Come closer', { exact: false })).toHaveCount(0); await expect(rows(tab).first()).toContainText('100% of the time');
});
test('VL-A-04 a sound file becomes a recording like any other: WAV, M4A, MP3', async ({ lab }) => {
  const tab = await lab.open(), input = tab.locator('input[type=file]'); await expect(button(tab, 'Use a sound file')).toBeVisible();
  for (const [i, f] of [{ name: 'tone.wav', mimeType: 'audio/wav', buffer: Buffer.from(wav(tone(2))) }, `${FILES}tone.m4a`, `${FILES}tone.mp3`].entries()) { await input.setInputFiles(f as string); await expect(rows(tab)).toHaveCount(i + 1); }
  const { recordings } = await lab.stored(); expect(recordings).toHaveLength(3);
  for (const r of recordings) { expect(r).toMatchObject({ whole: true, recorder: 'file' }); expect(Math.abs(r.quality!.seconds - 2)).toBeLessThan(0.1); expect(loud(await lab.sound(r.id))).toBeGreaterThan(500); } await expect(rows(tab).first()).toContainText('Sound file'); await button(rows(tab).first(), 'Play').click(); await plays(rows(tab).first().locator('audio'));
});
test('VL-A-05 no sound in the file: said plainly, nothing kept; longer than 3 minutes: said, nothing cut', async ({ lab, page }) => {
  const tab = await lab.open(), input = tab.locator('input[type=file]');
  for (const f of [{ name: 'a.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('These are words, not sound.') }, { name: 'b.wav', mimeType: 'audio/wav', buffer: Buffer.alloc(0) }, `${FILES}picture-only.mp4`, { name: 'c.wav', mimeType: 'audio/wav', buffer: Buffer.from(wav(silence(0))) }]) { await input.setInputFiles(f as string); await expect(message(page)).toContainText('This file is not a sound that can be read.'); await button(page, 'Close this message').click(); }
  await input.setInputFiles({ name: 'long.wav', mimeType: 'audio/wav', buffer: Buffer.from(wav(silence(181))) }); await expect(message(page)).toContainText('longer than 3 minutes'); expect(await lab.stored()).toMatchObject({ recordings: [], pieces: 0 });
});
test('VL-A-06 a reload in the middle: offered again, at most 3 seconds short; keep it, or delete it', async ({ lab, page }) => {
  let tab = await lab.open(); const cut = tab.locator('[data-cut]'); await button(tab, 'Record').click(); await expect(heard(tab)).toContainText('0:10 ', { timeout: 20_000 }); await page.reload();
  tab = page.locator('#panel-record'); await expect(cut).toHaveCount(1); await expect(cut).toContainText('cut off'); await expect(cut).toContainText('up to 2 seconds'); await expect(rows(tab)).toHaveCount(0); const { recordings: [r] } = await lab.stored(), long = ((await lab.sound(r.id)).length - 44) / 2 / RATE; expect(long).toBeGreaterThan(7); expect(long).toBeLessThan(11.5);
  await button(cut, 'Keep it').click(); await expect(cut).toHaveCount(0); await expect(rows(tab)).toHaveCount(1); await expect(rows(tab).first()).toBeFocused(); expect((await lab.stored()).recordings[0]).toMatchObject({ whole: true, quality: { seconds: long } });
  await lab.give({ recording: recording({ id: 'cut-2', whole: false }), sound: speechLike(3) }); await lab.give({ recording: recording({ id: 'empty', whole: false }), sound: silence(0) }); await page.reload(); await expect(cut).toHaveCount(1); page.once('dialog', d => d.accept()); await button(cut, 'Delete').click(); await expect(cut).toHaveCount(0); expect((await lab.stored()).recordings).toHaveLength(1);
});
test('a recording that runs in another window is not offered as cut off', async ({ lab, page, context }) => {
  const tab = await lab.open(); await record(tab, 2); const other = await context.newPage(); await other.goto(lab.server.page + '/admin/voice.html'); await other.evaluate(t => sessionStorage.setItem('cp_admin', JSON.stringify({ a: t, r: 'r', until: Date.now() + 3_000_000 })), lab.server.token); await other.reload(); await expect(other.locator('#panel-record').getByText('Nothing is recorded yet.')).toBeVisible(); await other.waitForTimeout(500); await expect(other.locator('[data-cut]')).toHaveCount(0); await other.close(); await stopped(tab);
});
for (const [what, take] of [['the headset is pulled', 'pull'], ['a call silences the microphone', 'call']] as const) test(`VL-A-07 ${what}: it ends, what was said is kept, the page says so`, async ({ lab, page }) => {
  const tab = await lab.open(); await record(tab, 3); await lab.mic[take](); await expect(message(page)).toContainText('a call or a pulled headset', { timeout: 6000 }); await expect(rows(tab)).toHaveCount(1); const { recordings: [r] } = await lab.stored(); expect(r.whole).toBe(true); expect(r.quality!.seconds).toBeGreaterThan(2.7); expect(await lab.mic.open()).toBe(0); await expect(button(tab, 'Record')).toBeFocused();
});
test('VL-A-07 silenced for less than 2 seconds: it goes on', async ({ lab }) => { const tab = await lab.open(); await record(tab, 1); await lab.mic.call(); await tab.page().waitForTimeout(1000); await lab.mic.back(); await tab.page().waitForTimeout(2500); await expect(button(tab, 'Stop')).toBeVisible(); await stopped(tab); });
test('locked phone: the open piece is written, and when the page is back it goes on and counts the hole', async ({ lab, page }) => {
  await page.addInitScript(() => { const A = window.AudioContext, w = window as any; w.locks = 0; window.AudioContext = class extends A { constructor() { super(); w.context = this; } } as typeof A; Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { w.locks++; return { release: async () => { w.locks--; } }; } }, configurable: true }); w.hide = (h: boolean) => { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); Object.defineProperty(document, 'visibilityState', { value: h ? 'hidden' : 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }; });
  const tab = await lab.open(); await record(tab, 3); expect(await page.evaluate(() => (window as any).locks)).toBe(1); await page.evaluate(async () => { (window as any).hide(true); await (window as any).context.suspend(); }); const { recordings: [r] } = await lab.stored(); expect(((await lab.sound(r.id)).length - 44) / 2 / RATE).toBeGreaterThan(2.7);
  await page.waitForTimeout(2500); await page.evaluate(() => (window as any).hide(false)); await expect(heard(tab)).toContainText('0:05 ', { timeout: 8000 }); await stopped(tab); const q = (await lab.stored()).recordings[0].quality!; expect(q.missing).toBeGreaterThan(2); expect(q.missing).toBeLessThan(4.5); await expect(rows(tab).first()).toContainText(`${q.missing.toFixed(1)} seconds`); expect(await page.evaluate(() => (window as any).locks)).toBe(0);
});
test('locked phone whose sound does not come back: it ends as after a call and is kept', async ({ lab, page }) => {
  await page.addInitScript(() => { const A = window.AudioContext, w = window as any; window.AudioContext = class extends A { constructor() { super(); w.context = this; } } as typeof A; });
  const tab = await lab.open(); await record(tab, 2); await page.evaluate(async () => { const c = (window as any).context; await c.suspend(); c.resume = async () => undefined; }); await expect(message(page)).toContainText('a call or a pulled headset', { timeout: 9000 }); expect((await lab.stored()).recordings[0]).toMatchObject({ whole: true });
});
for (const [what, name, words] of [['refused', 'NotAllowedError', 'The microphone is not allowed.'], ['none there', 'NotFoundError', 'This device has no microphone.'], ['in use (NotReadableError)', 'NotReadableError', 'The microphone could not be opened. Another app or a call may be using it. Close it and try again.'], ['in use (TrackStartError)', 'TrackStartError', 'The microphone could not be opened. Another app or a call may be using it. Close it and try again.'], ['in use (AbortError)', 'AbortError', 'The microphone could not be opened. Another app or a call may be using it. Close it and try again.']] as const) test(`VL-A-08 microphone ${what}: plain words, a sound file still works`, async ({ lab, page }) => {
  const tab = await lab.open(); await lab.mic.refuse(name); await button(tab, 'Record').click(); await expect(message(page)).toContainText(words); await expect(message(page)).toContainText('Use a sound file'); await expect(button(tab, 'Record')).toBeFocused(); expect((await lab.stored()).recordings).toEqual([]); await tab.locator('input[type=file]').setInputFiles(`${FILES}tone.mp3`); await expect(rows(tab)).toHaveCount(1); await record(tab, 1); await stopped(tab, 2);
});
test('VL-A-09 it stops by itself at 3 minutes, in real time; all of it plays', async ({ lab, page }) => {
  test.setTimeout(260_000); const tab = await lab.open(); await button(tab, 'Record').click(); await expect(message(page)).toContainText('3 minutes are full', { timeout: 215_000 }); await expect(rows(tab)).toHaveCount(1); const { recordings: [r] } = await lab.stored(); expect(r).toMatchObject({ whole: true, quality: { seconds: 180 } }); expect((await lab.sound(r.id)).length).toBe(5_760_044); expect(await lab.mic.open()).toBe(0);
  await button(rows(tab).first(), 'Play').click(); const audio = rows(tab).first().locator('audio'); expect(await audio.evaluate((a: HTMLAudioElement) => a.duration)).toBeCloseTo(180, 1); await audio.evaluate((a: HTMLAudioElement) => { a.currentTime = 178; }); await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.ended), { timeout: 8000 }).toBe(true);
});
test('VL-A-10 the phone is full: it stops, says so, what was saved stays', async ({ lab, page }) => {
  await page.addInitScript(() => { const put = IDBObjectStore.prototype.put; let n = 0; IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...a: [any, any?]) { if (this.name === 'pieces' && ++n > 1) { this.transaction.abort(); throw new DOMException('full', 'QuotaExceededError'); } return put.apply(this, a); } as typeof put; });
  const tab = await lab.open(); await button(tab, 'Record').click(); await expect(message(page)).toContainText('no room left', { timeout: 12_000 }); await expect(message(page)).toContainText('What was saved stays.'); await expect(rows(tab)).toHaveCount(1); expect((await lab.stored()).recordings[0]).toMatchObject({ whole: true, quality: { seconds: 2 } });
});
test('VL-A-11 the quality report: length, missing, too quiet, too loud, noise, and what the phone really switched on', async ({ lab }) => {
  const tab = await lab.open(); await tab.getByRole('radio', { name: 'Raw' }).check(); await record(tab, 2); await stopped(tab); const r = rows(tab).first(); for (const t of ['Length', 'Seconds missing', 'Too quiet', 'Too loud', 'Background noise', 'Noise suppression', 'Voice isolation', 'Automatic level', 'Echo cancellation']) await expect(r.locator('dt', { hasText: t })).toBeVisible();
  const { recordings: [row] } = await lab.stored(), said = (on: boolean | null) => (on === null ? 'the phone does not say' : on ? 'on' : 'off'); await expect(r.locator('dt:text-is("Noise suppression") + dd')).toHaveText(`${said(row.quality!.on.noiseSuppression)} (asked: off)`); await expect(r.locator('dt:text-is("Voice isolation") + dd')).toHaveText(`${said(row.quality!.on.voiceIsolation)} (asked: off)`);
});
test('VL-A-12 compare recorders: the same sentence with each, side by side; one that fails does not stop the rest', async ({ lab, page }) => {
  const tab = await lab.open(); await tab.getByText('Compare recorders', { exact: true }).click(); const box = (id: string) => tab.locator(`[data-compare=${id}]`);
  await record(box('standard'), 2, 'Record with Standard').catch(() => undefined); await button(tab, 'Stop').click(); await expect(box('standard').locator('audio')).toBeVisible(); await expect(button(box('standard'), 'Record with Standard')).toBeFocused();
  await lab.mic.refuse('NotReadableError'); await button(tab, 'Record with Voice focus').click(); await expect(box('focus')).toContainText('The microphone could not be opened. Another app or a call may be using it.');
  await button(tab, 'Record with Raw').click(); await expect(heard(tab)).toContainText('0:02 '); await button(tab, 'Stop').click(); await expect(box('raw').locator('audio')).toBeVisible(); await expect(box('standard').locator('audio')).toBeVisible(); await expect(rows(tab)).toHaveCount(2);
  await page.setViewportSize({ width: 1280, height: 800 }); const [a, b] = [await box('standard').boundingBox(), await box('raw').boundingBox()]; expect(a!.y).toBe(b!.y); await box('raw').locator('audio').evaluate((x: HTMLAudioElement) => x.play()); await plays(box('raw').locator('audio'));
});
test('VL-A-13 offline: recording and playing work as usual, the second time too', async ({ lab, page, context }) => {
  await page.addInitScript(() => { const add = AudioWorklet.prototype.addModule; AudioWorklet.prototype.addModule = async function (this: AudioWorklet, ...a: [string]) { await add.apply(this, a); (window as any).tapIsHere = true; }; });
  const tab = await lab.open(); await expect.poll(() => page.evaluate(() => (window as any).tapIsHere)).toBe(true); await context.setOffline(true); for (const n of [1, 2]) { await record(tab, 1); await stopped(tab, n); } await button(rows(tab).first(), 'Play').click(); await plays(rows(tab).first().locator('audio')); await context.setOffline(false);
});
test('VL-A-14 leaving the tab, or signing out: the microphone goes back, what was said is kept', async ({ lab, page }) => {
  let tab = await lab.open(); await record(tab, 2); await lab.go('results'); await expect.poll(() => lab.mic.open()).toBe(0); await expect(message(page)).toContainText('left'); tab = await lab.go('record'); await expect(rows(tab)).toHaveCount(1); await expect(button(tab, 'Record')).toBeVisible();
  await record(tab, 2); await button(page, 'Sign out').click(); await expect.poll(() => lab.mic.open()).toBe(0); await expect.poll(async () => (await lab.stored()).recordings.filter(r => r.whole).length).toBe(2);
  await lab.open(); await lab.mic.wait(800); await button(page.locator('#panel-record'), 'Record').click(); await lab.go('results'); await page.waitForTimeout(1200); expect(await lab.mic.open()).toBe(0); expect((await lab.stored()).recordings).toHaveLength(2);
});
test('VL-A-08 the tab is left while the phone still asks, and it then gives a fault: nothing is said of another app', async ({ lab, page }) => {
  const tab = await lab.open(); await lab.mic.wait(600); await lab.mic.refuse('AbortError'); await button(tab, 'Record').click(); await lab.go('results'); await page.waitForTimeout(1000); await expect(message(page)).not.toContainText('could not be opened'); expect(await lab.mic.open()).toBe(0); expect((await lab.stored()).recordings).toEqual([]);
});
test('two quick taps on Record make one recording', async ({ lab }) => { const tab = await lab.open(); await button(tab, 'Record').evaluate((b: HTMLButtonElement) => { b.click(); b.click(); }); await expect(heard(tab)).toContainText('0:01 '); expect(await lab.mic.asked()).toHaveLength(1); await stopped(tab); });
test('delete: asked first; sound and row are gone; the focus stays in the list', async ({ lab, page }) => {
  await lab.give({ recording: recording({ id: 'a' }) }); await lab.give({ recording: recording({ id: 'b', at: '2026-12-30T11:00:00.000Z' }) }); const tab = await lab.open(); await expect(rows(tab)).toHaveCount(2);
  page.once('dialog', d => d.dismiss()); await button(rows(tab).first(), 'Delete').click(); await expect(rows(tab)).toHaveCount(2); page.once('dialog', d => d.accept()); await button(rows(tab).first(), 'Delete').click(); await expect(rows(tab)).toHaveCount(1); await expect(rows(tab).first()).toHaveAttribute('data-recording', 'a'); await expect(rows(tab).first()).toBeFocused(); expect((await lab.stored()).pieces).toBe(3);
});
test('VL-H-11 words from the store are text, never HTML', async ({ lab, page }) => { await lab.give({ recording: recording({ recorder: '<img src=x onerror=alert(1)>' }) }); const tab = await lab.open(); await expect(rows(tab).first()).toContainText('<img src=x'); expect(await page.locator('#panel-record img').count()).toBe(0); });
test('VL-I-02 one full round with the keyboard; the focus is never lost', async ({ lab, page }) => {
  const tab = await lab.open(), press = async (name: string) => { await expect(button(tab, name).first()).toBeFocused(); await page.keyboard.press('Enter'); }; await tab.getByRole('radio', { name: 'Standard' }).focus(); await page.keyboard.press('ArrowDown'); await expect(tab.getByRole('radio', { name: 'Voice focus' })).toBeChecked(); await page.keyboard.press('Tab');
  await press('Record'); await expect(button(tab, 'Stop')).toBeFocused(); await page.keyboard.press('Tab'); await press('Pause'); await press('Go on'); await page.keyboard.press('Shift+Tab'); await expect(heard(tab)).toContainText('0:01 '); await press('Stop'); await expect(rows(tab)).toHaveCount(1); await expect(button(tab, 'Record')).toBeFocused(); expect((await lab.stored()).recordings[0].recorder).toBe('focus');
  await button(rows(tab).first(), 'Play').focus(); await page.keyboard.press('Enter'); await expect(rows(tab).first().locator('audio')).toBeFocused();
});
for (const width of [320, 360, 390, 430, 1280]) test(`VL-I-01 VL-I-03 VL-I-04 at ${width} wide: nothing cut off, 44 pixels, axe finds no serious fault, states in words`, async ({ lab, page }) => {
  await page.setViewportSize({ width, height: 800 }); await lab.give({ recording: recording({ id: 'cut', whole: false }), sound: speechLike(3) }); const tab = await lab.open(); await expect(tab.locator('[data-cut]')).toBeVisible(); await tab.getByText('Compare recorders', { exact: true }).click();
  const fits = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(await tab.evaluate(t => [...t.querySelectorAll<HTMLElement>('button,summary,label:has(input[type=radio]),audio')].filter(b => b.offsetParent && b.getClientRects().length).filter(b => { const r = b.getBoundingClientRect(); return r.height < 43.9 || r.width < 43.9 || r.left < 0 || r.right > innerWidth + 0.5 || b.scrollWidth > b.clientWidth + 1; }).map(b => b.textContent))).toEqual([]);
    const a = await new AxeBuilder({ page }).include('#panel-record').analyze(); expect(a.violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
  };
  await fits(); await record(tab, 1); await fits(); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/record-${width}-running.png`, fullPage: true }); await expect(tab.locator('[aria-live] meter, [role=status] meter, [role=status] [data-testid=clock]')).toHaveCount(0); await expect(tab.getByRole('status').getByText('Recording', { exact: true })).toBeVisible(); await stopped(tab); await button(rows(tab).first(), 'Play').click(); await fits(); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/record-${width}.png`, fullPage: true });
});
