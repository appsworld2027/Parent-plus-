// V6.6-CHG-34, 35, 41, V6-SHT-13 to 21, 26, 27, V6-SCR-58, 59: Check and choose, Fill in the notes, Save, sharing, Recordings, through the real capture step with Chromium's own pretend camera, beside the locked prototype.
// The server is a stand-in; the real database functions are asked in tests/v66-check-database.test.ts. No AI service is called. Fictional names and the browser's drawn pictures only.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { differences, measure, type Item } from './compare';
import { PHONE, kept, urls, watch } from './record-support';
import { KID, SUBJECTS, at, button, cutOff, people, same as sameScreen, sent, signIn, tab, v6On, type Data, type Who } from './studentsBackend';

test.use(PHONE);
const WORDS = 'Balanced for ten seconds without help', DAY: [string, string] = ['Mon, 21 Dec', 'Wed, 23 Dec'], check = (page: Page) => page.getByTestId('v6-check'), saved = (page: Page) => page.getByTestId('v6-check-saved');
const agree = (no: number[] = []) => Array.from({ length: 6 }, (_, i) => ({ student_id: KID(i), photos: !no.includes(i), videos: !no.includes(i), sharing: !no.includes(i), ai_notes: true }));
async function start(page: Page, who: Who, { no = [], data = {} }: { no?: number[]; data?: Data } = {}) {
  await watch(page); await page.emulateMedia({ reducedMotion: 'reduce' });
  await signIn(page, who, { data: people(who, { 'rpc class_media_agreements': [agree(no)], families: who.kids.map((name, i) => ({ student_id: KID(i), student_name: name, status: 'connected', link_id: `link-${i}`, request_id: null, held_count: 0, oldest_held_expires_at: null })), 'rpc class_memory': [[]], 'rpc my_captures': [[]], 'rpc save_capture': [{ id: 'c', state: 'waiting', review: null, revision: null }], ...data }) }); await page.getByTestId('v6-record').click(); await expect(page.getByTestId('v6-record-sheet')).toBeVisible();
}
const camera = (page: Page) => expect.poll(() => page.getByTestId('v6-camera').locator('video').evaluate(v => (v as HTMLVideoElement).videoWidth)).toBeGreaterThan(0);
async function take(page: Page, way: 'photo' | 'video' | 'audio' | 'text') {
  if (way === 'text') await button(page, /Write it instead/).click();
  else if (way === 'photo') { await button(page, /^Take a photo/).click(); await camera(page); await button(page, 'Take photo').click(); }
  else { await button(page, way === 'video' ? /^Record video/ : /^Record audio/).click(); if (way === 'video') await camera(page); await button(page, 'Start recording').click(); await expect(page.getByText('● Recording on this device')).toBeVisible(); await page.waitForTimeout(700); await page.clock.setFixedTime(new Date(new Date(at('2026-12-23', '17:20')).getTime() + 12_000)); await button(page, 'Stop and review').click(); }
  await expect(check(page)).toBeVisible(); await expect(page.getByText('What is it for?', { exact: true })).toBeVisible(); if (way === 'video') await expect(page.getByRole('switch', { name: /^Keep the sound/ })).toBeVisible();
}
/** Plays the video to its end, as the coach does. */
const toTheEnd = async (page: Page) => { await button(page, 'Play video').click(); await expect(button(page, '✨ Fill in the notes').first()).toBeVisible({ timeout: 15_000 }); };
async function drawn(page: Page, browser: Browser, who: Who, then: string, swap: [string, string][] = []) {
  const acts = await page.getByRole('group', { name: 'In which activity?' }).getByRole('button').allInnerTexts().catch(() => [] as string[]), skills = JSON.stringify(who.skills.slice(0, 3));
  const v6 = await v6On(browser, who, 'recs'); await v6.evaluate(`setStage(9);${acts.length ? `AC[S.exp]=${JSON.stringify(acts)}.map(n=>[n,'x',5,${skills}]);` : ''}E().chips=${skills};render();${then}`); await v6.waitForTimeout(300);
  await v6.evaluate(list => { document.querySelectorAll('#p1 .sim,#p1 .frb').forEach(e => e.remove()); const w = document.createTreeWalker(document.querySelector('#p1')!, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) for (const [a, b] of list) if (n.textContent!.includes(a)) n.textContent = n.textContent!.replace(a, b); }, [DAY, ...swap]); return v6;
}
// What differs on purpose. A switch: V6 gives it no name of its own order; the tick box is the browser's own in V6.
const own = (i: Item) => i.kind === 'picture' || (i.kind === 'button' && /^Any child who can be heard/.test(i.text));
/** The sheet from its top, and again from its end. */
async function same(page: Page, v6: Page, out: (n: string) => string, skip: (i: Item) => boolean = () => false) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); await page.mouse.move(0, 0); await v6.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); const all: string[] = [], inside = '[data-testid=v6-check] *,[data-testid=v6-check-saved] *';
  const room = [await v6.evaluate(() => { const b = document.querySelector('#p1 .cbd')!; return b.scrollHeight - b.clientHeight; }), await page.evaluate(s => { const b = [...document.querySelectorAll(s)].find(e => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)); return b ? b.scrollHeight - b.clientHeight : 0; }, inside)];
  if (Math.abs(room[0] - room[1]) > 4) all.push(`length: V6 ${room[0]}, app ${room[1]}`);
  for (const [name, y] of [['top', 0], ['end', Math.min(...room)]] as const) {
    if (name === 'end' && y < 40) continue;
    await v6.evaluate(y => { document.querySelector('#p1 .cbd')!.scrollTop = y; }, y); await page.evaluate(([s, y]) => { for (const e of document.querySelectorAll(s as string)) if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) { e.scrollTop = y as number; break; } }, [inside, y] as const); await page.waitForTimeout(150);
    await v6.locator('#p1').screenshot({ path: out(`${name}-v6.png`) }); await page.screenshot({ path: out(`${name}-app.png`) });
    const of = async (p: Page, s: string) => (await measure(p, s)).filter(i => !own(i) && !skip(i)).map(i => { const c = { ...i } as Item & Record<symbol, unknown>; for (const s of Object.getOwnPropertySymbols(c)) delete c[s]; return c as Item; }); // two pictures of two cameras are not compared
    all.push(...differences(await of(v6, '#p1 .cr'), await of(page, '[data-testid=v6-check],[data-testid=v6-check-saved]'), []).map(d => `${name}: ${d}`));
  }
  return all;
}
const SENT: [string, string] = ['Sample only: this video is simulated.', 'Only when you tap: up to 3 still pictures, the sound and your words are sent to an AI service, without children’s names in writing. They are used once and not kept.'];
/** The sample of the prototype for this subject, as the service would answer it. */
const notesOf = (v6: Page) => v6.evaluate(`(()=>{const x=AIS[S.exp];return {title:S.cr.title,story:x[1].map((text,i)=>({at:[2,6,10][i],text})),points:[{text:x[2],source:'ai_saw',at:6,quote:'',student:null,skills:[],safety:null},{text:'You gave short, clear cues',source:'ai_heard',at:null,quote:x[4],student:null,skills:[],safety:null}],ideas:[{text:'Use the same setup to start the next class',point:0}],said:S.cr.said}})()`) as Promise<{ said: string } & Record<string, unknown>>;

for (const who of SUBJECTS) test.describe(who.id, () => {
  test('a photo: one child, a parent who has not agreed, two children', async ({ page, browser }, info) => {
    test.setTimeout(90_000); await start(page, who, { no: [3] }); await take(page, 'photo'); await page.getByLabel('What happened?').fill(WORDS); const is = async (name: string, then: string) => expect.soft(await same(page, await drawn(page, browser, who, then), n => info.outputPath(`${name}-${n}`)), name).toEqual([]);
    await button(page, who.kids[1]).click(); await expect(page.getByRole('switch', { name: /^Share a picture/ })).toBeVisible(); await is('one', `act('crdemo:photo',1)`);
    await button(page, who.kids[1]).click(); await button(page, who.kids[3]).click(); await is('not agreed', `act('crdemo:photo',1);S.cr.who=[S.kids[3]];render()`);
    await button(page, who.kids[3]).click(); await button(page, who.kids[0]).click(); await button(page, who.kids[1]).click(); await is('two', `act('crdemo:photo',1);S.cr.who=S.kids.slice(0,2);render()`);
  });
  test('a video: to check, AI writes, the notes', async ({ page, browser }, info) => {
    test.setTimeout(120_000); const answer = await v6On(browser, who, 'recs').then(async v => { await v.evaluate(`setStage(9);act('crdemo:ai',1)`); return notesOf(v); });
    await start(page, who, { data: { 'fn review-words': [{ text: answer.said, parts: [] }], 'fn moment-notes': [answer] } }); await take(page, 'video'); await toTheEnd(page); const done = `document.querySelector('.vrev').classList.add('done')`;
    expect.soft(await same(page, await drawn(page, browser, who, `act('crdemo:video',1);${done}`, [SENT]), n => info.outputPath(`check-${n}`), i => /^\d:\d\d \/ /.test(i.text) /* how long the short clip really ran */), 'to check').toEqual([]);
    await button(page, 'No child').click(); await page.getByTestId('v6-ai-card').getByRole('button').click(); await expect(page.getByText('Notes filled in', { exact: true })).toBeVisible({ timeout: 20_000 });
    expect.soft(await same(page, await drawn(page, browser, who, `act('crdemo:ai',1)`), n => info.outputPath(`notes-${n}`), i => /^\d:\d\d \/ /.test(i.text)), 'the notes').toEqual([]);
  });
  test('a voice recording, a note about a student, and Saved', async ({ page, browser }, info) => {
    test.setTimeout(90_000); await start(page, who); await take(page, 'audio'); const voice = (words: string, dest: string) => `act('crdemo:photo',1);S.cr.mode='audio';S.cr.sim=false;S.cr.real=true;rvMedia[S.cr.id]='x';S.cr.who=[];S.cr.secs=12;S.cr.words='${words}';S.cr.dest='${dest}';render()`;
    await page.getByLabel('Your words').fill(WORDS); expect.soft(await same(page, await drawn(page, browser, who, voice(WORDS, 'review'), [['AI sorts your words into class, students and you. The', 'The recording is sent once to be turned into words, and is not kept there. AI sorts your words into class, students and you. The']]), n => info.outputPath(`review-${n}`)), 'its review').toEqual([]);
    await page.getByRole('switch', { name: /^Make it a class review/ }).click(); await page.getByLabel('What happened?').fill(''); expect.soft(await same(page, await drawn(page, browser, who, voice('', 'class'), [['it stays in this browser until you remove it', 'it stays on this phone for up to 30 days, or until you remove it']]), n => info.outputPath(`kept-${n}`)), 'kept').toEqual([]);
    await page.getByLabel('What happened?').fill('Good'); await button(page, 'Save').click(); await expect(saved(page)).toBeVisible(); expect((await sent(page, 'save_capture')).length).toBe(1);
    expect.soft(await same(page, await drawn(page, browser, who, `${voice('Good', 'class')};act('crsave',1)`), n => info.outputPath(`saved-${n}`)), 'saved').toEqual([]);
    await button(page, 'Done').click(); await page.getByTestId('v6-record').click(); await take(page, 'text'); await button(page, 'A student').click(); expect.soft(await same(page, await drawn(page, browser, who, `act('crdemo:recs',1);act('cropen',1);act('crmode:text',1);act('crdest:stu',1)`), n => info.outputPath(`note-${n}`)), 'a note').toEqual([]);
  });
});
test('a video whose notes do not come, and one still being written', async ({ page, browser }, info) => {
  const who = SUBJECTS[0]; test.setTimeout(90_000); await start(page, who, { data: { 'fn review-words': [{ status: 503, body: { code: 'OFF' } }], 'fn moment-notes': [{ status: 429, body: { code: 'LIMIT' } }] } }); await take(page, 'video'); await page.getByLabel('What happened?').fill('Mine'); await toTheEnd(page); await button(page, 'No child').click(); await page.getByTestId('v6-ai-card').getByRole('button').click();
  await expect(page.getByText('AI is busy or your limit is reached', { exact: true })).toBeVisible(); await expect(page.getByLabel('What happened?')).toHaveValue('Mine'); await expect(check(page).locator('video')).toBeVisible();
  expect.soft(await same(page, await drawn(page, browser, who, `act('crdemo:video',1);S.cr.none=true;S.cr.words='Mine';S.cr.ai={st:'fail',c:'busy'};render()`, [SENT]), n => info.outputPath(`failed-${n}`), i => /^\d:\d\d \/ /.test(i.text)), 'failed').toEqual([]);
  await page.evaluate(() => { (window as any).__data['fn moment-notes'] = [{ wait: true }]; }); await page.getByTestId('v6-ai-card').getByRole('button').click(); await expect(page.getByText('Writing what happened and the key points')).toBeVisible();
  expect.soft(await same(page, await drawn(page, browser, who, `act('crdemo:video',1);S.cr.none=true;S.cr.words='Mine';S.cr.ai={st:'run',s:1};render()`), n => info.outputPath(`writes-${n}`), i => /^\d:\d\d \/ /.test(i.text)), 'writes').toEqual([]);
});
test('Save: the video is gone from memory and phone, only its sound stays here, and nothing said in it is sent', async ({ page }) => {
  const who = SUBJECTS[0]; await start(page, who); const before = await urls(page); await take(page, 'video'); await page.getByLabel('What was said').fill('a secret sentence'); await button(page, 'No child').click(); await page.getByLabel('What happened?').fill('The easel worked'); expect(await sent(page, 'save_capture')).toEqual([]);
  await button(page, 'Save').click(); await expect(saved(page)).toBeVisible(); await expect(page.locator('video')).toHaveCount(0); await expect.poll(() => urls(page)).toBe(before);
  const [[, body]] = await sent(page, 'save_capture'); expect(body.p_capture).toMatchObject({ mode: 'video', has_sound: true, seconds: 12, purpose: 'class' }); expect(JSON.stringify(await sent(page))).not.toContain('secret'); expect(await sent(page, 'upload')).toEqual([]);
  await expect.poll(async () => (await kept(page)).map(r => r.kind)).toEqual(['sound']); const here = await kept(page); /* the draft goes a moment after "Saved" */ expect(here.flatMap(r => r.types).every(t => t.startsWith('audio/'))).toBe(true); expect(JSON.stringify(here)).not.toContain('secret');
});
test('no way to save a video: no control, no menu on a long press, no full screen, no casting', async ({ page }) => {
  await start(page, SUBJECTS[0]); await take(page, 'video'); const v = check(page).locator('video'); expect(await v.evaluate(e => [e.hasAttribute('controls'), e.getAttribute('controlslist'), (e as HTMLVideoElement).disablePictureInPicture, (e as any).disableRemotePlayback])).toEqual([false, 'nodownload nofullscreen noremoteplayback', true, true]);
  expect(await page.getByTestId('v6-film').evaluate(e => !e.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })))).toBe(true); await expect(page.getByText(/download/i)).toHaveCount(0);
});

test('a picture for one parent: what they see, another child’s name, saved and shared', async ({ page, browser }, info) => {
  const who = SUBJECTS[0], kid = who.kids[1], said = 'Tried it alone and smiled at the end'; test.setTimeout(90_000); await start(page, who, { data: { 'rpc share_moment_picture': [{ id: 's', observation: 'o', parents: 1, shared_at: '2026-12-23T11:51:00Z' }] } }); const before = await urls(page);
  await take(page, 'photo'); await button(page, 'A student').click(); await page.getByRole('group', { name: 'In which activity?' }).getByRole('button').nth(2).click(); const acts = await page.getByRole('group', { name: 'In which activity?' }).getByRole('button').allInnerTexts(); await button(page, kid).click(); await page.getByLabel('What happened?').fill(said); await button(page, new RegExp(`^${who.skills[0]}: not noted`)).click();
  expect(await sent(page, 'upload')).toEqual([]); await page.getByRole('switch', { name: /^Share a picture/ }).click(); await expect(page.getByLabel('Caption', { exact: true })).toHaveValue(said); await expect(page.getByTestId('v6-picture-card')).toBeVisible();
  const v6 = `act('crdemo:shr',1)`, never: [string, string][] = [['The original never do.', 'The original never does.']]; expect.soft(await same(page, await drawn(page, browser, who, v6, never), n => info.outputPath(`share-${n}`)), 'what the parent sees').toEqual([]);
  await page.getByLabel('Caption', { exact: true }).fill(`${who.kids[0]} helped too`); expect.soft(await same(page, await drawn(page, browser, who, `${v6};S.cr.cap=S.kids[0]+' helped too';render()`, never), n => info.outputPath(`name-${n}`)), 'another name').toEqual([]); expect(await sent(page, 'upload')).toEqual([]);
  await page.getByLabel('Caption', { exact: true }).fill(said); await button(page, 'Save and share the picture').click(); await expect(saved(page)).toBeVisible(); await expect(page.getByText(new RegExp(`Picture shared with ${kid}`))).toBeVisible();
  expect((await sent(page)).map(c => c[0]).filter(n => /save_capture|prepare|upload|share_moment/.test(n))).toEqual(['save_capture', 'prepare_moment_picture', 'upload', 'share_moment_picture']);
  expect.soft(await same(page, await drawn(page, browser, who, `AC[S.exp]=${JSON.stringify(acts)}.map(n=>[n,'x',5,E().chips]);${v6};act('crsave',1)`), n => info.outputPath(`saved-${n}`)), 'saved and shared').toEqual([]); await button(page, 'Done').click(); await expect.poll(() => urls(page)).toBe(before);
});
// The narrowest and the widest phone: the notes to check, from the top of the sheet to its end, and the words on each button of the foot.
for (const width of [320, 430]) test(`nothing is cut or overlaps at ${width}`, async ({ page }) => {
  const who = SUBJECTS[2], point = { text: 'Kept both arms straight while walking backwards along the low line', source: 'ai_saw', at: 6, quote: '', student: KID(1), skills: who.skills.slice(0, 2).map((skill, i) => ({ skill, value: i ? 'work' : 'up' })), safety: null }; test.setTimeout(60_000);
  await page.setViewportSize({ width, height: 812 }); await start(page, who, { data: { 'fn review-words': [{ text: 'Walk back slowly and look at the wall in front of you', parts: [] }], 'fn moment-notes': [{ title: 'A long name for a short moment', story: [{ at: 2, text: 'The low line is laid out.' }], points: [point], ideas: [{ text: 'Use the same line to start the next class', point: 0 }] }] } });
  await take(page, 'video'); await toTheEnd(page); await button(page, who.kids[1]).click(); await page.getByTestId('v6-ai-card').getByRole('button').click(); await expect(page.getByText('Notes filled in', { exact: true })).toBeVisible({ timeout: 20_000 });
  const slides = await page.getByRole('group', { name: /What is it for|In which activity/ }).getByRole('button').allInnerTexts(), bad = new Set<string>(); // these two rows slide sideways; what has scrolled behind the title and its three steps is not over them
  for (let y = 0; y < 5; y++) { await page.evaluate(y => { for (const e of document.querySelectorAll('[data-testid=v6-check] *')) if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) { e.scrollTop = y * 450; break; } }, y); await page.waitForTimeout(80); for (const w of await cutOff(page, 'check', width)) if (!slides.some(x => w.includes(x)) && !/^(Capture|Review|Keep) over | over (Capture|Review|Keep)$/.test(w)) bad.add(`${y}: ${w}`); }
  expect([...bad]).toEqual([]);
});
test('a picture out of a video: taken where it is paused, and only that goes to the parent', async ({ page, browser }, info) => {
  const who = SUBJECTS[0], kid = who.kids[1]; test.setTimeout(60_000); await start(page, who, { data: { 'rpc share_moment_picture': [{ id: 's', observation: 'o', parents: 1, shared_at: '2026-12-23T11:51:00Z' }] } }); const before = await urls(page); await take(page, 'video'); await button(page, kid).click(); await page.getByLabel('What happened?').fill('Mine');
  await page.getByRole('checkbox', { name: /^Any child who can be heard/ }).click(); await page.getByRole('switch', { name: /^Share a picture/ }).click(); await expect(page.getByText('Pause the video where you like it.', { exact: true })).toBeVisible(); await expect(button(page, 'Choose the picture to share')).toBeDisabled(); await page.getByLabel('Caption', { exact: true }).fill('A good moment');
  await button(page, 'Use this picture').click(); await expect(page.getByTestId('v6-picture-card')).toBeVisible(); await expect(button(page, 'Use this picture instead')).toBeVisible(); await page.screenshot({ path: info.outputPath('grab-app.png') }); expect(await sent(page, 'upload')).toEqual([]);
  await button(page, 'Save and share the picture').click(); await expect(page.getByText(new RegExp(`Picture shared with ${kid}`))).toBeVisible(); await expect(page.getByText('Your notes and the shared picture stay.', { exact: true })).toHaveCount(0); expect((await sent(page)).map(c => c[0]).filter(n => /save_capture|prepare|upload|share_moment/.test(n))).toEqual(['save_capture', 'prepare_moment_picture', 'upload', 'share_moment_picture']);
  await button(page, 'Done').click(); await expect.poll(() => urls(page)).toBe(before);
});
test('on to the class review: its sheet opens with these words, and nothing was saved as a recording', async ({ page }, info) => {
  await start(page, SUBJECTS[0]); await take(page, 'text'); await button(page, 'Class').click(); await page.getByRole('switch', { name: /^Make it a class review/ }).click(); await check(page).getByRole('textbox', { name: 'Your words' }).fill('We balanced on one leg. The walk worked well.'); await button(page, 'Prepare my review').click();
  await expect(page.getByTestId('v6-review-sheet')).toBeVisible(); await expect(check(page)).toHaveCount(0); await expect(page.getByTestId('v6-review-sheet').getByText(/walk worked well/).first()).toBeVisible(); await page.screenshot({ path: info.outputPath('review-app.png') }); expect(await sent(page, 'save_capture')).toEqual([]);
});
test('the server says no to a photo at Save: the way out it advises is there, and works', async ({ page }) => {
  const who = SUBJECTS[0]; await start(page, who, { data: { 'rpc save_capture': [{ refuse: { code: '42501', message: 'The parent has not agreed to this', hint: 'agreement', details: KID(0) } }] } }); await take(page, 'photo'); await button(page, who.kids[0]).click(); await page.getByLabel('What happened?').fill('Mine'); await button(page, 'Save').click();
  await expect(check(page).getByRole('alert').filter({ hasText: 'hasn’t agreed' })).toBeVisible(); await expect(button(page, 'Discard it, or keep only your words')).toBeDisabled(); await page.evaluate(() => { (window as any).__data['rpc save_capture'] = [{ id: 'c', state: 'waiting' }]; });
  await button(page, 'Keep only my words').click(); await button(page, 'Save').click(); await expect(saved(page)).toBeVisible(); const all = await sent(page, 'save_capture'); expect(all[all.length - 1][1].p_capture).toMatchObject({ mode: 'text', words: 'Mine', has_sound: false });
});
test('no connection: Saved, then See in Recordings shows what waits, and that the rest is missing', async ({ page }, info) => {
  await start(page, SUBJECTS[0]); await take(page, 'text'); await button(page, 'Others').click(); await page.getByLabel('What happened?').fill('Only here for now'); await page.evaluate(() => { const w = window as any, inner = w.fetch; w.fetch = (i: any, o: any) => (/my_captures|save_capture/.test(String(i?.url ?? i)) ? Promise.reject(new TypeError('Failed to fetch')) : inner(i, o)); });
  await button(page, 'Save').click(); await expect(saved(page)).toBeVisible(); await expect(page.getByRole('heading', { name: 'Not saved yet', exact: true })).toBeVisible(); await expect(page.getByText('✓', { exact: true })).toHaveCount(0); await page.screenshot({ path: info.outputPath('waits-app.png') }); await button(page, 'See in Recordings').click(); await expect(page.getByTestId('v6-rec1')).toBeVisible(); await expect(page.getByText('Only here for now', { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-error')).toHaveCount(0);
  await tab(page, 'Home'); await button(page, 'Menu').click(); await button(page, /^🎙? ?Recordings/).click(); await expect(page.getByText(/waits on this phone$/)).toBeVisible(); await expect(page.getByText('Only what waits on this phone. The rest could not be loaded.', { exact: true })).toBeVisible();
});
test('the connection comes back while the page is open: it says Saved', async ({ page }) => {
  await start(page, SUBJECTS[0]); await take(page, 'text'); await button(page, 'Others').click(); await page.getByLabel('What happened?').fill('Goes later'); await page.evaluate(() => { const w = window as any, inner = w.fetch; w.__cut = true; w.fetch = (i: any, o: any) => (w.__cut && /save_capture/.test(String(i?.url ?? i)) ? Promise.reject(new TypeError('Failed to fetch')) : inner(i, o)); });
  await button(page, 'Save').click(); const title = (name: string) => page.getByRole('heading', { name, exact: true }); await expect(title('Not saved yet')).toBeVisible(); await page.evaluate(() => { (window as any).__cut = false; window.dispatchEvent(new Event('online')); });
  await expect(title('Saved')).toBeVisible({ timeout: 15_000 }); await expect(page.getByText('In Recordings', { exact: true })).toBeVisible(); expect((await sent(page, 'save_capture')).length).toBe(1);
});
test('the AI card has its coloured ring, as thick as V6 draws it; a video nobody has played has an empty line', async ({ page }) => {
  await start(page, SUBJECTS[0]); await take(page, 'video'); expect(await page.getByTestId('v6-film').evaluate(f => [...f.querySelectorAll('div')].filter(d => d.style.width.endsWith('%') && d.parentElement!.getBoundingClientRect().height === 4).map(d => d.getBoundingClientRect().width))).toEqual([0]); await toTheEnd(page);
  // A browser rounds a line of 1.5 down and a space of 1.5 up, so the line itself is asked for.
  const ring = await page.getByTestId('v6-ai-card').evaluate(e => { const v6 = document.createElement('div'); v6.style.border = '1.5px solid'; document.body.append(v6); const want = parseFloat(getComputedStyle(v6).borderTopWidth); v6.remove(); const a = e.getBoundingClientRect(), b = e.firstElementChild!.getBoundingClientRect(), s = getComputedStyle(e); return { want, is: [b.x - a.x, b.y - a.y, a.right - b.right, a.bottom - b.bottom], image: s.backgroundImage.startsWith('conic-gradient'), from: s.backgroundOrigin }; });
  expect(ring).toEqual({ want: ring.want, is: [ring.want, ring.want, ring.want, ring.want], image: true, from: 'border-box' });
});
test('no connection during a class: what Home knows of it is enough, and it goes with its class, activity and child (15037)', async ({ page, context }) => {
  const who = SUBJECTS[0]; await signIn(page, who, { data: people(who, { 'rpc class_media_agreements': [agree()], 'rpc class_memory': [[]], 'rpc my_captures': [[]], 'rpc save_capture': [{ id: 'c', state: 'waiting', review: null, revision: null }] }) }); await expect(page.getByTestId('v6-loading')).toHaveCount(0); await page.waitForTimeout(500);
  await page.evaluate(() => { const w = window as any, inner = w.fetch; w.__cut = true; w.fetch = (i: any, o: any) => (w.__cut && /supabase/.test(String(i?.url ?? i)) ? Promise.reject(new TypeError('Failed to fetch')) : inner(i, o)); }); await context.setOffline(true);
  await page.getByTestId('v6-record').click(); await button(page, /Write it instead/).click(); await expect(check(page)).toBeVisible(); await expect(button(page, 'Class')).toBeVisible({ timeout: 4000 }); await expect(page.getByRole('group', { name: 'In which activity?' })).toBeVisible();
  await button(page, 'A student').click(); await page.getByRole('group', { name: 'In which activity?' }).getByRole('button').first().click(); await button(page, who.kids[0]).click(); await page.getByLabel('What happened?').fill('Held the line'); await button(page, 'Save').click(); await expect(page.getByRole('heading', { name: 'Not saved yet', exact: true })).toBeVisible();
  await page.evaluate(() => { (window as any).__cut = false; }); await context.setOffline(false); await expect(page.getByRole('heading', { name: 'Saved', exact: true })).toBeVisible({ timeout: 15_000 }); const [[, b]] = await sent(page, 'save_capture'); expect(b.p_capture).toMatchObject({ purpose: 'student', students: [KID(0)], words: 'Held the line' }); expect(b.p_capture.session).toBeTruthy(); expect(b.p_capture.activity_name).toBeTruthy(); expect(b.p_lines).toHaveLength(1);
});
test('no first V6 screen waits for the font of the app before V6, also when it never comes (src/start/parts.ts)', async ({ page }) => {
  await page.route(/Bricolage/, () => undefined); await signIn(page, SUBJECTS[0], { data: people(SUBJECTS[0], { 'rpc my_captures': [[]] }) }); const quick = { timeout: 4000 };
  await page.getByTestId('v6-record').click(); await expect(page.getByRole('button', { name: /^Record audio/ })).toBeVisible(quick); await page.getByTestId('v6-record-sheet').getByRole('button', { name: 'Close', exact: true }).click(); await expect(page.getByTestId('v6-record-sheet')).toHaveCount(0);
  for (const name of ['Classes', 'Students', 'Feedback']) { await button(page, name).click(); await expect(page.getByTestId(`v6-${name.toLowerCase()}`)).toBeVisible(quick); }
  await tab(page, 'Home'); await button(page, 'Menu').click(); await expect(page.getByTestId('v6-menu')).toBeVisible(quick); await button(page, /^🎙? ?Recordings/).click(); await expect(page.getByTestId('v6-recs')).toBeVisible(quick);
});
const row = (id: number, words: string, more: object = {}) => ({ id: `00000000-0000-4000-8000-00000000d00${id}`, revision: 1, session_id: null, batch_id: null, class_name: 'Beginners', starts_at: '2026-12-21T10:30:00Z', students: [], mode: 'photo', purpose: 'class', title: 'Photo, Beginners', words, points: [], seconds: null, activity_key: null, activity_name: null, has_sound: false, from_file: false, with_ai: false, share: null, created_at: '2026-12-21T11:40:00Z', ...more });
const STORY = '0:02 The first thing happened.\n0:06 The second thing happened.', LIST = [row(1, STORY, { mode: 'video', title: 'A short moment', with_ai: true, seconds: 12, points: [{ body: 'Three things were joined', source: 'ai_saw', quote: null, at_seconds: 6 }, { body: 'You gave short, clear cues', source: 'ai_heard', quote: 'One step, then stop', at_seconds: null }] }), row(2, 'Good')];
const LIB = `S.lib=[{id:'a',vid:true,mode:'video',ai:true,title:'A short moment',orig:false,secs:12,n:21,who:[],dest:'class',ctx:{cls:'Beginners',n:21},words:${JSON.stringify(STORY)},pts:[{t:'Three things were joined',src:'seen'},{t:'You gave short, clear cues',src:'heard',q:'One step, then stop'}]},{id:'b',mode:'photo',title:'Photo, Beginners',n:21,who:[],pts:[],words:'Good',dest:'class',ctx:{cls:'Beginners',n:21}}]`;
for (const who of SUBJECTS) test(`Recordings and one recording match V6, ${who.id}`, async ({ page, browser }, info) => {
  test.setTimeout(90_000); await signIn(page, who, { data: people(who, { 'rpc my_captures': [LIST] }) }); const open = async () => { await button(page, 'Menu').click(); await button(page, /^🎙? ?Recordings/).click(); await expect(page.getByTestId('v6-recs')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
  // The words behind a line are closed on both sides. V6 names that button by its label alone; the app says what a tap does (src/v6/memory/parts.tsx).
  const is = async (route: string, state: string) => { const v6 = await v6On(browser, who, route, state); await v6.evaluate(() => document.querySelectorAll('#p1 details').forEach(d => { d.querySelector('.rvq')?.remove(); const s = d.querySelector('summary')!; s.setAttribute('aria-label', `${s.textContent!.replace(' ⌄', '').trim()}. Show the exact words`); })); expect.soft(await sameScreen(page, v6, route, n => info.outputPath(`${route}${state.includes('recask') ? '-ask' : state === 'S.lib=[]' ? '-empty' : ''}-${n}`)), route).toEqual([]); };
  await open(); await is('recs', LIB); await page.getByText('A short moment', { exact: true }).click(); await expect(page.getByTestId('v6-rec1')).toBeVisible(); await is('rec1', `${LIB};S.libid='a'`); await button(page, 'Delete').click(); await is('rec1', `${LIB};S.libid='a';S.recask='all'`);
  await page.evaluate(() => { (window as any).__data['rpc delete_capture'] = [{ id: 'x' }]; (window as any).__data['rpc my_captures'] = [[]]; }); await button(page, 'Delete').click(); await expect(page.getByTestId('v6-recs')).toBeVisible(); await expect(page.getByText('Nothing recorded yet', { exact: true })).toBeVisible(); expect((await sent(page, 'delete_capture')).length).toBe(1); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 6000 }); await is('recs', 'S.lib=[]');
});
