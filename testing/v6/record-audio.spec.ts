// V6.6-CHG-33, V6-SHT-01 to 04, 11, 12, 23 to 25: Record audio with Chromium's own pretend microphone, beside the locked prototype. Fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { SUBJECTS, at, button, calls, openToday, type Subject } from './w6-support';
import { PHONE, allOff, asDrawn, away, kept, later, openRecord, refuse, sheet, watch } from './record-support';

test.use(PHONE);
const open = async (page: Page, who: Subject = SUBJECTS[0]) => { await watch(page); await openToday(page, who); await openRecord(page); await expect(button(page, /^Record audio/)).toBeEnabled(); };
const audio = (page: Page) => button(page, /^Record audio/).click(), record = async (page: Page) => { await button(page, 'Start recording').click(); await expect(page.getByText('● Recording on this device')).toBeVisible(); };
const timer = (page: Page) => page.getByRole('timer'), check = (page: Page) => page.getByTestId('v6-check');

for (const who of SUBJECTS) test(`${who.id}: How to start, ready, recording, paused and the questions stand as V6 draws them`, async ({ page, browser }, info) => {
  test.setTimeout(120_000); await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, who);
  await asDrawn(page, browser, info, who, `act('cropen',1)`);
  await audio(page); await expect(page.getByText('Tap to record. Nothing has started.')).toBeVisible(); await asDrawn(page, browser, info, who, `act('crdemo:audio',1);crO.st='ready';render()`);
  await record(page); await asDrawn(page, browser, info, who, `act('crdemo:audio',1)`);
  await button(page, 'Pause').click(); await asDrawn(page, browser, info, who, `act('crdemo:audio',1);act('crpause',1)`);
  await button(page, 'Resume').click(); await button(page, 'Close').click(); await asDrawn(page, browser, info, who, `act('crdemo:audio',1);act('crclose',1)`);
  await button(page, 'Discard').click(); await expect(sheet(page)).toHaveCount(0); await allOff(page);
});
test('the time counts without the pause, and Stop leads to the check with the microphone off; nothing was sent or saved', async ({ page }) => {
  await open(page); const before = (await calls(page)).length; await audio(page); await record(page); await later(page, 12); await expect(timer(page)).toHaveText('0:12');
  await button(page, 'Pause').click(); await expect(page.getByText('❚❚ Paused')).toBeVisible(); await later(page, 60); await expect(timer(page)).toHaveText('0:12'); await button(page, 'Resume').click(); await later(page, 65); await expect(timer(page)).toHaveText('0:17');
  await page.waitForTimeout(400); await button(page, 'Stop and review').click(); await expect(check(page)).toBeVisible(); await expect(check(page).getByText('0:00 / 0:17')).toBeVisible(); await allOff(page);
  expect((await calls(page)).slice(before).filter(([n]) => /save|voice|review|moment/.test(n))).toEqual([]);
});
test('it stops by itself at 3 minutes and what was said is there', async ({ page }) => { await open(page); await audio(page); await record(page); await page.waitForTimeout(400); await later(page, 200); await expect(check(page)).toBeVisible(); await expect(check(page).getByText('0:00 / 3:00')).toBeVisible(); await allOff(page); });
for (const [name, words] of [['NotAllowedError', 'If you were asked, allow it and try again. Some apps don’t give this page a microphone; a browser tab does.'], ['NotFoundError', 'No microphone was found on this device.']] as const) test(`${name}: the words of V6, then Try again works`, async ({ page, browser }, info) => {
  await open(page); await refuse(page, name); await audio(page); await button(page, 'Start recording').click(); await expect(page.getByText('We can’t use the microphone here')).toBeVisible(); await expect(page.getByText(words)).toBeVisible();
  await asDrawn(page, browser, info, SUBJECTS[0], `act('crdemo:off',1);${name === 'NotFoundError' ? "crO.fail='none';render()" : ''}`);
  await refuse(page, null); await button(page, 'Try again').click(); await expect(page.getByText('● Recording on this device')).toBeVisible(); await button(page, 'Close').click(); await button(page, 'Discard').click(); await allOff(page);
});
test('Write instead leads to the check without a recording', async ({ page }) => { await open(page); await refuse(page, 'NotAllowedError'); await audio(page); await button(page, 'Start recording').click(); await button(page, 'Write instead').click(); await expect(check(page)).toBeVisible(); });
test('nothing came from the microphone: the words of V6, and Try again', async ({ page, browser }, info) => {
  await page.addInitScript(() => { Object.defineProperty(MediaRecorder.prototype, 'ondataavailable', { set() { /* no sound ever comes */ } }); }); await open(page); await audio(page); await record(page); await button(page, 'Stop and review').click();
  await expect(page.getByText('Nothing was recorded')).toBeVisible(); await asDrawn(page, browser, info, SUBJECTS[0], `act('crdemo:off',1);crO.fail='empty';render()`); await allOff(page);
});
test('a browser that cannot record says so and does not offer to try again', async ({ page }) => { await page.addInitScript(() => { delete (window as any).MediaRecorder; }); await open(page); await audio(page); await button(page, 'Start recording').click(); await expect(page.getByText('This browser can’t record sound. Choose a file, or write instead.')).toBeVisible(); await expect(button(page, 'Try again')).toHaveCount(0); await expect(button(page, 'Choose a file')).toBeVisible(); });
test('the microphone is pulled out in the middle: what was said is kept and goes to the check', async ({ page }) => {
  await open(page); await audio(page); await record(page); await page.waitForTimeout(500); await later(page, 8); await page.evaluate(() => ((window as any).__tracks as MediaStreamTrack[]).forEach(t => { t.stop(); t.dispatchEvent(new Event('ended')); })); await expect(check(page).getByText('0:00 / 0:08')).toBeVisible(); await expect(page.getByText('The recording stopped by itself. What was recorded is here')).toBeVisible();
});
test('the app goes to the background: the microphone goes off and what was said is there', async ({ page }) => {
  await open(page); await audio(page); await record(page); await page.waitForTimeout(500); await later(page, 5); await away(page, true); await allOff(page); await away(page, false); await expect(check(page).getByText('0:00 / 0:05')).toBeVisible();
  expect((await kept(page)).map(r => [r.kind, r.types.length, r.bytes > 0])).toEqual([['draft', 1, true]]); // the phone may close the page: the sound waits
});
test('left while the browser still asks: nothing records afterwards', async ({ page }) => {
  await open(page); await page.evaluate(() => { const md = navigator.mediaDevices, ask = md.getUserMedia.bind(md); md.getUserMedia = async w => { await new Promise(r => { (window as any).__yes = r; }); return ask(w); }; });
  await audio(page); await button(page, 'Start recording').click(); await expect(page.getByText('Waiting for permission')).toBeVisible(); await button(page, 'Close').click(); await expect(sheet(page)).toHaveCount(0); await page.evaluate(() => (window as any).__yes()); await allOff(page);
});
test('Keep recording goes on; Escape under the question goes on too; Stop and review stops', async ({ page }) => {
  await open(page); await audio(page); await record(page); await page.waitForTimeout(300); await page.keyboard.press('Escape'); await expect(page.getByText('Recording is paused')).toBeVisible(); await button(page, 'Keep recording').click(); await expect(page.getByText('● Recording on this device')).toBeVisible();
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await expect(page.getByText('● Recording on this device')).toBeVisible(); await page.keyboard.press('Escape'); await button(page, 'Stop and review').click(); await expect(check(page)).toBeVisible(); await allOff(page);
});
test('Finish later: the sound waits on this phone, also after the page was loaded again, and Discard takes it away', async ({ page, browser }, info) => {
  await open(page); await audio(page); await record(page); await later(page, 9); await page.waitForTimeout(500); await button(page, 'Stop and review').click(); await expect(check(page).getByText('0:00 / 0:09')).toBeVisible();
  await button(page, 'Close').click(); await expect(page.getByText('Nothing is saved yet')).toBeVisible(); await asDrawn(page, browser, info, SUBJECTS[0], `act('crdemo:photo',1);act('crclose',1)`, { edit: () => { const m = document.querySelector('#p1 .cr .cmid .m')!; m.textContent = 'Find it again with the Record button for 24 hours. It is only on this device.'; } });
  await button(page, 'Keep reviewing').click(); await expect(check(page)).toBeVisible(); await button(page, 'Close').click(); await button(page, 'Finish later').click(); await expect(sheet(page)).toHaveCount(0);
  const rows = await kept(page); expect(rows).toHaveLength(1); expect(rows[0].types[0]).toMatch(/^audio\//); expect(rows[0].words).not.toMatch(/blob:/);
  await openRecord(page); await expect(page.getByText('You have an unfinished recording')).toBeVisible(); await asDrawn(page, browser, info, SUBJECTS[0], `act('crdemo:audio',1);S.cr.sim=false;S.cr.step='review';S.cr.ctx=null;crO.ask='draft';render()`); await button(page, 'Continue my draft').click(); await expect(check(page).getByText('0:00 / 0:09')).toBeVisible();
  await button(page, 'Close').click(); await button(page, 'Discard').click(); await expect.poll(() => kept(page)).toEqual([]); await openRecord(page); await expect(button(page, /^Record audio/)).toBeVisible();
});
// QA-DEF-15085: the owner teaches Beginners from 4 to 5 PM; another coach has Intermediate, at 5 PM, and starts it at 4:40.
for (const [who, staff, name, not] of [['another coach', [{ user_id: 'coach-asha', role: 'coach', batch_ids: ['b2'], granted_at: at('2026-12-01', '09:00') }], 'Beginners', 'Intermediate'], ['the coach, who works alone,', [], 'Intermediate', 'Beginners']] as const) test(`${who} started the next class early: the recording is offered ${name}`, async ({ page }) => {
  await watch(page); await openToday(page, SUBJECTS[0], { now: at('2026-12-21', '16:45'), tables: { academy_staff: [...staff], class_runs: [{ session_id: 's0211', started_at: at('2026-12-21', '16:40'), ended_at: null }] } });
  await openRecord(page); await audio(page); await record(page); await page.waitForTimeout(700); await page.clock.setFixedTime(new Date(Date.parse(at('2026-12-21', '16:45')) + 12_000)); await button(page, 'Stop and review').click();
  await expect(check(page)).toBeVisible(); await button(page, 'Class').click(); await expect(check(page).getByText(new RegExp(`^${name}, .*21 Dec`))).toBeVisible(); await expect(check(page).getByText(new RegExp(`^${not}, `))).toHaveCount(0);
});
// P413, B1 on #967: a staff list that cannot be read is not "nobody else teaches here". Home reads it first; the class rows, read behind the check, get `later`.
const ASHA = [{ user_id: 'coach-asha', role: 'coach', batch_ids: ['b2'], granted_at: at('2026-12-01', '09:00') }], FAILS = { fail: 500 };
for (const [name, first, later, offered] of [['Home read it, then it fails: the coach’s own class', ASHA, FAILS, 'Beginners'], ['known to work alone, then it fails: the class they started', [], FAILS, 'Intermediate'], ['it was never read: no class, and the recording is kept', FAILS, FAILS, null]] as const) test(`the staff list. ${name}`, async ({ page }) => {
  await watch(page); await openToday(page, SUBJECTS[0], { now: at('2026-12-21', '16:45'), tables: { academy_staff: first as never, class_runs: [{ session_id: 's0211', started_at: at('2026-12-21', '16:40'), ended_at: null }] } });
  await page.evaluate(x => { (window as any).__data.tables.academy_staff = x; }, later as unknown);
  await openRecord(page); await audio(page); await record(page); await page.waitForTimeout(700); await page.clock.setFixedTime(new Date(Date.parse(at('2026-12-21', '16:45')) + 12_000)); await button(page, 'Stop and review').click(); await expect(check(page)).toBeVisible();
  if (offered) { await button(page, 'Class').click(); await expect(check(page).getByText(new RegExp(`^${offered}, .*21 Dec`))).toBeVisible(); await expect(button(page, /^(Prepare my review|Add a few words, or keep the original)$/)).toBeVisible(); /* the server has answered */ await expect(check(page).getByText(new RegExp(`^${offered}, .*21 Dec`))).toBeVisible(); return; }
  await expect(check(page).getByText('Goes to Recordings, not linked to a class or child.')).toBeVisible(); await expect(button(page, 'Class')).toHaveCount(0); await expect(check(page).getByText(/^(Beginners|Intermediate), /)).toHaveCount(0);
  await page.getByRole('checkbox', { name: /parent’s agreement/ }).click(); await button(page, 'Save').click(); await expect.poll(async () => (await calls(page)).filter(([n]) => n === 'save_capture').length).toBe(1);
});
