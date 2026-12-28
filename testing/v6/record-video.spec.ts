// V6.6-CHG-33, V6-SHT-05 to 09, 11, 22, 25: the camera, a chosen file, Discard with Undo, with Chromium's own pretend camera, beside the locked prototype. The picture is Chromium's drawn one; fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { SUBJECTS, button, openToday, type Subject } from './w6-support';
import { PHONE, allOff, asDrawn, away, kept, later, openRecord, refuse, sheet, urls, watch } from './record-support';

test.use(PHONE);
const open = async (page: Page, who: Subject = SUBJECTS[0]) => { await watch(page); await openToday(page, who); await openRecord(page); await expect(button(page, /^Record video/)).toBeEnabled(); };
const camera = async (page: Page) => { await button(page, /^Record video/).click(); await expect(button(page, 'Flip')).toBeVisible(); }, film = async (page: Page) => { await button(page, 'Start recording').click(); await expect(page.getByText('● Recording on this device')).toBeVisible(); };
const check = (page: Page) => page.getByTestId('v6-check'), timer = (page: Page) => page.getByRole('timer'), live = (page: Page) => page.getByTestId('v6-camera').locator('video');
const choose = async (page: Page, file: { name: string; mimeType: string; buffer: Buffer }) => { const [c] = await Promise.all([page.waitForEvent('filechooser'), sheet(page).getByRole('button', { name: /^(Choose a file|Files)$/ }).last().click()]); await c.setFiles(file); };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64'), PDF = Buffer.from('%PDF-1.4\n%fictional\n');
/** One second of a quiet tone. */
const WAV = (() => { const n = 8000, b = Buffer.alloc(44 + n); b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40); for (let i = 0; i < n; i++) b[44 + i] = 128 + 20 * Math.sin(i / 3); return b; })();

for (const who of SUBJECTS) test(`${who.id}: the camera ready, recording, paused, and for a photo, stand as V6 draws them`, async ({ page, browser }, info) => {
  test.setTimeout(120_000); await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, who); const REAL = 'S.cr.sim=false;S.cr.real=true;crO.st=', flip = "crO.st='live';S.cr.sim=false;render()";
  await camera(page); await asDrawn(page, browser, info, who, `act('crdemo:cam',1);${flip}`);
  await film(page); await asDrawn(page, browser, info, who, `act('crdemo:cam',1);act('crgo',1)`);
  await button(page, 'Pause recording').click(); await asDrawn(page, browser, info, who, `act('crdemo:cam',1);act('crgo',1);act('crpause',1)`);
  await button(page, 'Discard').click(); await expect(page.getByText('Video discarded')).toBeVisible(); await allOff(page);
  await button(page, /^Take a photo/).click(); await expect(button(page, 'Flip')).toBeVisible(); await asDrawn(page, browser, info, who, `act('crdemo:cam',1);S.cr.mode='photo';${flip}`);
});
test('a video: the time without the pause, the end at 2 minutes, the camera off, and its sound beside it', async ({ page }) => {
  await open(page); await camera(page); await film(page); await page.waitForTimeout(600); await later(page, 7); await expect(timer(page)).toHaveText('0:07'); await button(page, 'Pause recording').click(); await later(page, 300); await button(page, 'Resume recording').click(); await later(page, 420); await expect(check(page)).toBeVisible(); await allOff(page);
  await expect(check(page).getByText('0:00 / 2:00')).toBeVisible(); await expect(check(page).getByText('Keep the sound')).toBeVisible(); expect(await kept(page).then(r => r.flatMap(x => x.types))).toEqual([]);
});
test('Flip gives the first camera back and opens the other', async ({ page }) => { await open(page); await camera(page); await button(page, 'Flip').click(); await expect.poll(() => page.evaluate(() => (window as any).__tracks.map((t: MediaStreamTrack) => t.readyState))).toEqual(['ended', 'ended', 'live', 'live']); await button(page, 'Cancel').click(); await allOff(page); });
test('a photo: taken, checked, taken again, left; every picture is let go and no picture is on the phone', async ({ page, browser }, info) => {
  await open(page); const before = await urls(page); await button(page, /^Take a photo/).click(); await expect(button(page, 'Flip')).toBeVisible(); await expect.poll(() => live(page).evaluate(v => (v as HTMLVideoElement).videoWidth)).toBeGreaterThan(0); await button(page, 'Take photo').click(); await expect(check(page)).toBeVisible(); await allOff(page);
  await button(page, 'Take again').click(); await expect(button(page, 'Flip')).toBeVisible(); expect(await urls(page)).toBe(before); await expect.poll(() => live(page).evaluate(v => (v as HTMLVideoElement).videoWidth)).toBeGreaterThan(0); await button(page, 'Take photo').click(); await expect(check(page)).toBeVisible();
  await page.waitForTimeout(1200); expect((await kept(page)).flatMap(r => r.types)).toEqual([]); await button(page, 'Close').click(); await asDrawn(page, browser, info, SUBJECTS[0], `act('crdemo:photo',1);act('crclose',1)`);
  await button(page, 'Finish later').click(); await openRecord(page); await expect(page.getByText('You have an unfinished recording')).toBeVisible(); await asDrawn(page, browser, info, SUBJECTS[0], `act('crdemo:photo',1);S.cr.ctx=null;act('crclose',1);act('crlater',1);act('cropen',1)`); await button(page, 'Continue my draft').click(); await expect(check(page).locator('img')).toBeVisible();
  await button(page, 'Close').click(); await button(page, 'Discard').click(); await expect(sheet(page)).toHaveCount(0); expect(await urls(page)).toBe(before); await expect.poll(() => kept(page)).toEqual([]); await allOff(page);
});
test('Discard on the check: Undo brings it back within 6 seconds, afterwards it is gone from memory', async ({ page, browser }, info) => {
  await open(page); const before = await urls(page); const shoot = async () => { await button(page, /^Take a photo/).click(); await expect(button(page, 'Flip')).toBeVisible(); await expect.poll(() => live(page).evaluate(v => (v as HTMLVideoElement).videoWidth)).toBeGreaterThan(0); await button(page, 'Take photo').click(); await expect(check(page)).toBeVisible(); };
  // For the picture the 6 seconds stand still: a slower machine needs longer to compare it (GitHub, 28 Dec 2026). The second Discard below runs with the real time.
  await page.evaluate(() => { const w = window as any, later = w.setTimeout.bind(w); w.__time = later; w.setTimeout = (f: () => void, ms?: number, ...rest: unknown[]) => (ms === 6000 ? 0 : later(f, ms, ...rest)); });
  await shoot(); await button(page, 'Discard').click(); await expect(page.getByText('Photo discarded')).toBeVisible(); await asDrawn(page, browser, info, SUBJECTS[0], `act('crdemo:photo',1);act('crdisc',1)`); await button(page, 'Undo').click(); await expect(check(page).locator('img')).toBeVisible(); await page.evaluate(() => { (window as any).setTimeout = (window as any).__time; });
  await button(page, 'Discard').click(); await expect(page.getByText('Photo discarded')).toBeVisible(); await expect(page.getByText('Photo discarded')).toHaveCount(0, { timeout: 8000 }); expect(await urls(page)).toBe(before);
});
test('the app goes to the background: the camera goes off and comes back; while filming, what was filmed is there', async ({ page }) => {
  await open(page); await camera(page); await away(page, true); await allOff(page); await away(page, false); await expect(button(page, 'Flip')).toBeVisible(); await film(page); await page.waitForTimeout(600); await later(page, 6); await away(page, true); await allOff(page); await away(page, false); await expect(check(page).getByText('0:00 / 0:06')).toBeVisible();
});
test('another app takes the camera: the words of V6, Try again brings it back', async ({ page, browser }, info) => {
  await open(page); await camera(page); await page.evaluate(() => ((window as any).__tracks as MediaStreamTrack[]).forEach(t => { t.stop(); t.dispatchEvent(new Event('ended')); })); await expect(page.getByText('We can’t use the camera here')).toBeVisible();
  await asDrawn(page, browser, info, SUBJECTS[0], `act('crdemo:off',1);S.cr.mode='video';render()`); await button(page, 'Try again').click(); await expect(button(page, 'Flip')).toBeVisible();
});
test('refused, absent, and an older Safari that cannot record video', async ({ page }) => {
  await open(page); await refuse(page, 'NotAllowedError'); await button(page, /^Record video/).click(); await expect(page.getByText('We can’t use the camera here')).toBeVisible(); await button(page, 'Close').click(); await openRecord(page); await refuse(page, 'NotFoundError'); await button(page, /^Take a photo/).click(); await expect(page.getByText('No camera was found on this device.')).toBeVisible(); await button(page, 'Close').click();
  await refuse(page, null); await page.evaluate(() => { delete (window as any).MediaRecorder; }); await openRecord(page); await button(page, /^Record video/).click(); await expect(page.getByText('This browser can’t record video. Choose a file, or write instead.')).toBeVisible(); await choose(page, { name: 'drawing.png', mimeType: 'image/png', buffer: PNG }); await expect(check(page).locator('img')).toBeVisible();
});
test('Choose a file: too big, wrong and broken ones are said plainly; sound, picture and PDF go to the check', async ({ page, browser }, info) => {
  test.setTimeout(60_000); await open(page); await button(page, /^Choose a file/).click(); await expect(page.getByText('Audio, video, image or PDF')).toBeVisible(); await asDrawn(page, browser, info, SUBJECTS[0], `act('cropen',1);act('crmode:file',1)`);
  for (const [file, words] of [[{ name: 'list.txt', mimeType: 'text/plain', buffer: Buffer.from('a') }, 'This kind of file can’t be used. Choose audio, video, an image or a PDF'], [{ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('no picture') }, 'This file can’t be opened here. Choose another one'], [{ name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('hello') }, 'This file can’t be opened here. Choose another one'], [{ name: 'a.mp4', mimeType: 'video/mp4', buffer: Buffer.from('no film') }, 'This file can’t be opened here. Choose another one'], [{ name: 'a.wav', mimeType: 'audio/wav', buffer: Buffer.alloc(0) }, 'This file can’t be opened here. Choose another one']] as const) { await choose(page, file as never); await expect(page.getByText(words)).toBeVisible(); await expect(page.getByText(words)).toHaveCount(0, { timeout: 6000 }); }
  for (const file of [{ name: 'tone.wav', mimeType: 'audio/wav', buffer: WAV }, { name: 'plan.pdf', mimeType: 'application/pdf', buffer: PDF }, { name: 'drawing.png', mimeType: 'image/png', buffer: PNG }]) { await choose(page, file); await expect(check(page).getByText(file.name).first()).toBeVisible(); if (file.name.endsWith('png')) { await button(page, 'Choose another').click(); await expect(button(page, 'Record something instead')).toBeVisible(); } else { await button(page, 'Choose another').click(); await button(page, /^Choose a file/).click(); } }
});
