// V6.6-CHG-36 (10-V6.6-CHANGES 4.3, 4.7, 5; V6-R-77, V6-R-79): what the class review does. The app's own outbox and store of the phone; only the server is pretended. Fictional children, a made-up tone.
import { expect, test, type Page } from '@playwright/test';
import { AFTER, CLASS, SUBJECTS, button, calls, klass, line, openHome, openReview, prepareWords, sheet } from './class-review.support';
import type { Data } from './w6-support';

/** Every request of the page to the server, also over a reload. `sound`: it carried a sound. */
type Sent = { name: string; method: string; text: string; sound: boolean };
let sent: Sent[] = [];
const only = (...names: string[]) => sent.filter(s => names.includes(s.name)), ASKED = ['review-words', 'review-sort', 'save_class_review'];
/** Between the app and the pretend server: writes every request down, loses answers, and saves a review by the rules of save_class_review (supabase/candidates/202612281020): one for a class, the same request twice is one, an older revision is refused. */
async function listen(page: Page) {
  sent = []; await page.exposeFunction('__sent', (s: Sent) => { sent.push(s); });
  await page.addInitScript(() => {
    const w = window as any; w.__reviews = {}; w.__requests = {}; w.__deleted = []; w.__lose = 0; w.__silent = [];
    const holdsSound = (b: any): boolean => b instanceof Blob || b instanceof ArrayBuffer || ArrayBuffer.isView(b) || (b instanceof FormData ? [...b.values()].some(v => v instanceof Blob) : typeof b === 'string' && /data:|blob:|base64/.test(b));
    const no = (code: string, hint: string) => new Response(JSON.stringify({ code, hint, message: 'refused' }), { status: 400, headers: { 'Content-Type': 'application/json' } }), yes = (b: unknown) => new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } });
    const save = (b: any, print: string) => {
      const r = b.p_review, had = w.__requests[r.id], now = w.__reviews[r.session]; if (w.__deleted.includes(r.id)) return no('P0409', 'deleted'); if (had?.print === print) return yes(had.answer);
      if (now ? now.id !== r.id || now.revision !== b.p_expected_revision : b.p_expected_revision !== 0) return no('P0409', 'changed');
      w.__reviews[r.session] = { id: r.id, revision: (now?.revision ?? 0) + 1, aim: r.aim, lines: [...(now?.lines ?? []), ...b.p_lines.map((l: any) => l.body)] }; const answer = { id: r.id, revision: w.__reviews[r.session].revision, saved_at: '2026-12-21T11:40:00Z', joined: 0 }; w.__requests[r.id] = { print, answer }; return yes(answer);
    };
    document.addEventListener('readystatechange', () => {
      if (document.readyState !== 'interactive') return; const inner = window.fetch.bind(window);
      window.fetch = async (i: any, o?: any) => {
        const url = String(i?.url ?? i), body = o?.body, name = url.split('?')[0].split('/').pop()!, ours = url.includes('.supabase.co');
        if (ours && !navigator.onLine) throw new TypeError('Failed to fetch');
        void w.__sent({ name, method: o?.method ?? 'GET', text: typeof body === 'string' ? body : '', sound: holdsSound(body) }); if (!ours) return inner(i, o);
        if (w.__silent.includes(name)) return new Promise((_, stop) => { o?.signal?.addEventListener('abort', () => stop(new DOMException('aborted', 'AbortError'))); });
        if (name === 'class_reviews' && (o?.method ?? 'GET') === 'GET') return yes(Object.values(w.__reviews).map((r: any) => ({ id: r.id, revision: r.revision, aim: r.aim ?? null, pace: null, class_notes: [], coach_reflections: [] }))); // the outbox asks whose review was there first
        if (name !== 'save_class_review') return inner(i, o);
        w.__calls.push([name, JSON.parse(body)]); if (w.__refuse) return no(w.__refuse[0], w.__refuse[1]); const answer = save(JSON.parse(body), body); if (w.__lose > 0) { w.__lose--; throw new TypeError('Failed to fetch'); } return answer;
      };
    });
  });
}
test.beforeEach(async ({ page }) => { await listen(page); });
// V6-R-77 and 79 in every test of this file: a sound is in no request but the one that turns it into words.
test.afterEach(() => { expect(sent.filter(s => s.sound && s.name !== 'review-words').map(s => s.name)).toEqual([]); });

const OFF: Data = { functions: { 'review-words': { fail: 503, code: 'OFF' }, 'review-sort': { fail: 503, code: 'OFF' } } };
const WORDS = 'Aarav was unsure at first but became more confident. The gallery walk worked really well. Diya helped a friend finish.', AARAV = 'Unsure at first but became more confident', DIYA = 'Helped a friend finish', WALK = 'Gallery walk worked really well';
const saves = async (page: Page) => (await calls(page)).filter(([n]) => n === 'save_class_review').map(([, b]) => b), bodies = (b: any): string[] => b.p_lines.map((l: any) => l.body);
const says = (page: Page, words: string | RegExp) => expect(sheet(page).getByText(words, typeof words === 'string' ? { exact: true } : {}).first()).toBeVisible();
const save = (page: Page) => button(page, /^Save \d+ notes?$/), saved = (page: Page) => says(page, 'Saved'), /** On this phone only: no "Saved", no tick, nothing said as if it were done (15047). */ notYet = async (page: Page) => { await says(page, 'Not saved yet'); await says(page, /[Ii]t saves by itself when you’re online|tried again by itself/); await expect(sheet(page).getByText(/^(Saved|✓)$|^Done, Coach|added to .* page/)).toHaveCount(0); await says(page, /^As soon as it is saved/); await expect(button(page, 'Write to a parent')).toHaveCount(0); }, reviews = (page: Page) => page.evaluate(() => (window as any).__reviews);
const set = (page: Page, key: string, value: unknown) => page.evaluate(([k, v]) => { (window as any)[k as string] = v; }, [key, value] as const);
/** What this phone keeps: rows of IndexedDB, with the bytes of their sounds. */
const kept = (page: Page): Promise<{ key: string; kind: string; sounds: number[]; words: string }[]> => page.evaluate(() => new Promise(done => {
  const r = indexedDB.open('coachplus-on-this-phone', 1); r.onupgradeneeded = () => { r.result.createObjectStore('rows', { keyPath: 'key' }); r.result.createObjectStore('sounds'); };
  // The sounds lie in a table of their own; one that no row names would be a sound left behind, so it is counted too.
  r.onsuccess = () => { const db = r.result, t = db.transaction(['rows', 'sounds']), rows = t.objectStore('rows').getAll(), sounds = t.objectStore('sounds').getAll(); t.oncomplete = () => { db.close(); const all = rows.result, named = all.reduce((n: number, x: any) => n + x.parts.length, 0); if (named !== sounds.result.length) throw new Error(`${sounds.result.length} sounds, ${named} named`);
    done(all.map((x: any) => ({ key: x.key, kind: x.kind, sounds: x.parts.map((p: any) => p.bytes), words: x.words ?? '' }))); }; };
}));
const waiting = (page: Page) => page.evaluate(() => Object.entries({ ...sessionStorage, ...localStorage }).filter(([k]) => k.startsWith('parentplus.outbox')).map(([, v]) => String(v)).join());
const talk = async (page: Page) => { await button(page, 'Start recording').click(); await button(page, 'Stop and listen').click(); await says(page, 'Listen back'); };
const HEARD = { 'review-words': { text: WORDS, parts: [{ at: 0, text: WORDS }] }, 'review-sort': { fail: 503, code: 'OFF' } };
/** This coach's own saved review of the class, as class_memory gives it. */
const theirs = (id: string, revision: number, over: Parameters<typeof klass>[1] = {}) => { const k = klass(CLASS, { notes: [line({ section: 'class', body: 'From the other phone' })], ...over }); return { ...k, review: { ...k.review!, id, revision } }; };
const memory = (page: Page, rows: unknown[]) => page.evaluate(r => { (window as any).__data.rpcs.class_memory = r; }, rows);

test('write, prepare, save: nothing goes before the tap that says so, then one save with the ticked lines only', async ({ page }) => {
  const at = (s: string) => ({ quote: s, from: WORDS.indexOf(s), to: WORDS.indexOf(s) + s.length }), base = { ask: [], unknown: null, guess: false, activity: null, worked: null, skills: [], theme: null, safety: null, student: null };
  await openReview(page, SUBJECTS[0], { functions: { 'review-sort': { lines: [{ ...base, id: 'l0', section: 'student', student: 'k0', text: AARAV, ...at('Aarav was unsure at first but became more confident.') }, { ...base, id: 'l1', section: 'class', text: WALK, ...at('The gallery walk worked really well.') }, { ...base, id: 'l2', section: 'student', student: 'k4', text: DIYA, ...at('Diya helped a friend finish.') }], ideas: [{ text: 'Another gallery walk', line: 'l1' }], rest: [] } } });
  await button(page, 'Write').click(); await page.getByLabel('Your words about the class').fill(WORDS); await page.waitForTimeout(1500); expect(sent.filter(s => ASKED.includes(s.name) || s.text.includes('unsure'))).toEqual([]);
  await button(page, 'Prepare my review').click(); await says(page, 'Check your review'); await says(page, 'Another gallery walk'); expect(only('review-sort')).toHaveLength(1); expect(JSON.parse(only('review-sort')[0].text)).toMatchObject({ words: WORDS, way: 'wrote' }); expect(only('review-words', 'save_class_review')).toEqual([]);
  await page.getByRole('checkbox', { name: `Keep: ${WALK}` }).click(); await page.waitForTimeout(1200); expect(only('save_class_review')).toEqual([]); expect(sent.filter(s => s.method !== 'GET' && s.name !== 'review-sort' && s.text.includes('friend'))).toEqual([]);
  await save(page).click(); await saved(page); const all = await saves(page); expect(all).toHaveLength(1); expect(bodies(all[0])).toEqual([AARAV, DIYA]); expect(JSON.stringify(all[0])).not.toContain('allery walk'); expect(all[0]).toMatchObject({ p_expected_revision: 0, p_review: { mode: 'write', session: CLASS.id } }); expect(only('review-sort')).toHaveLength(1); expect(await kept(page)).toEqual([]);
});
test('a line taken off and put back, one changed, one added, one removed: the save is what stands there', async ({ page }) => {
  await openReview(page, SUBJECTS[0], OFF); await prepareWords(page, WORDS); const box = page.getByRole('checkbox', { name: `Keep: ${DIYA}` }); await box.click(); await box.click();
  await button(page, `Edit: ${AARAV}`).click(); await page.getByLabel('Edit this line').fill('Braver than last week'); await button(page, 'Done').click(); await button(page, `Edit: ${WALK}`).click(); await button(page, 'Remove').click();
  await button(page, '+ Add a line').first().click(); await page.getByLabel('Edit this line').fill('We ran out of paper'); await button(page, 'Done').click(); await save(page).click(); await saved(page);
  const [b] = await saves(page); expect(b.p_lines.map((l: any) => [l.body, l.student ?? null, l.source, l.edited]).sort()).toEqual([['Braver than last week', 'k0', 'wrote', true], [DIYA, 'k4', 'wrote', false], ['We ran out of paper', null, 'added', false]].sort());
});

for (const [name, functions] of [['off', { 'review-sort': { fail: 503, code: 'OFF' } }], ['full', { 'review-sort': { fail: 429, code: 'LIMIT' } }], ['failing', { 'review-sort': { fail: 502, code: 'PROVIDER' } }], ['answering nonsense', { 'review-sort': { hello: 1 } }]] as const)
  test(`AI is ${name}: the fixed rules sort, and it can be saved`, async ({ page }) => { await openReview(page, SUBJECTS[0], { functions }); await prepareWords(page, WORDS); expect(only('review-sort')).toHaveLength(1); await save(page).click(); await saved(page); expect(bodies((await saves(page))[0])).toEqual([AARAV, WALK, DIYA]); });
test('AI gives no answer: the sheet waits at most 15 seconds, then the fixed rules sort', async ({ page }) => {
  test.setTimeout(90_000); await openReview(page); await set(page, '__silent', ['review-sort']); await button(page, 'Write').click(); await page.getByLabel('Your words about the class').fill(WORDS); await button(page, 'Prepare my review').click(); const from = performance.now();
  await says(page, 'Preparing your review'); await expect(sheet(page).getByText('Check your review', { exact: true })).toBeVisible({ timeout: 17_000 }); expect(performance.now() - from).toBeLessThan(17_000); await save(page).click(); await saved(page); expect(bodies((await saves(page))[0])).toEqual([AARAV, WALK, DIYA]);
});

for (const [name, code, words] of [['off', 'OFF', 'We couldn’t prepare that just now'], ['full', 'LIMIT', 'AI is busy or your limit is reached'], ['hearing nothing', 'NO_WORDS', 'We couldn’t hear any words']] as const)
  test(`the words service is ${name}: write instead, with the sound still there to listen to`, async ({ page }) => {
    await openReview(page, SUBJECTS[0], { functions: { ...OFF.functions, 'review-words': { fail: 503, code } } }); await talk(page); await page.waitForTimeout(1000); expect(only(...ASKED)).toEqual([]); expect(sent.filter(s => s.sound)).toEqual([]);
    await button(page, 'Prepare my review').click(); await says(page, words); expect(only('review-words').map(s => s.sound)).toEqual([true]); await button(page, 'Write it instead').click(); const play = button(page, 'Play'); await expect(play).toBeEnabled(); await play.click();
    await page.getByLabel('Your words about the class').fill(WORDS); await expect(button(page, /^(Play|Pause)$/)).toBeEnabled(); await button(page, 'Prepare my review').click(); await says(page, 'Check your review'); expect(only('review-words')).toHaveLength(1);
    await save(page).click(); await saved(page); expect(bodies((await saves(page))[0])).toEqual([AARAV, WALK, DIYA]); await says(page, /The recording is deleted/); expect(await kept(page)).toEqual([]);
  });
test('Try again after a failure asks once more and goes on', async ({ page }) => { await openReview(page, SUBJECTS[0], OFF); await talk(page); await button(page, 'Prepare my review').click(); await says(page, 'We couldn’t prepare that just now'); await page.evaluate(f => { (window as any).__data.functions = f; }, HEARD); await button(page, 'Try again').click(); await says(page, 'Check your review'); expect(only('review-words')).toHaveLength(2); await save(page).click(); await saved(page); });
test('taps only: no service is asked', async ({ page }) => {
  await openReview(page); await button(page, 'Taps').click(); await button(page, 'Partly').click(); await button(page, 'Kabir').click(); await button(page, 'Joined in well').click(); await button(page, 'Too long').click(); await save(page).click(); await saved(page);
  expect(only('review-words', 'review-sort')).toEqual([]); const all = await saves(page); expect(all).toHaveLength(1); expect(all[0].p_review).toMatchObject({ mode: 'taps', aim: 'part', pace: 'long' }); expect(all[0].p_lines).toMatchObject([{ body: 'Joined in well', student: 'k3', source: 'tapped' }]); expect(all[0].p_skills).toMatchObject([{ skill: 'Engagement', value: 'up' }]);
});

test('QA-DEF-15068: saved without a connection and the page closed: the same coach signs in and it is sent once, word for word', async ({ page, context }) => {
  test.setTimeout(90_000); await openReview(page, SUBJECTS[0], OFF); await context.setOffline(true); await prepareWords(page, WORDS); await save(page).click(); await notYet(page); await page.close(); await context.setOffline(false);
  const back = await context.newPage(); await openHome(back, SUBJECTS[0], OFF); await expect.poll(async () => (await saves(back)).length).toBe(1); expect(bodies((await saves(back))[0])).toEqual([AARAV, WALK, DIYA]); await expect.poll(() => waiting(back)).toBe(''); await back.waitForTimeout(500); expect(await saves(back)).toHaveLength(1);
});
test('no connection: the words are sorted on the phone, kept, said so, and sent once when it returns', async ({ page, context }) => {
  await openReview(page, SUBJECTS[0], OFF); await context.setOffline(true); await prepareWords(page, WORDS); await save(page).click(); await notYet(page); expect(only(...ASKED)).toEqual([]); expect(await waiting(page)).toContain(AARAV); expect(await kept(page)).toEqual([]);
  await context.setOffline(false); await expect.poll(async () => (await saves(page)).length).toBe(1); await expect.poll(() => waiting(page)).toBe(''); await saved(page); await says(page, /^Done, Coach/); await expect(button(page, 'Write to a parent')).toBeVisible(); await expect(sheet(page).getByText('Not saved yet')).toHaveCount(0); await page.evaluate(() => { window.dispatchEvent(new Event('online')); }); await page.waitForTimeout(6500); expect(await saves(page)).toHaveLength(1); expect(bodies((await saves(page))[0])).toEqual([AARAV, WALK, DIYA]);
});
test('no connection: Home does not call the waiting review saved, and does once it is sent (QA-DEF-15059)', async ({ page, context }) => {
  await openReview(page, SUBJECTS[0], OFF); await context.setOffline(true); await prepareWords(page, WORDS); await save(page).click(); await notYet(page); await button(page, 'Done').click(); await expect(page.getByTestId('v6-review-sheet')).toHaveCount(0);
  const home = page.getByTestId('v6-today'); await expect(home.getByText('⏳ Not saved yet', { exact: true })).toBeVisible(); await expect(home.getByText('3 notes', { exact: true })).toBeVisible(); await expect(home.getByText(/notes? saved|Class reviewed/i)).toHaveCount(0);
  await memory(page, [theirs('sent', 1, { notes: [line({ section: 'class', body: WALK }), line({ section: 'class', body: AARAV }), line({ section: 'class', body: DIYA })] })]); // what the server gives once the review is there
  await context.setOffline(false); await expect.poll(async () => (await saves(page)).length).toBe(1); await expect(home.getByText('⏳ Not saved yet', { exact: true })).toHaveCount(0); await expect(home.getByText('3 notes saved', { exact: true })).toBeVisible();
});
test('no connection: Feedback does not call the waiting review saved, and does once it is sent (QA-DEF-15069)', async ({ page, context }) => {
  await openHome(page, SUBJECTS[0], { ...OFF, tables: { academy_staff: [] } }); await page.getByTestId('v6-bottombar').getByRole('button', { name: 'Feedback', exact: true }).click(); await button(page, 'After class').click(); const after = page.getByTestId('v6-feedback'); await after.getByText('Review Beginners', { exact: true }).click();
  await context.setOffline(true); await prepareWords(page, WORDS); await save(page).click(); await notYet(page); await button(page, 'Done').click(); await expect(page.getByTestId('v6-review-sheet')).toHaveCount(0);
  await expect(after.getByText('⏳ Not saved yet', { exact: true })).toBeVisible(); await expect(after.getByText('3 notes', { exact: true })).toBeVisible(); await expect(after.getByText(/notes? saved|Class reviewed/i)).toHaveCount(0);
  await memory(page, [klass(CLASS, { notes: [AARAV, WALK, DIYA].map(body => line({ section: 'class', body })) })]); // as the server has it once it is sent
  await context.setOffline(false); await expect.poll(async () => (await saves(page)).length).toBe(1); await expect(after.getByText('✓ Class reviewed', { exact: true })).toBeVisible(); await expect(after.getByText('⏳ Not saved yet', { exact: true })).toHaveCount(0);
});
test('saved without a connection and refused later: the page never says Saved, it says why (15047)', async ({ page, context }) => {
  await openReview(page, SUBJECTS[0], OFF); await context.setOffline(true); await prepareWords(page, WORDS); await save(page).click(); await notYet(page); await set(page, '__refuse', ['22023', 'child']); await context.setOffline(false);
  await says(page, /A child in it was not in this class/); await says(page, 'Not saved yet'); await expect(sheet(page).getByText(/^(Saved|✓)$|^As soon as/)).toHaveCount(0);
});
test('no connection at Prepare with a recording: it waits, and writing works', async ({ page, context }) => {
  await openReview(page, SUBJECTS[0], { functions: HEARD }); await talk(page); await context.setOffline(true); await button(page, 'Prepare my review').click(); await says(page, 'You’re offline'); expect(only('review-words')).toEqual([]); await expect(button(page, 'Write it instead')).toBeEnabled();
  await context.setOffline(false); await button(page, 'Try again').click(); await says(page, 'Check your review'); expect(only('review-words')).toHaveLength(1);
});
test('the answer of Save is lost: told that it waits, sent again by itself, and there is one review', async ({ page }) => {
  test.setTimeout(60_000); await openReview(page, SUBJECTS[0], OFF); await prepareWords(page, WORDS); await set(page, '__lose', 1); await save(page).click(); await notYet(page);
  await expect.poll(async () => (await saves(page)).length, { timeout: 12_000 }).toBe(2); await expect.poll(() => waiting(page)).toBe(''); await saved(page); const [a, b] = await saves(page); expect(b).toEqual(a); expect(await reviews(page)).toEqual({ [CLASS.id]: { id: a.p_review.id, revision: 1, aim: null, lines: [AARAV, WALK, DIYA] } });
});
test('Save tapped twice at once: one save', async ({ page }) => { await openReview(page, SUBJECTS[0], OFF); await prepareWords(page, WORDS); await save(page).evaluate((e: HTMLElement) => { e.click(); e.click(); }); await saved(page); await page.waitForTimeout(500); expect(await saves(page)).toHaveLength(1); });
test('refused by the server: told why, nothing lost, and one review in the end', async ({ page }) => { await openReview(page, SUBJECTS[0], OFF); await prepareWords(page, WORDS); await set(page, '__refuse', ['22023', 'child']); await save(page).click(); await says(page, /a child you chose was not in this class/); await expect(save(page)).toBeEnabled(); await says(page, AARAV); await set(page, '__refuse', null); await save(page).click(); await saved(page); expect(Object.keys(await reviews(page))).toEqual([CLASS.id]); });

const elsewhere = async (page: Page) => { await set(page, '__reviews', { [CLASS.id]: { id: 'other', revision: 3, aim: 'part', lines: ['From the other phone'] } }); await memory(page, [theirs('other', 3, { aim: 'part' })]); };
test('reviewed on another phone meanwhile: told, nothing lost, and the second Save adds to that one', async ({ page }) => {
  await openReview(page, SUBJECTS[0], OFF); await prepareWords(page, WORDS); await elsewhere(page); await save(page).click(); await says(page, /reviewed on another phone meanwhile/); for (const words of [AARAV, WALK, DIYA]) await says(page, words);
  // Its answer is shown too: the other phone's "Partly" is not lost when this one saves without having answered.
  await expect(button(page, 'Partly')).toHaveAttribute('aria-pressed', 'true'); await save(page).click(); await saved(page); const all = await saves(page); expect(all).toHaveLength(2); expect(all[1]).toMatchObject({ p_expected_revision: 3, p_review: { id: 'other', aim: 'part' } });
  expect(await reviews(page)).toEqual({ [CLASS.id]: { id: 'other', revision: 4, aim: 'part', lines: ['From the other phone', AARAV, WALK, DIYA] } });
});
test('deleted on another phone meanwhile: told, nothing lost, and Save makes a new one', async ({ page }) => {
  await openReview(page, SUBJECTS[0], OFF); await prepareWords(page, WORDS); await elsewhere(page); await save(page).click(); await says(page, /reviewed on another phone meanwhile/);
  await set(page, '__deleted', ['other']); await set(page, '__reviews', {}); await memory(page, []); await save(page).click(); await says(page, /deleted on another phone/); for (const words of [AARAV, WALK, DIYA]) await says(page, words);
  await save(page).click(); await saved(page); const last = (await saves(page)).at(-1); expect(last.p_expected_revision).toBe(0); expect(last.p_review.id).not.toBe('other'); expect((await reviews(page))[CLASS.id].lines).toEqual([AARAV, WALK, DIYA]);
});
test('kept without a connection while another phone saves: told when it returns, and the lines stand in the review again', async ({ page, context }) => {
  await openReview(page, SUBJECTS[0], OFF); await prepareWords(page, WORDS); await page.getByRole('checkbox', { name: `Keep: ${WALK}` }).click(); await context.setOffline(true); await save(page).click(); await notYet(page); await button(page, 'Done').click(); await set(page, '__reviews', { [CLASS.id]: { id: 'other', revision: 3, aim: 'part', lines: ['From the other phone'] } }); await context.setOffline(false);
  await expect(page.getByTestId('v6-refused')).toBeVisible(); expect(await saves(page)).toHaveLength(1); expect((await reviews(page))[CLASS.id].revision).toBe(3); await button(page, 'Open my review').click(); await says(page, /reviewed on another phone meanwhile|Not saved/); for (const words of [AARAV, DIYA]) await says(page, words); await expect(sheet(page).getByText(WALK)).toHaveCount(0);
  await elsewhere(page); await save(page).click(); await expect.poll(async () => (await saves(page)).length).toBe(2); await expect(save(page)).toBeEnabled(); await save(page).click(); await saved(page); expect((await reviews(page))[CLASS.id]).toEqual({ id: 'other', revision: 4, aim: 'part', lines: ['From the other phone', AARAV, DIYA] }); expect(await waiting(page)).toBe('');
});
test('the class was cancelled meanwhile: saved, and told that the notes stay with that day', async ({ page }) => { await openReview(page, SUBJECTS[0], OFF); await prepareWords(page, WORDS); await memory(page, [{ ...theirs('any', 1), cancelled: true }]); await save(page).click(); await saved(page); await says(page, 'This class was cancelled meanwhile. Your notes stay with that day.'); });

/** From Home into the review again: the unfinished one is offered first (V6-SHT-42). */
const resume = async (page: Page) => { await expect(page.getByTestId('v6-today')).toBeVisible(); await button(page, 'Continue').click(); await expect(sheet(page)).toBeVisible(); };
/** No connection, as a phone has it: the page is told, and every request to the server is lost, also one to the pretend server. */
const cut = async (page: Page, off: boolean) => { await page.evaluate(o => { const w = window as any; if (!w.__line) { const inner = w.fetch; w.__line = true; w.fetch = (i: any, x: any) => (w.__off && /supabase/.test(String(i?.url ?? i)) ? Promise.reject(new TypeError('Failed to fetch')) : inner(i, x)); } w.__off = o; }, off); await page.context().setOffline(off); };
for (const back of ['after Save', 'while the lines are checked'] as const) test(`the connection is lost before the review is opened: what Home knows of the class is enough; it returns ${back}: nothing is taken away, and it is saved once (15042)`, async ({ page }) => {
  await openHome(page, SUBJECTS[0], OFF); await expect(page.getByText('Review Beginners', { exact: true })).toBeVisible(); await cut(page, true); await page.getByText('Review Beginners', { exact: true }).click();
  await says(page, 'How did it go?'); await prepareWords(page, WORDS); await says(page, AARAV); await expect(sheet(page).getByText('Aarav', { exact: true }).first()).toBeVisible();
  if (back === 'after Save') { await save(page).click(); await notYet(page); expect(await saves(page)).toHaveLength(0); await cut(page, false); } else { await cut(page, false); await page.waitForTimeout(3000); await says(page, AARAV); await says(page, 'Check your review'); await save(page).click(); }
  await expect.poll(async () => (await saves(page)).length, { timeout: 15_000 }).toBe(1); await page.waitForTimeout(3000); await saved(page); await expect(save(page)).toHaveCount(0); expect(bodies((await saves(page))[0])).toEqual([AARAV, WALK, DIYA]);
  await button(page, 'Done').click(); await page.waitForTimeout(3000); expect(await saves(page)).toHaveLength(1);
});
test('the page is reloaded in the middle of checking: the lines, the ticks and the sound are found again', async ({ page }) => {
  await openReview(page, SUBJECTS[0], { functions: HEARD }); await talk(page); await button(page, 'Prepare my review').click(); await says(page, 'Check your review'); await page.getByRole('checkbox', { name: `Keep: ${WALK}` }).click(); await button(page, 'Yes').click(); await button(page, 'Keep on phone').click(); await page.waitForTimeout(1000);
  const [row] = await kept(page); expect(row.kind).toBe('draft'); expect(row.sounds[0]).toBeGreaterThan(0); expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain('became more confident');
  await page.reload(); await resume(page); await says(page, 'Check your review'); await expect(page.getByRole('checkbox', { name: `Keep: ${WALK}` })).toHaveAttribute('aria-checked', 'false'); await expect(page.getByRole('checkbox', { name: `Keep: ${AARAV}` })).toHaveAttribute('aria-checked', 'true'); await expect(button(page, 'Yes')).toHaveAttribute('aria-pressed', 'true');
  await save(page).click(); await saved(page); await says(page, /stays on this phone only/); expect(bodies((await saves(page))[0])).toEqual([AARAV, DIYA]); expect((await kept(page)).map(r => [r.kind, r.sounds[0]])).toEqual([['sound', row.sounds[0]]]); expect(only('review-words')).toHaveLength(1);
});
test('the phone’s store gives no answer for more than 8 seconds and comes back: a new review is saved, and the older unfinished one is offered (QA-DEF-15112)', async ({ page }) => {
  test.setTimeout(60_000); await page.addInitScript(() => { const open = IDBFactory.prototype.open; IDBFactory.prototype.open = function (...a: [string, number?]) { return sessionStorage.getItem('__silent') ? ({ addEventListener() {} } as unknown as IDBOpenDBRequest) : open.apply(this, a); }; });
  await openReview(page, SUBJECTS[0], OFF); await button(page, 'Write').click(); await page.getByLabel('Your words about the class').fill('The older words'); await expect.poll(async () => (await kept(page)).length).toBe(1); await page.evaluate(() => sessionStorage.setItem('__silent', '1')); await page.reload();
  await page.getByText('Review Beginners', { exact: true }).click(); await says(page, 'How did it go?'); await prepareWords(page, WORDS); await page.waitForTimeout(12_000); await page.evaluate(() => sessionStorage.removeItem('__silent')); await save(page).click(); await saved(page); expect((await kept(page)).map(r => r.words)).toEqual([expect.stringContaining('The older words')]);
  await button(page, 'Done').click(); await expect(button(page, 'Continue')).toBeVisible({ timeout: 30_000 }); await button(page, 'Continue').click(); await expect(page.getByLabel('Your words about the class')).toHaveValue('The older words');
});
test('the phone drops the page while recording: what was said is found again and can be listened to, and nothing was sent', async ({ page }) => {
  await openReview(page, SUBJECTS[0], OFF); await button(page, 'Start recording').click(); await says(page, '● Recording on this phone'); await page.clock.setFixedTime(new Date(Date.parse(AFTER) + 5000)); await expect.poll(async () => (await kept(page)).map(r => [r.kind, r.sounds.length]), { timeout: 12_000 }).toEqual([['draft', 1]]); await page.reload(); await resume(page); await says(page, 'Listen back'); await expect(sheet(page).getByText('0:05 recorded', { exact: true })).toBeVisible();
  expect(only(...ASKED)).toEqual([]);
});
test('the page is reloaded while writing beside a recording: words and sound are found again', async ({ page }) => {
  await openReview(page, SUBJECTS[0], OFF); await talk(page); await button(page, 'Write it myself instead').click(); await page.getByLabel('Your words about the class').fill('Half a sent'); await page.waitForTimeout(1000); await page.reload(); await resume(page); await expect(page.getByLabel('Your words about the class')).toHaveValue('Half a sent'); await expect(button(page, 'Play')).toBeEnabled(); expect(only(...ASKED)).toEqual([]);
});
test('Discard leaves nothing on this phone', async ({ page }) => {
  await openReview(page, SUBJECTS[0], { functions: HEARD }); await talk(page); await button(page, 'Prepare my review').click(); await says(page, 'Check your review'); await button(page, 'Yes').click(); await page.waitForTimeout(900); expect(await kept(page)).toHaveLength(1); await button(page, 'Not yet').click(); await button(page, 'Close').click(); await says(page, 'Keep this draft?'); await sheet(page).getByRole('button', { name: 'Discard', exact: true }).click(); await expect(sheet(page)).toHaveCount(0);
  await expect.poll(() => kept(page)).toEqual([]); await page.waitForTimeout(1500); expect(await kept(page)).toEqual([]); expect(await waiting(page)).toBe(''); for (const again of [false, true]) { if (again) await page.reload(); await page.getByText('Review Beginners', { exact: true }).click(); await says(page, 'How did it go?'); await button(page, 'Close').click(); await expect(sheet(page)).toHaveCount(0); } expect(await saves(page)).toEqual([]);
});
test('Finish later: nothing was sent, and the review goes on where it stood', async ({ page }) => { await openReview(page, SUBJECTS[0], OFF); await prepareWords(page, WORDS); await button(page, 'Close').click(); await button(page, 'Finish later').click(); await expect(sheet(page)).toHaveCount(0); await resume(page); await says(page, AARAV); expect(await saves(page)).toEqual([]); });
// V6 `draftCard`, on Home and on Feedback: the unfinished review with Continue and Discard, in the place of "Review Beginners".
for (const where of ['Home', 'Feedback']) test(`the unfinished review stands on ${where}: Continue goes on, Discard deletes it`, async ({ page }) => {
  await openReview(page, SUBJECTS[0], OFF); await prepareWords(page, WORDS); await button(page, 'Close').click(); await button(page, 'Finish later').click(); await expect(sheet(page)).toHaveCount(0); if (where !== 'Home') await button(page, where).click(); await expect(page.getByText('Unfinished review')).toBeVisible({ timeout: 5000 });
  await button(page, 'Continue').click(); await says(page, AARAV); await button(page, 'Close').click(); await button(page, 'Finish later').click(); await expect(sheet(page)).toHaveCount(0); await button(page, 'Discard').click(); await expect(page.getByText('Unfinished review')).toHaveCount(0); await expect.poll(() => kept(page)).toEqual([]);
});

for (const keep of [false, true]) test(keep ? 'Keep on phone: the sound is here and nowhere else' : 'Delete on save: no sound stays', async ({ page }) => {
  await openReview(page, SUBJECTS[0], { functions: HEARD }); await talk(page); await button(page, 'Prepare my review').click(); await says(page, 'Check your review'); if (keep) await button(page, 'Keep on phone').click(); else await expect(button(page, 'Delete on save')).toHaveAttribute('aria-pressed', 'true'); await page.waitForTimeout(900);
  await save(page).click(); await saved(page); await page.waitForTimeout(1200); const rows = await kept(page); expect(rows.map(r => r.kind)).toEqual(keep ? ['sound'] : []); if (keep) expect(rows[0].sounds[0]).toBeGreaterThan(0);
  // Recordings is told in words that a sound is on this phone.
  const row = (await calls(page)).filter(([n]) => n === 'save_capture').map(([, b]) => b.p_capture); expect(row).toHaveLength(keep ? 1 : 0); if (keep) { expect(row[0]).toMatchObject({ has_sound: true, purpose: 'review', session: CLASS.id }); expect(rows[0].key).toContain(row[0].id); }
  expect(sent.filter(s => s.sound).map(s => s.name)).toEqual(['review-words']); expect((await saves(page))[0].p_review.mode).toBe('voice'); await button(page, 'Done').click(); await expect(sheet(page)).toHaveCount(0);
});
test('an invited coach reviews the class and is not offered a message to a parent; the owner is', async ({ page, browser }) => {
  await openReview(page, SUBJECTS[0], { ...OFF, role: 'coach' }); await prepareWords(page, WORDS); await save(page).click(); await saved(page); await says(page, '1 added to Aarav’s page'); await expect(button(page, 'Write to a parent')).toHaveCount(0); expect(await saves(page)).toHaveLength(1);
  const owner = await browser.newPage(); await openReview(owner, SUBJECTS[0], OFF); await prepareWords(owner, WORDS); await save(owner).click(); await expect(button(owner, 'Write to a parent')).toBeVisible(); await owner.close();
});
