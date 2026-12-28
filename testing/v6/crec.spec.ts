// V6-SCR-61, route `crec` (V6.6-CHG-38): Saved class review beside the locked prototype, four subjects, and its states.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { COACH } from './classesFixture';
import { SIZES, SUBJECTS, asked, fits, goTo, keptIn, openMemory, ready, rewrite, same, sessionOf, at as isoAt, v6With, type Kept } from './memoryFixture';

const at = (n: number) => ({ session: sessionOf(n), batch: 'b1' }), KEPT = `act('rvdemo:kept',1);act('rvgo:crec:'+S.recs[0].id,1);`;
const sample = async (browser: Browser, subject = 'drawing', key = 'drawing') => keptIn(await v6With(browser, 'crec', key), subject);
/** Lets go of what the last class holds: these states are about other lines. */
const only = (kept: Kept, notes: Partial<Kept['rows'][number]['notes'][number]>[]): Kept => ({ ...kept, rows: kept.rows.slice(-1).map(r => ({ ...r, reflections: [], notes: notes.map((n, i) => ({ ...r.notes[0], id: `x${i}`, activity_key: null, activity_name: null, worked: null, quote: null, ...n })) })) });
const open = async (page: Page, browser: Browser, change: (k: Kept) => Kept = k => k, more = {}) => { const { kept, data } = await sample(browser); await openMemory(page, 'crec', at(16), { kept: change(kept), data, ...more }); };

for (const [subject, key] of SUBJECTS) for (const [name, state, n] of [['an earlier class', 'S.recid=HIST().at(-1).id;', 16], ['the class just reviewed', KEPT, 21]] as const) test(`matches V6, ${subject}, ${name}`, async ({ page, browser }, info) => {
  const v6 = await v6With(browser, 'crec', key, state), { kept, data } = await keptIn(v6, subject); await openMemory(page, 'crec', at(n), { subject, kept, data }); await ready(page); await expect(page.getByText(/\d here/)).toBeVisible();
  if (n === 16) await page.getByText('Delete this review', { exact: true }).evaluate(e => { const b = e.closest('button') ?? e.parentElement as HTMLElement; b.replaceChildren(); b.style.cssText = 'height:7px;margin:0;padding:0;border:0;visibility:hidden'; }); // V6 gives its own sample classes no Delete; the class just reviewed has it, compared beside this
  await same(page, v6, 'crec', info);
});
test('matches V6, not reviewed yet; Review this class opens the class review', async ({ page, browser }, info) => {
  const v6 = await v6With(browser, 'crec', 'drawing'); await v6.evaluate(`act('crdemo:photo',1);act('crsave',1)`); await v6.waitForTimeout(3200); await v6.evaluate(`act('crfin',1);act('rvgo:crec:'+HIST().at(-1).id,1)`);
  const { kept, data } = await keptIn(v6, 'drawing'); await openMemory(page, 'crec', at(21), { kept, data }); await ready(page); const here = await page.getByText(/^\d here$/).innerText();
  await rewrite(v6, [['.scr>p.m', 0, here]]); // V6 calls every waiting moment "From your taps"; the app does not say what is not so
  await same(page, v6, 'crec', info); await page.getByRole('button', { name: 'Review this class', exact: true }).click(); await expect(page.getByRole('dialog')).toBeVisible();
});
test('matches V6, before deleting; Keep it keeps it', async ({ page, browser }, info) => {
  const v6 = await v6With(browser, 'crec', 'drawing', `${KEPT}S.recask=true;`), { kept, data } = await keptIn(v6, 'drawing'); await openMemory(page, 'crec', at(21), { kept, data }); await ready(page);
  await page.getByRole('button', { name: 'Delete this review' }).click(); await expect(page.getByText('Delete this review?')).toBeInViewport(); await page.getByTestId('v6-body').last().evaluate(e => { e.scrollTop = 0; }); await same(page, v6, 'crec', info);
  await page.getByRole('button', { name: 'Keep it', exact: true }).click(); await expect(page.getByRole('button', { name: 'Delete this review' })).toBeVisible(); expect(await asked(page, 'delete_class_review')).toEqual([]);
});
test('matches V6, nothing yet', async ({ page, browser }, info) => { const v6 = await v6With(browser, 'crec', 'drawing', 'S.hist=false;'); await openMemory(page, 'crec', {}, { kept: { rows: [], teaching: [] } }); await ready(page); await same(page, v6, 'crec', info); });

test('Delete asks once, deletes that review, says so, and the class has left the history behind it', async ({ page, browser }) => {
  const { kept, data } = await sample(browser); await openMemory(page, 'chist', { batch: 'b1' }, { kept: { ...kept, pictures: 2 }, data }); await page.getByRole('button', { name: /^Wed, 16 Dec/ }).click();
  await page.getByRole('button', { name: 'Delete this review' }).click(); await page.getByRole('button', { name: 'Delete review', exact: true }).dblclick();
  await expect(page.getByTestId('v6-chist')).toBeVisible(); await expect(page.getByText('2 pictures are still with parents', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Mon, 14 Dec/ })).toBeVisible(); await expect(page.getByRole('button', { name: /^Wed, 16 Dec/ })).toHaveCount(0); expect(await asked(page, 'delete_class_review')).toEqual([{ p_review: 'rev16' }]);
});
test('Delete that is refused leaves everything and says so; one deleted on another phone counts as deleted', async ({ page, browser }) => {
  await open(page, browser, k => ({ ...k, refuse: '42501' } as Kept)); const press = async () => { await page.getByRole('button', { name: 'Delete this review' }).click(); await page.getByRole('button', { name: 'Delete review', exact: true }).click(); };
  await press(); await expect(page.getByText('Not deleted. Please try again in a moment.')).toBeVisible(); await expect(page.getByText('Good energy from the whole group')).toBeVisible();
  await page.evaluate(() => { Object.assign((window as any).__memory, { refuse: 'P0409', hint: 'deleted' }); }); await page.getByRole('button', { name: 'Delete review', exact: true }).click(); await expect(page.getByText('Review deleted', { exact: true })).toBeVisible();
});
test('every line shows its source, and one tap the exact words behind it', async ({ page, browser }) => {
  await open(page, browser, k => only(k, [{ body: 'Kabir led the group', source: 'said', quote: 'Kabir led the whole group today' }, { body: 'By hand', source: 'added' }, { body: 'Three shapes', source: 'ai_saw' }, { body: 'Short cues', source: 'ai_heard', quote: 'one, two, stretch', edited: true }, { body: 'Tapped', source: 'tapped', quote: 'never shown' }]));
  const said = page.getByRole('button', { name: 'You said. Show the exact words' }).or(page.getByRole('button', { name: 'You said. Hide the exact words' })); await expect(said).toHaveAttribute('aria-expanded', 'false'); await said.click(); await expect(page.getByText('“Kabir led the whole group today”')).toBeVisible(); await said.click(); await expect(page.getByText('“Kabir led the whole group today”')).toHaveCount(0);
  for (const s of ['You added', 'AI saw, you checked', 'You tapped']) { await expect(page.getByText(s, { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: s })).toHaveCount(0); }
  await expect(page.getByText('Heard in the video, then edited ⌄')).toBeVisible();
});
test('a line about a child’s safety is marked', async ({ page, browser }) => { await open(page, browser, k => only(k, [{ body: 'Aarav hurt his knee', section: 'student', student: 'k0', student_name: 'Aarav', safety: 'injury' }])); await expect(page.getByText('About a child’s safety. Never sent to parents.')).toBeVisible(); });
test('a child of the list opens their page; one who left has no way there', async ({ page, browser }) => {
  const { kept, data } = await sample(browser); data.students[4].archived_at = '2026-12-18T00:00:00Z'; const two = only(kept, [{ section: 'student', student: 'k0', student_name: 'Aarav' }, { section: 'student', student: 'k4', student_name: 'Diya' }]);
  await openMemory(page, 'crec', at(16), { kept: two, data }); await expect(page.getByText('Diya', { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: /^Diya/ })).toHaveCount(0); await page.getByRole('button', { name: /^Aarav/ }).click(); await expect(page.getByTestId('v6-student')).toBeVisible();
});
test('an owner reads a staff coach’s review: whose it is, no reflections, no Delete, no Review this class', async ({ page, browser }) => {
  await open(page, browser, k => ({ ...k, rows: k.rows.map(r => ({ ...r, mine: false, coach_id: 'c2', coach_name: 'Meera Iyer', reflections: [] })) }));
  await expect(page.getByText('Reviewed by Meera Iyer · 6 here')).toBeVisible(); await expect(page.getByText('The coach said ⌄').first()).toBeVisible(); for (const s of ['Delete this review', 'Review this class', 'You · only you see this', 'Originals']) await expect(page.getByText(s)).toHaveCount(0);
});
test('a review that waits on this phone stands here already, and can be deleted once it is sent', async ({ page, browser, context }) => {
  const { kept, data } = await sample(browser); await openMemory(page, 'crec', at(16), { kept, data }); await page.getByRole('button', { name: 'Back', exact: true }).click();
  await context.setOffline(true); await page.evaluate(([owner, starts, ends]) => { const data = { review: { id: 'w1', session: 'mon1', mode: 'write', aim: 'yes' }, lines: [{ id: 'l1', section: 'class', body: 'Everyone finished a picture', source: 'wrote' }], skills: [], reflections: [], base: 0, shown: { batch: 'b1', className: 'Beginners', startsAt: starts, endsAt: ends, children: {} } };
    [localStorage, sessionStorage].forEach(s => s.setItem('parentplus.outbox.v1', JSON.stringify([{ id: 'i1', kind: 'review', key: 'mon1', owner, academy: 'academy-test', at: Date.now(), data, tried: false, before: [] }]))); window.dispatchEvent(new StorageEvent('storage', { key: 'parentplus.outbox.v1' })); }, [COACH, isoAt('2026-12-21', '16:00'), isoAt('2026-12-21', '17:00')]);
  await goTo(page, 'crec', at(21)); await expect(page.getByText('Everyone finished a picture')).toBeVisible(); await expect(page.getByText('From your written words', { exact: true })).toBeVisible();
  await expect(page.getByText('This review waits on this phone. You can delete it once it is sent.')).toBeVisible(); await expect(page.getByRole('button', { name: 'Delete this review' })).toHaveCount(0);
});
test('without attendance the line only says where the review came from; how long the class felt is said', async ({ page, browser }) => {
  const { kept, data } = await sample(browser); data.attendance = []; await openMemory(page, 'crec', at(16), { kept: { ...kept, rows: kept.rows.map(r => ({ ...r, review: { ...r.review!, mode: 'taps' as const, pace: 'long' as const } })) }, data });
  await expect(page.getByText('From your taps', { exact: true })).toBeVisible(); await expect(page.getByText('Class felt too long')).toBeVisible();
});
test('loading, then an error with a way to try again', async ({ page, browser }) => {
  await open(page, browser, k => ({ ...k, slow: true } as Kept)); await expect(page.getByTestId('v6-loading')).toBeVisible(); await page.evaluate(() => { const w = window as any; w.__memory.slow = false; w.__memory.fails = true; w.__answer(); }); await expect(page.getByTestId('v6-error')).toBeVisible();
  await page.evaluate(() => { (window as any).__memory.fails = false; }); await page.getByRole('button', { name: 'Try again' }).click(); await expect(page.getByText('Good energy from the whole group')).toBeVisible();
});
test('without a connection what was read stays readable', async ({ page, browser, context }) => {
  await open(page, browser); await expect(page.getByText('Good energy from the whole group')).toBeVisible(); await context.setOffline(true); await page.getByRole('button', { name: 'Back', exact: true }).click(); await goTo(page, 'crec', at(16));
  await expect(page.getByText('Good energy from the whole group')).toBeVisible();
});
for (const [size, width] of SIZES) test(`no word is cut or covered, ${width}`, async ({ page, browser }) => { await page.setViewportSize({ width, height: 812 }); await open(page, browser, undefined, { size }); await ready(page); await fits(page, 'crec', width); });
test('two coaches reviewed one class: each aim and each line has its coach', async ({ page, browser }) => {
  await open(page, browser, k => { const r = k.rows.at(-1)!; return { ...k, rows: [{ ...r, mine: false, coach_id: 'c2', coach_name: 'Meera Iyer', reflections: [], review: { ...r.review!, id: 'm', aim: 'yes' as const }, notes: [{ ...r.notes[0], id: 'm1', body: 'Calm start' }] }, { ...r, mine: false, coach_id: 'c3', coach_name: 'Ravi Rao', reflections: [], review: { ...r.review!, id: 'v', aim: 'no' as const }, notes: [{ ...r.notes[0], id: 'v1', body: 'Too loud' }] }] }; });
  await expect(page.getByText('Reviewed by Meera Iyer · Reviewed by Ravi Rao · 6 here')).toBeVisible(); await expect(page.getByText('✓ Aim reached')).toBeVisible(); await expect(page.getByText('○ Aim not reached yet')).toBeVisible();
  await expect(page.getByText('Meera Iyer', { exact: true })).toHaveCount(2); await expect(page.getByText('Ravi Rao', { exact: true })).toHaveCount(2); // the aim and the line
});
test('an owner opens a staff coach’s class with moments only: it says so, and whose they are', async ({ page, browser }) => {
  await open(page, browser, k => ({ ...k, rows: k.rows.map(r => ({ ...r, mine: false, coach_id: 'c2', coach_name: 'Meera Iyer', review: null, reflections: [] })) }));
  await expect(page.getByText('Not reviewed yet · Moments of Meera Iyer · 6 here')).toBeVisible(); await expect(page.getByRole('button', { name: 'Review this class' })).toHaveCount(0);
});
test('a review that was deleted meanwhile says so', async ({ page, browser }) => { await open(page, browser, k => ({ ...k, rows: k.rows.slice(0, 2) })); await expect(page.getByText('This review is no longer here')).toBeVisible(); });
/** The sound of a class review, kept on this phone: its row in Recordings, and the sound where lane D's store puts it. */
const SOUND = { id: 'snd1', revision: 1, session_id: 'mon1', batch_id: 'b1', class_name: 'Beginners', starts_at: isoAt('2026-12-21', '16:00'), students: [], mode: 'audio', purpose: 'review', title: 'Class review, Beginners', words: '', points: [], seconds: 42, activity_key: null, activity_name: null, has_sound: true, from_file: false, with_ai: false, share: null, created_at: isoAt('2026-12-21', '17:05') };
const keepHere = (page: Page) => page.evaluate(async owner => { const db = await new Promise<IDBDatabase>((ok, no) => { const q = indexedDB.open('coachplus-on-this-phone', 1); q.onupgradeneeded = () => { q.result.createObjectStore('rows', { keyPath: 'key' }); q.result.createObjectStore('sounds'); }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const key = `sound|${owner}|snd1`, t = db.transaction(['rows', 'sounds'], 'readwrite'); t.objectStore('rows').put({ key, owner, kind: 'sound', at: Date.now(), name: '', parts: [{ id: 'snd1', seconds: 42, type: 'audio/webm', bytes: 4 }] }); t.objectStore('sounds').put(new Uint8Array([1, 2, 3, 4]).buffer, `${key}|snd1`); await new Promise(ok => { t.oncomplete = ok; }); db.close(); }, COACH);
const soundsHere = (page: Page) => page.evaluate(async () => { const db = await new Promise<IDBDatabase>(ok => { const q = indexedDB.open('coachplus-on-this-phone', 1); q.onsuccess = () => ok(q.result); }), q = db.transaction('sounds').objectStore('sounds').count(); const n = await new Promise(ok => { q.onsuccess = () => ok(q.result); }); db.close(); return n; });
async function withSound(page: Page, browser: Browser, state = '') { const v6 = await v6With(browser, 'crec', 'drawing', `${KEPT}${state}`), { kept, data } = await keptIn(v6, 'drawing'); await openMemory(page, 'today', {}, { kept: { ...kept, captures: [SOUND] }, data }); return v6; }
test('matches V6, the sound kept on this phone; Delete originals now removes it here and from Recordings, the notes stay', async ({ page, browser }, info) => {
  const v6 = await withSound(page, browser, `S.recs[0].orig=[{id:'snd1',secs:42,sim:1}];`); await keepHere(page); await goTo(page, 'crec', at(21)); await expect(page.getByText('On this phone only, until 20 Jan.')).toBeVisible(); await same(page, v6, 'crec', info);
  await page.getByRole('button', { name: 'Delete originals now' }).click(); await expect(page.getByText('Originals deleted. Your notes stay')).toBeVisible(); await expect(page.getByText('Not kept. Only the notes above were saved.')).toBeVisible();
  expect(await asked(page, 'delete_capture')).toEqual([{ p_capture: 'snd1' }]); expect(await soundsHere(page)).toBe(0); await expect(page.getByRole('button', { name: 'Delete this review' })).toBeVisible();
});
test('the sound is on another phone: it says so, and never "Not kept"', async ({ page, browser }) => {
  await withSound(page, browser); await goTo(page, 'crec', at(21)); await expect(page.getByText('The sound is not on this phone. It stays only on the phone you recorded with, for up to 30 days, and its browser may clear it sooner.')).toBeVisible(); await expect(page.getByText('Not kept.', { exact: false })).toHaveCount(0); await expect(page.getByRole('button', { name: 'Delete originals now' })).toHaveCount(0);
});
/** This phone's store from now on refuses to delete, or to be read. */
const phoneRefuses = (page: Page, what: 'delete' | 'read') => page.evaluate(what => { const P = IDBObjectStore.prototype as any; for (const m of what === 'delete' ? ['delete'] : ['get', 'getAll', 'getAllKeys', 'openCursor']) { const was = P[m]; P[m] = function (...a: unknown[]) { if (this.transaction.db.name === 'coachplus-on-this-phone') throw new DOMException('refused', 'UnknownError'); return was.apply(this, a); }; } }, what);
test('the phone refuses to delete the sound: it says so, the sound still stands there and nothing was deleted (P358)', async ({ page, browser }) => {
  await withSound(page, browser); await keepHere(page); await goTo(page, 'crec', at(21)); await expect(page.getByText(/^On this phone only, until/)).toBeVisible(); await phoneRefuses(page, 'delete');
  await page.getByRole('button', { name: 'Delete originals now' }).click(); await expect(page.getByText('That did not work. Please try again')).toBeVisible(); await expect(page.getByRole('button', { name: 'Delete originals now' })).toBeEnabled(); await expect(page.getByText('Not kept.', { exact: false })).toHaveCount(0);
  expect(await asked(page, 'delete_capture')).toEqual([]); expect(await soundsHere(page)).toBe(1);
});
test('the phone’s store cannot be read: nothing is said about the sound (P358)', async ({ page, browser }) => {
  await withSound(page, browser); await keepHere(page); await phoneRefuses(page, 'read'); await goTo(page, 'crec', at(21)); await expect(page.getByRole('button', { name: 'Delete this review' })).toBeVisible(); await page.waitForTimeout(500);
  await expect(page.getByText(/The sound is not on this phone|Not kept\./)).toHaveCount(0);
});
test('two sounds, one of them on another phone: both are spoken of (P358)', async ({ page, browser }) => {
  await withSound(page, browser); await keepHere(page); await page.evaluate(() => { const m = (window as any).__memory; m.captures.push({ ...m.captures[0], id: 'snd2' }); }); await goTo(page, 'crec', at(21));
  await expect(page.getByText(/^On this phone only, until/)).toBeVisible(); await expect(page.getByText(/^The sound is not on this phone/)).toBeVisible();
});
