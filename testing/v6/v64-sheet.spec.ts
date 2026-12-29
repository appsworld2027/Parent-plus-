// V6.4 "Class setup": one sheet for Voice, Photo and Text. Every state beside the locked prototype, and its rules. V6-R-50 to 60, CHG-11 and 12, V6-ACT-63 to 81. Fictional words and pictures only.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { differences, measure, type Item } from './compare';
import { SUBJECTS, atStepThree, button, pickTime, protoScreen, sheet, toReview, write, type Subject } from './week-support';

test.use({ permissions: ['microphone', 'camera'], launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'], executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } });
/** The app says which service reads what, before it is given (GAP-05); V6.4 has no such line. */
const NOTE = /We do not keep/;
const SAY = 'I teach Beginners on Monday, Wednesday and Friday at 4 pm. Intermediate is on the same days at 5 pm, and Advanced at 6.';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP4//8/AzYwWCUAJ4kT7eKPJBEAAAAASUVORK5CYII=', 'base64');
type Way = 'voice' | 'photo' | 'text';
/** The prototype's sheet after its own steps. Its reading takes 2.6 seconds of a timer. */
async function proto(browser: Browser, who: Subject, way: Way, { sim = '', words = '', send = false, wait = false, then = '' }: { sim?: string; words?: string; send?: boolean; wait?: boolean; then?: string } = {}) {
  const v6 = await protoScreen(browser, who, 'b_schedule', `S.sessions=[];S.tab='${way}';S.sim='${sim}'`);
  await v6.evaluate(`act('cap:${way}',1);${words ? `{const n=document.querySelector('#p1 #captxt');n.value=${JSON.stringify(words)};n.dispatchEvent(new Event('input',{bubbles:true}))}` : ''}${way === 'photo' && send ? `act('capshot',1);` : ''}${send ? `act('capread',1);` : ''}`);
  if (wait) await v6.waitForFunction(`capO.step!=='read'`, undefined, { timeout: 6000 }); if (then) await v6.evaluate(then);
  // Review-only parts: the SIMULATED tags and the sample words.
  await v6.evaluate(() => { document.querySelectorAll('#p1 .sim,#p1 [data-a=capex]').forEach(e => e.remove()); document.getAnimations().forEach(a => { if (!(a instanceof CSSTransition)) { a.pause(); a.currentTime = 3600; } }); });
  return v6;
}
/** What the prototype read in the words, as the answer of week-read: the comparison is of the screen, not of two readers. */
const readings = async (browser: Browser, who: Subject, words: string) => { const v6 = await proto(browser, who, words ? 'text' : 'photo', { words, send: true, wait: true }); const got = await v6.evaluate(`capO.cls.map(c=>({name:c.name,days:c.days,start:c.t===null?null:String(Math.floor(c.t/60)).padStart(2,'0')+':'+String(c.t%60).padStart(2,'0'),end:null,place:null,worked_out:Object.keys(c.chk)}))`) as object[]; await v6.close(); return got; };
/** Words, buttons and fields of the sheet; `still` also compares the two photographs of the whole screen, the page behind the sheet included. */
async function same(page: Page, v6: Page, out: (n: string) => string, { still = true, skip = [] as string[] } = {}) {
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); return document.fonts.ready; }); await v6.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await v6.locator('#p1').screenshot({ path: out('v6.png') }); await page.screenshot({ path: out('app.png') });
  const inSheet = await measure(v6, '#p1 .cap'), whole = await measure(v6, '#p1'), photo = Object.getOwnPropertySymbols(whole[0] ?? {});
  const want = inSheet.map(i => { const copy = { ...i } as Item & Record<symbol, unknown>; if (still) for (const s of photo) copy[s] = (whole[0] as never)[s]; return copy; });
  const typed = await sheet(page).locator('textarea').evaluateAll(e => (e as HTMLTextAreaElement[]).map(x => x.value)); // what stands in a field is its value, not a word of the screen
  const got = (await measure(page, '[data-testid=v6-class-sheet]')).filter(i => !NOTE.test(i.text) && !typed.includes(i.text) && (still || i.kind !== 'picture')).map(i => (/^0:\d\d$/.test(i.text) ? { ...i, text: '0:00', w: want.find(w => w.text === '0:00')?.w ?? i.w, x: want.find(w => w.text === '0:00')?.x ?? i.x } : i));
  return differences(want, got, skip);
}
/** The prototype's own sample, a notebook page, as a photo the coach has on the phone. */
async function photo(page: Page, browser: Browser) {
  const v6 = await proto(browser, SUBJECTS[0], 'photo', { send: true, wait: true, then: `act('capbig',1)` }), buffer = await v6.locator('#p1 .nbk').screenshot(); await v6.close();
  const pick = page.waitForEvent('filechooser'); await button(page, 'Choose from my photos').click(); await (await pick).setFiles({ name: 't.png', mimeType: 'image/png', buffer }); await expect(button(page, 'Use this photo')).toBeVisible();
}
for (const who of SUBJECTS) test.describe(who.id, () => {
  test('Photo matches V6: taken, checked with the photo small and large, and the camera off', async ({ page, browser }, info) => {
    test.setTimeout(150_000); await atStepThree(page, who, { photoLines: ['Beginners Monday 4 PM'], classes: await readings(browser, who, '') }); await button(page, '📷 Photo').click(); await button(page, 'Tap to open the camera').click();
    const is = async (name: string, o: Parameters<typeof proto>[3]) => { const v6 = await proto(browser, who, 'photo', o); await v6.evaluate(() => document.querySelectorAll<HTMLElement>('#p1 .nbk *').forEach(e => { e.setAttribute('data-photo', ''); e.style.visibility = 'hidden'; })); expect.soft(await same(page, v6, n => info.outputPath(`${name}-${n}`), { still: false }), name).toEqual([]); };
    await photo(page, browser); await is('taken', { then: `act('capshot',1)` }); await button(page, 'Use this photo').click(); await expect(page.getByText('3 classes to check', { exact: true })).toBeVisible({ timeout: 8000 });
    await is('checked', { send: true, wait: true }); await button(page, 'See the whole photo').click(); await is('large', { send: true, wait: true, then: `act('capbig',1)` });
  });
  test('the camera off matches V6', async ({ page, browser }, info) => {
    await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Permission denied', 'NotAllowedError'); }; }); await atStepThree(page, who); await button(page, '📷 Photo').click(); await button(page, 'Tap to open the camera').click(); await expect(sheet(page).getByRole('heading', { name: 'Your camera is off for this app', exact: true })).toBeVisible();
    // The app adds "Choose from my photos": a photo from the phone needs no camera (V6-R-60). It is taken off for the comparison, so everything else has to stand as V6 draws it.
    await button(page, 'Choose from my photos').evaluate(e => { (e.parentElement!).style.display = 'none'; }); expect(await same(page, await proto(browser, who, 'photo', { sim: 'blocked' }), n => info.outputPath(n), { still: false })).toEqual([]);
  });
  test('Text matches V6: empty, written, checked, edited and leaving', async ({ page, browser }, info) => {
    test.setTimeout(150_000); await atStepThree(page, who, { classes: await readings(browser, who, SAY) }); await button(page, '⌨ Text').click(); await button(page, 'Tap to write').click();
    const is = async (name: string, v6: Page) => expect.soft(await same(page, v6, n => info.outputPath(`${name}-${n}`)), name).toEqual([]);
    await is('empty', await proto(browser, who, 'text'));
    await page.getByLabel('Your classes in your own words', { exact: true }).fill(SAY); await is('written', await proto(browser, who, 'text', { words: SAY }));
    await button(page, 'Set up my classes').click(); await expect(page.getByText('3 classes to check', { exact: true })).toBeVisible({ timeout: 8000 });
    await is('check', await proto(browser, who, 'text', { words: SAY, send: true, wait: true }));
    await button(page, 'Close').click(); await is('leave', await proto(browser, who, 'text', { words: SAY, send: true, wait: true, then: `act('capclose',1)` })); await button(page, 'Keep checking').click();
    await button(page, 'Edit Beginners').click(); await is('edit', await proto(browser, who, 'text', { words: SAY, send: true, wait: true, then: `act('caped:0',1);document.querySelector('#p1 #capn').setAttribute('aria-label','Class name');document.querySelector('#p1 [data-a^="caprm"]').setAttribute('aria-label','Remove Beginners')` /* the app names both for a screen reader */ }));
  });
  test('Voice and Photo match V6 while the coach tells', async ({ page, browser }, info) => {
    test.setTimeout(120_000); await atStepThree(page, who); await button(page, 'Tap to speak').click(); await expect(button(page, 'Done speaking')).toBeEnabled();
    expect.soft(await same(page, await proto(browser, who, 'voice'), n => info.outputPath(`voice-${n}`), { still: false }), 'voice').toEqual([]); await button(page, 'Close').click();
    await button(page, '📷 Photo').click(); await button(page, 'Tap to open the camera').click(); await expect(button(page, 'Take photo')).toBeEnabled(); await page.waitForTimeout(300);
    const v6 = await proto(browser, who, 'photo'); await v6.evaluate(() => { document.querySelector<HTMLElement>('#p1 .nbk')!.style.visibility = 'hidden'; }); // the page of a notebook is the prototype's sample
    expect.soft(await same(page, v6, n => info.outputPath(`photo-${n}`), { still: false }), 'photo').toEqual([]);
  });
});
for (const [name, words, count] of [['guessed', 'Beginners Monday and Wednesday at 5. Advanced 6 pm.', 2], ['missing', 'Beginners on Monday and Wednesday. Advanced Saturday 6 pm.', 2], ['the same time', 'Beginners Monday 4 pm. Advanced Monday 4:30 pm.', 2]] as const) test(`Check your classes matches V6: ${name}`, async ({ page, browser }, info) => {
  await atStepThree(page, SUBJECTS[0], { classes: await readings(browser, SUBJECTS[0], words) }); await write(page, words); await expect(page.getByText(`${count} classes to check`, { exact: true })).toBeVisible();
  expect(await same(page, await proto(browser, SUBJECTS[0], 'text', { words, send: true, wait: true }), n => info.outputPath(n))).toEqual([]);
});
test('while AI reads, the three lines light one after another, as in V6', async ({ page, browser }, info) => {
  await atStepThree(page); await button(page, '⌨ Text').click(); await button(page, 'Tap to write').click(); await page.getByLabel('Your classes in your own words', { exact: true }).fill(SAY); await button(page, 'Set up my classes').click();
  await expect(page.getByRole('heading', { name: 'Setting up your classes', exact: true })).toBeVisible(); await expect.poll(() => page.getByText('Putting your classes together', { exact: true }).evaluate(e => { let o = 1; for (let n: Element | null = e; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o; }), { intervals: [60] }).toBe(1);
  const got = await measure(page, '[data-testid=v6-class-sheet]'); await page.screenshot({ path: info.outputPath('app.png') }); const v6 = await proto(browser, SUBJECTS[0], 'text', { words: SAY, send: true });
  await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); expect(differences((await measure(v6, '#p1 .cap')), got, [])).toEqual([]);
});
test.describe('what goes wrong matches V6, and each has a way on', () => {
  const failure = async (page: Page, browser: Browser, info: { outputPath: (n: string) => string }, way: Way, sim: string, head: string) => {
    await expect(sheet(page).getByRole('heading', { name: head, exact: true })).toBeVisible({ timeout: 8000 });
    expect(await same(page, await proto(browser, SUBJECTS[0], way, { sim, words: way === 'text' ? SAY : '', send: sim !== 'blocked', wait: sim !== 'blocked' }), n => info.outputPath(n))).toEqual([]);
  };
  const say = async (page: Page) => { await button(page, 'Tap to speak').click(); await page.waitForTimeout(1200); await button(page, 'Done speaking').click(); };
  test('the server refused: Try again sends the same recording', async ({ page, browser }, info) => {
    await atStepThree(page, SUBJECTS[0], { transcript: 'Tuesday and Thursday at 5 p.m. Sketching', failing: [503, 'PROVIDER'] }); await say(page); await failure(page, browser, info, 'voice', 'error', 'We couldn’t read that just now');
    await page.evaluate(() => { (window as any).__failing = null; }); await button(page, 'Try again').click(); await expect(page.getByText('Tue · Thu · 5 PM', { exact: true })).toBeVisible({ timeout: 8000 });
  });
  test('no class in what was said', async ({ page, browser }, info) => { await atStepThree(page, SUBJECTS[0], { transcript: 'See you soon' }); await say(page); await failure(page, browser, info, 'voice', 'empty', 'We couldn’t find a class'); await button(page, 'Say it again').click(); await expect(button(page, 'Done speaking')).toBeEnabled(); });
  test('no connection: nothing is lost, and it goes when the connection is back', async ({ page, browser, context }, info) => {
    await atStepThree(page, SUBJECTS[0], { transcript: 'Tuesday at 5 p.m. Sketching' }); await button(page, 'Tap to speak').click(); await page.waitForTimeout(1200); await context.setOffline(true); await button(page, 'Done speaking').click();
    await expect(sheet(page).getByRole('heading', { name: 'You’re offline', exact: true })).toBeVisible({ timeout: 8000 }); const v6 = await proto(browser, SUBJECTS[0], 'voice', { sim: 'offline', send: true, wait: true }); expect(await same(page, v6, n => info.outputPath(n), { still: false })).toEqual([]);
    await context.setOffline(false); await button(page, 'Try again').click(); await expect(page.getByText('Tue · 5 PM', { exact: true })).toBeVisible({ timeout: 8000 });
  });
  test('the microphone is not allowed; every other way is offered', async ({ page, browser }, info) => {
    await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Permission denied', 'NotAllowedError'); }; }); await atStepThree(page); await button(page, 'Tap to speak').click(); await failure(page, browser, info, 'voice', 'blocked', 'Your microphone is off for this app');
    await sheet(page).getByRole('button', { name: '✋ Manual', exact: true }).click(); await expect(sheet(page)).toHaveCount(0); await expect(page.getByLabel('Time, opens the time picker', { exact: true })).toBeFocused();
  });
  test('the camera is not allowed: a photo can still be chosen', async ({ page }, info) => {
    await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Permission denied', 'NotAllowedError'); }; }); await atStepThree(page); await button(page, '📷 Photo').click(); await button(page, 'Tap to open the camera').click();
    await expect(sheet(page).getByRole('heading', { name: 'Your camera is off for this app', exact: true })).toBeVisible(); await expect(button(page, 'Choose from my photos')).toBeVisible(); await page.screenshot({ path: info.outputPath('app.png') });
  });
  test('no camera, or another app has it: said in words, with every other way (V6-R-60; V6 draws no such state)', async ({ page }, info) => {
    await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Could not start video source', 'NotReadableError'); }; }); await atStepThree(page); await button(page, '📷 Photo').click(); await button(page, 'Tap to open the camera').click();
    await expect(sheet(page).getByRole('heading', { name: 'We can’t open your camera', exact: true })).toBeVisible(); await expect(button(page, 'Take photo')).toHaveCount(0); for (const way of ['🎙 Voice', '⌨ Text', '✋ Manual', 'Choose from my photos']) await expect(sheet(page).getByRole('button', { name: way, exact: true })).toBeVisible(); await page.waitForTimeout(500); await page.screenshot({ path: info.outputPath('app.png') });
  });
  test('the microphone is taken away while the coach speaks: what was said waits for the coach’s tap and is then read, nothing hangs (F2, QA-DEF-15055)', async ({ page }) => {
    await page.addInitScript(() => { const ask = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = async c => { const s = await ask(c); (window as any).__mic = s; return s; }; });
    await atStepThree(page, SUBJECTS[0], { transcript: 'Tuesday at 5 p.m. Sketching' }); const out = asked(page); await button(page, 'Tap to speak').click(); await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__mic.getTracks().forEach((t: MediaStreamTrack) => t.stop())); const waits = button(page, 'Your recording waits here. Tap to turn it into words.'); await expect(waits).toBeVisible({ timeout: 8000 }); await page.waitForTimeout(3000); expect(out).toEqual([]); await waits.click(); await expect(page.getByText('Tue · 5 PM', { exact: true })).toBeVisible({ timeout: 8000 });
  });
  test('a photo again within ten seconds of the last is read, after the seconds the reader asks for (QA-DEF-14984)', async ({ page, browser }) => {
    test.setTimeout(90_000); await atStepThree(page, SUBJECTS[0], { photoLines: ['Holiday homework'] }); await button(page, '📷 Photo').click(); await button(page, 'Tap to open the camera').click();
    await page.evaluate(() => { const w = window as any, inner = w.fetch; let last = 0; w.__scans = []; w.fetch = async (i: any, n: any) => { if (!/scan-roster/.test(String(i?.url ?? i))) return inner(i, n); const no = Date.now() - last < 10_000; w.__scans.push(no); if (no) return new Response('{"code":"LIMIT"}', { status: 429 }); last = Date.now(); return inner(i, n); }; });
    await photo(page, browser); await button(page, 'Use this photo').click(); await expect(sheet(page).getByRole('heading', { name: 'We couldn’t find a class', exact: true })).toBeVisible({ timeout: 15_000 });
    await button(page, 'Take it again').click(); const pick = page.waitForEvent('filechooser'); await button(page, 'Choose from my photos').click(); await (await pick).setFiles({ name: 't.png', mimeType: 'image/png', buffer: PNG }); await button(page, 'Use this photo').click();
    await expect(sheet(page).getByText('Setting up your classes', { exact: true })).toBeVisible(); await page.waitForTimeout(3500); await expect(sheet(page).getByText('You’ve reached today’s limit')).toHaveCount(0); await expect.poll(() => page.evaluate(() => (window as any).__scans), { timeout: 15_000 }).toEqual([false, false]);
  });
  test('today’s limit is reached: no Try again, by hand still works', async ({ page }, info) => { await atStepThree(page, SUBJECTS[0], { transcript: 'x', failing: [429, 'LIMIT'] }); await say(page); await expect(sheet(page).getByRole('heading', { name: 'You’ve reached today’s limit', exact: true })).toBeVisible({ timeout: 8000 }); await expect(button(page, 'Try again')).toHaveCount(0); await expect(sheet(page).getByRole('button', { name: '✋ Manual', exact: true })).toBeVisible(); await page.screenshot({ path: info.outputPath('app.png') }); });
});
test('a photo from the phone: looked at, read, shown whole on a tap, saved; the classes go straight to Building', async ({ page }, info) => {
  await atStepThree(page, SUBJECTS[0], { photoLines: ['My timetable', 'Monday Wednesday 4:00 PM Beginners'] }); await button(page, '📷 Photo').click(); await button(page, 'Tap to open the camera').click();
  const pick = page.waitForEvent('filechooser'); await button(page, 'Choose from my photos').click(); await (await pick).setFiles({ name: 't.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByText('Are the days and times clear?', { exact: true })).toBeVisible(); await page.screenshot({ path: info.outputPath('shot.png') }); await button(page, 'Use this photo').click();
  await expect(page.getByText('Mon · Wed · 4 PM', { exact: true })).toBeVisible({ timeout: 8000 }); await button(page, 'See the whole photo').click(); await expect(button(page, 'Make the photo smaller')).toBeVisible(); await page.screenshot({ path: info.outputPath('check.png') });
  await button(page, 'Save my classes').click(); await expect(page.getByTestId('v6-build')).toBeVisible(); await expect(button(page, 'Your profile is ready →')).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => page.evaluate(() => (window as any).__v6.setups?.length)).toBe(1); // how it was set up, told once in the background
});
test('a photo taken with the camera is read like a chosen one', async ({ page }) => {
  await atStepThree(page, SUBJECTS[0], { photoLines: ['Monday 4:00 PM Beginners'] }); await button(page, '📷 Photo').click(); await button(page, 'Tap to open the camera').click(); await button(page, 'Take photo').click(); await button(page, 'Take it again').click(); await button(page, 'Take photo').click();
  await button(page, 'Use this photo').click(); await expect(page.getByText('Mon · 4 PM', { exact: true })).toBeVisible({ timeout: 8000 });
});
test('what AI found is shown with its marks, corrected, and saved exactly as the coach left it (V6-R-53, 54)', async ({ page }) => {
  await atStepThree(page, SUBJECTS[0], { transcript: 'Tuesday five Sketching', classes: [{ name: 'Sketching', days: ['Tue'], start: '17:00', end: null, place: null, worked_out: ['time'] }] });
  await button(page, 'Tap to speak').click(); await page.waitForTimeout(1200); await button(page, 'Done speaking').click(); await expect(page.getByText('We guessed the time', { exact: true })).toBeVisible({ timeout: 8000 });
  await button(page, 'Edit Sketching').click(); await expect(page.getByLabel('Class name', { exact: true })).toBeFocused(); await button(page, 'Thu').click(); await pickTime(page, '6:15 PM'); await button(page, 'Done').click();
  await expect(page.getByText('Tue · Thu · 6:15 PM', { exact: true })).toBeVisible(); await expect(page.getByText(/^We guessed/)).toHaveCount(0); expect(await page.evaluate(() => (window as any).__v6.saves.length)).toBe(0);
  await button(page, 'Save my classes').click(); await expect(button(page, 'Your profile is ready →')).toBeVisible({ timeout: 15_000 });
  const days = await page.evaluate(() => [...new Set((window as any).__v6.saves.map((c: any) => new Date(c.starts_at).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })))]); expect(days.sort()).toEqual(['Thu 18:15', 'Tue 18:15']);
});
test('with classes in the week already, the new ones are shown with them before anything is saved (V6-R-54)', async ({ page }) => {
  await toReview(page, SUBJECTS[0], 'Mon 4pm Art'); await button(page, '+ Add a class').click(); await write(page, 'Mon 4:30 pm Clay'); await expect(page.getByText('Same time as Art on Mon', { exact: true })).toBeVisible(); await button(page, 'Save my classes').click();
  await expect(page.getByTestId('v6-b_review')).toBeVisible(); for (const name of ['Art', 'Clay', 'Same time as Clay on Mon', 'Same time as Art on Mon']) await expect(page.getByTestId('v6-b_review').getByText(name, { exact: true })).toBeVisible();
});
test('the keyboard: into the sheet, kept in it, Escape asks before words are lost, and back to the button (V6-R-60)', async ({ page }) => {
  await atStepThree(page); await button(page, '⌨ Text').click(); await button(page, 'Tap to write').focus(); await page.keyboard.press('Enter'); const words = page.getByLabel('Your classes in your own words', { exact: true }); await expect(words).toBeFocused();
  await page.keyboard.press('Escape'); await expect(sheet(page)).toHaveCount(0); await expect(button(page, 'Tap to write')).toBeFocused();
  await page.keyboard.press('Enter'); await expect(words).toBeFocused(); await page.keyboard.type('Mon 4 pm Clay'); await page.keyboard.press('Escape'); await expect(page.getByText('Leave without saving your words?', { exact: true })).toBeVisible(); await expect(button(page, 'Keep writing')).toBeFocused();
  await page.keyboard.press('Escape'); await expect(words).toHaveValue('Mon 4 pm Clay'); for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement?.closest('[role=dialog]') || document.activeElement === document.body)).toBe(true); }
  await button(page, 'Close').click(); await button(page, 'Leave').click(); await expect(sheet(page)).toHaveCount(0); await button(page, 'Tap to write').click(); await expect(words).toHaveValue('');
});
test('the browser’s Back closes the sheet, not the screen', async ({ page }) => { await atStepThree(page); await button(page, '⌨ Text').click(); await button(page, 'Tap to write').click(); await expect(sheet(page)).toBeVisible(); await page.goBack(); await expect(sheet(page)).toHaveCount(0); await expect(page.getByTestId('v6-b_schedule')).toBeVisible(); });
test('the words, the recording and the photo are kept nowhere on the phone, before and after saving (V6-R-55, 56)', async ({ page }) => {
  const kept = () => page.evaluate(async () => { const dbs = await indexedDB.databases?.() ?? []; return JSON.stringify([{ ...localStorage }, Object.fromEntries(Object.entries({ ...sessionStorage }).filter(([k]) => !k.startsWith('__'))), dbs.map(d => d.name), location.href, history.state]); });
  await atStepThree(page); await write(page, 'Zebrafish club Monday at 4 pm'); expect(await kept()).not.toContain('Zebrafish club Monday'); await button(page, 'Save my classes').click(); await expect(button(page, 'Your profile is ready →')).toBeVisible({ timeout: 15_000 }); expect(await kept()).not.toContain('Zebrafish club Monday');
  expect(JSON.stringify(await page.evaluate(() => (window as any).__v6.setups))).not.toContain('Zebrafish club Monday');
});
for (const width of [320, 390, 430]) for (const size of ['L'] as const) test(`${width} wide, text size ${size} saved before V6.5: every step of the sheet stays inside it and every control can be reached`, async ({ page }, info) => {
  test.setTimeout(90_000); await page.setViewportSize({ width, height: width === 320 ? 568 : 812 }); await largeText(page, size); await atStepThree(page);
  const fits = async (name: string) => {
    await page.screenshot({ path: info.outputPath(`${name}.png`) });
    expect(await sheet(page).evaluate((root, wide) => { const bad: string[] = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let n = walk.nextNode(); n; n = walk.nextNode()) { const r = document.createRange(); r.selectNodeContents(n); for (const b of r.getClientRects()) if (b.left < -0.5 || b.right > wide + 0.5) bad.push(n.textContent!); } return bad; }, width), name).toEqual([]);
    for (const b of await sheet(page).locator('[role=button],select,input,textarea').all()) { await b.scrollIntoViewIfNeeded(); const box = (await b.boundingBox())!; expect(box.x, name).toBeGreaterThanOrEqual(0); expect(box.x + box.width, name).toBeLessThanOrEqual(width); expect(box.y + box.height, `${name}: ${await b.getAttribute('aria-label')}`).toBeLessThanOrEqual(width === 320 ? 568.5 : 812.5); }
  };
  await button(page, 'Tap to speak').click(); await expect(button(page, 'Done speaking')).toBeEnabled(); await fits('voice'); await button(page, 'Close').click();
  await button(page, '📷 Photo').click(); await button(page, 'Tap to open the camera').click(); await expect(button(page, 'Take photo')).toBeEnabled(); await fits('photo'); await button(page, 'Close').click();
  await write(page, 'Beginners Monday and Wednesday at 5. Advanced 6 pm. Clay on Sunday'); await fits('check'); await button(page, 'Edit Beginners').click(); await page.getByLabel('Time, opens the time picker', { exact: true }).click(); await fits('edit');
  await page.getByLabel('Class name', { exact: true }).click(); await button(page, 'Done').click(); await button(page, 'Close').click(); await fits('leave');
});
/** A text size saved before V6.5: the app no longer reads it (V6-R-72). */
const largeText = (page: Page, size: string) => page.addInitScript(s => { const inner = window.fetch; const wrap = (f: typeof fetch): typeof fetch => async (i, n) => { const u = String(i instanceof Request ? i.url : i); if (!/\/rest\/v1\/coach_look/.test(u) || (n?.method ?? 'GET') !== 'GET') return f(i, n); const row = { size_id: `size:${s}` }; return new Response(JSON.stringify(String(new Headers(n?.headers).get('accept')).includes('object') ? row : [row]), { status: 200, headers: { 'Content-Type': 'application/json' } }); };
  let now = wrap(inner); Object.defineProperty(window, 'fetch', { configurable: true, get: () => now, set: f => { now = wrap(f); } }); }, size);

// ---------- the app goes to the background (QA-DEF-15055, V6-R-79) ----------
const hide = (page: Page, on: boolean) => page.evaluate(h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, on);
const tracks = (page: Page) => page.addInitScript(() => { const w = window as any, md = navigator.mediaDevices, ask = md.getUserMedia.bind(md); w.__tracks = []; md.getUserMedia = async (x: any) => { const s = await ask(x); w.__tracks.push(...s.getTracks()); return s; }; });
const states = (page: Page): Promise<string[]> => page.evaluate(() => (window as any).__tracks.map((t: MediaStreamTrack) => `${t.kind} ${t.readyState}`));
const asked = (page: Page) => { const all: string[] = []; page.on('request', r => { if (/week-voice|week-read|scan-roster/.test(r.url())) all.push(r.url().split('/').pop()!); }); return all; };
test('Tap to speak, and the app goes to the background: the microphone is given back, and nothing leaves before the coach’s own tap', async ({ page }) => {
  const out = asked(page); await tracks(page); await atStepThree(page, SUBJECTS[0], { transcript: 'Beginners Monday 4 PM' }); await button(page, 'Tap to speak').click(); await expect(button(page, 'Done speaking')).toBeEnabled(); await page.waitForTimeout(1200);
  await hide(page, true); await expect.poll(() => states(page)).toEqual(['audio ended']); await hide(page, false); const waits = button(page, 'Your recording waits here. Tap to turn it into words.'); await expect(waits).toBeVisible(); await expect(page.getByText('The recording stopped by itself. What was recorded is here', { exact: true })).toBeVisible(); await page.waitForTimeout(1500); expect(out).toEqual([]);
  await waits.click(); await expect(page.getByText('1 class to check', { exact: true })).toBeVisible({ timeout: 9000 }); expect(await states(page)).toEqual(['audio ended']);
});
test('Photo, and the app goes to the background: the camera is given back, and opens again on return', async ({ page }) => {
  await tracks(page); await atStepThree(page); await button(page, '📷 Photo').click(); await button(page, 'Tap to open the camera').click(); await expect(button(page, 'Take photo')).toBeEnabled(); await hide(page, true); await expect.poll(() => states(page)).toEqual(['video ended']);
  await page.waitForTimeout(500); expect(await states(page)).toHaveLength(1); await hide(page, false); await expect.poll(() => states(page)).toEqual(['video ended', 'video live']); await expect(button(page, 'Take photo')).toBeEnabled(); await button(page, 'Take photo').click(); await expect(button(page, 'Use this photo')).toBeVisible(); await expect.poll(() => states(page)).toEqual(['video ended', 'video ended']);
});
