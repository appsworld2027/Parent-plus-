// V6.6-CHG-36, V6-SHT-28 to 33 and 38 to 44: Capture of the class review and the two questions of the sheet, beside V6. Words, places and buttons by compare.ts; the boxes, bars and round controls of the drawing, which it does not read, by `drawn` here.
import { expect, test, type Browser, type Locator, type Page } from '@playwright/test';
import { AFTER, CLASS, SAY, SUBJECTS, button, klass, line, openReview, sameSheet, sheet, v6Review } from './class-review.support';

type Info = { outputPath: (n: string) => string }; type Who = (typeof SUBJECTS)[number];
/** Moves the clock of the page on: the recording is that long. The prototype gets the same seconds. */
const later = (page: Page, seconds: number) => page.clock.setFixedTime(new Date(Date.parse(AFTER) + seconds * 1000));
/** Every box that is drawn, also what a screen reader skips: place, ground, corner and line. The square inside the stop button is V6's ::after. Moving bars are held at the same moment on both sides. */
type Box = { x: number; y: number; w: number; h: number; bg: string; r: number; line: string };
const boxes = (page: Page, root: string): Promise<Box[]> => page.evaluate(sel => {
  document.getAnimations().forEach(a => { try { if (a.effect!.getTiming().iterations === Infinity) { a.pause(); a.currentTime = 0; } else a.finish(); } catch { /* it has ended */ } });
  const top = document.querySelector(sel) as HTMLElement, o = top.getBoundingClientRect(), ox = o.x + top.clientLeft, oy = o.y + top.clientTop, out: Box[] = [], clear = (c: string) => /^rgba\(.*, 0\)$/.test(c) || c === 'transparent', one = (n: number) => Math.round(n * 10) / 10;
  for (const e of top.querySelectorAll<HTMLElement>('*')) {
    const s = getComputedStyle(e), q = e.getBoundingClientRect(), sides = (['Top', 'Right', 'Bottom', 'Left'] as const).map(k => (parseFloat(s[`border${k}Width`]) && s[`border${k}Style`] !== 'none' && !clear(s[`border${k}Color`]) ? s[`border${k}Color`] : '-')), line = sides.every(x => x === '-') ? '' : sides.join(' '); if (!q.width || !q.height || s.visibility === 'hidden' || e.closest('svg')) continue;
    if (!clear(s.backgroundColor) || line) out.push({ x: one(q.x - ox), y: one(q.y - oy), w: one(q.width), h: one(q.height), bg: clear(s.backgroundColor) ? '' : s.backgroundColor, r: one(Math.min(parseFloat(s.borderTopLeftRadius) * (s.borderTopLeftRadius.endsWith('%') ? q.width / 100 : 1), q.width / 2, q.height / 2)), line });
    const a = getComputedStyle(e, '::after'), w = parseFloat(a.width); if (a.content !== 'none' && !clear(a.backgroundColor) && w) out.push({ x: one(q.x - ox + (e.closest('.swr') ? parseFloat(a.left) : (q.width - w) / 2)), y: one(q.y - oy + (q.height - parseFloat(a.height)) / 2), w, h: parseFloat(a.height), bg: a.backgroundColor, r: parseFloat(a.borderTopLeftRadius) * (a.borderTopLeftRadius.endsWith('%') ? w / 100 : 1), line: '' });
  } return out;
}, root);
const say = (b: Box) => `${b.w} by ${b.h} at ${b.x}, ${b.y}, ground "${b.bg}", corner ${b.r}, line "${b.line}"`;
async function drawn(page: Page, v6: Page) {
  await page.waitForTimeout(400); const want = await boxes(v6, '#p1 .hov .hsh'), left = await boxes(page, '[data-testid=v6-review-sheet] > div:last-child'), missing: string[] = [], near = (a: number, b: number) => Math.abs(a - b) <= 2;
  for (const w of want) { const i = left.findIndex(g => near(g.x, w.x) && near(g.y, w.y) && near(g.w, w.w) && near(g.h, w.h) && near(g.r, w.r) && g.bg === w.bg && g.line === w.line); if (i < 0) missing.push(`V6 draws ${say(w)}`); else left.splice(i, 1); }
  expect.soft([...missing, ...left.map(g => `only the app draws ${say(g)}`)]).toEqual([]);
}
/** What only the prototype has: SIMULATED and its sentence "No sound", "Go on with a simulated recording", "Try an example".
 * The names of the four ways and of the ✕ on a moment: V6 reads the drawing out and says the same words for every moment; the app says "Write", and which moment (V6-R-08). Every timer stands still. */
const protoOnly = () => {
  for (let i = 1; i < 9999; i++) { clearTimeout(i); clearInterval(i); } const q = (s: string) => [...document.querySelectorAll<HTMLElement>(`#p1 .hov ${s}`)];
  q('[data-a=rvsim],[data-a=rvex]').forEach(e => e.remove()); q('.cmid>p.m').forEach(e => { if (e.textContent!.startsWith('No sound')) e.remove(); }); q('.sim').forEach(e => { e.previousSibling!.nodeValue = e.previousSibling!.nodeValue!.trimEnd(); e.remove(); });
  q('.rvg button').forEach(e => e.setAttribute('aria-label', e.lastChild!.textContent!)); q('.mth .rvno').forEach(e => e.setAttribute('aria-label', `Take this moment out: ${e.parentElement!.lastChild!.textContent}`));
  // V6 ticks all three steps by a clock; the app ticks what is done, and sorting is not (P314, 28 Dec 2026).
  q('.hsh').forEach(e => { if (e.querySelector('h2')?.textContent !== 'Preparing your review') return; const last = [...e.querySelectorAll<HTMLElement>('.step i')].pop()!; last.textContent = ''; Object.assign(last.style, { background: 'transparent', border: '2px solid var(--ok)', boxSizing: 'border-box' }); });
  // V6's hint in the box names a sample child; the app holds no sample content (tests/v6-no-sample-content.test.ts).
  q('#rvw').forEach(e => { (e as HTMLTextAreaElement).placeholder = 'What worked, a child who stood out, what you would change…'; });
};
async function same(page: Page, browser: Browser, info: Info, name: string, who: Who, script: string) { const v6 = await v6Review(browser, who, script, { edit: protoOnly }); await drawn(page, v6); await sameSheet(page, v6, info, name); }
const shows = (page: Page, words: string) => expect(sheet(page).getByText(words, { exact: true })).toBeVisible();
const press = (page: Page, name: string) => button(page, name).click();
async function record(page: Page, seconds = 0) { await press(page, 'Start recording'); await shows(page, '● Recording on this phone'); if (seconds) { await later(page, seconds); await expect(sheet(page).getByRole('timer')).toHaveText(`0:${seconds}`); } }
async function listen(page: Page) { await record(page, 42); await press(page, 'Stop and listen'); await shows(page, 'Listen back'); }
const HEAR = "act('rvdemo:hear',1)", REC = "act('rvdemo:rec',1);clearInterval(rvT);rvO.rec.acc=24;rvO.rec.t0=Date.now();render()", FNS = (words: unknown) => ({ functions: { 'review-words': words as object, 'review-sort': { fail: 503 } } });

/** V6's soft light around the big microphone (.crd.big), which no box shows. */
const halo = async (page: Page, mic: Locator) => { const c = page.locator('*', { has: mic }).last(); expect.soft(await c.evaluate(e => getComputedStyle(e).boxShadow)).toBe('rgba(58, 190, 255, 0.12) 0px 0px 0px 12px'); };
/* ---------- beside V6, every subject ---------- */
for (const who of SUBJECTS) {
  test(`V6-SHT-28, how did it go, ${who.id}`, async ({ page, browser }, info) => { await openReview(page, who); await halo(page, button(page, 'Start recording')); await same(page, browser, info, `28-${who.id}`, who, "act('rvdemo:start',1)"); });
  test(`V6-SHT-29, recording, ${who.id}`, async ({ page, browser }, info) => { await openReview(page, who); await record(page, 24); await same(page, browser, info, `29-${who.id}`, who, REC); });
  test(`V6-SHT-31, listen back, ${who.id}`, async ({ page, browser }, info) => { await openReview(page, who); await listen(page); await same(page, browser, info, `31-${who.id}`, who, HEAR); });
  test(`V6-SHT-32, write, ${who.id}`, async ({ page, browser }, info) => { await openReview(page, who); await press(page, 'Write'); await shows(page, 'Write a few words'); await same(page, browser, info, `32-${who.id}`, who, "act('rvdemo:start',1);act('rvwrite',1);document.activeElement.blur()"); });
}
/* ---------- beside V6, drawing ---------- */
const D = SUBJECTS[0];
test('V6-SHT-28, two moments kept in class, each with its ✕', async ({ page, browser }, info) => {
  await openReview(page, D, { rpcs: { class_memory: [klass(CLASS, { reviewed: false, notes: [line({ section: 'class', body: 'Paint table was busy', source: 'said', capture: 'c1' }), line({ section: 'class', body: 'Everyone washed their brushes without being asked', source: 'added', capture: 'c2' })] })] } });
  await same(page, browser, info, '28-moments', D, "act('rvdemo:start',1);S.moms=[{id:'x1',ctx:S.rvd.ctx.id,mode:'audio',ok:true,cap:'Paint table was busy',who:[],pts:[],sk:{}},{id:'x2',ctx:S.rvd.ctx.id,mode:'note',ok:true,cap:'Everyone washed their brushes without being asked',who:[],pts:[],sk:{}}];render()");
  await press(page, 'Take this moment out: Paint table was busy'); await expect(sheet(page).getByText('Paint table was busy')).toHaveCount(0); await expect(sheet(page).getByText('Everyone washed', { exact: false })).toBeVisible();
});
test('V6-SHT-30, paused', async ({ page, browser }, info) => { await openReview(page); await record(page, 24); await press(page, 'Pause'); await shows(page, '❚❚ Paused'); await same(page, browser, info, '30', D, `${REC};act('rvpause',1)`); });
test('V6-SHT-32, words written: the button wakes', async ({ page, browser }, info) => { await openReview(page); await press(page, 'Write'); await page.getByLabel('Your words about the class').fill(SAY.drawing); await sheet(page).getByText('If you tap Prepare my review').click(); await page.evaluate(() => (document.activeElement as HTMLElement).blur()); await same(page, browser, info, '32-words', D, "act('rvdemo:start',1);act('rvwrite',1);act('rvex',1);document.activeElement.blur()"); });
for (const [way, script] of [['a recording', `${HEAR};act('rvprep',1)`], ['written words', "act('rvdemo:start',1);act('rvwrite',1);act('rvex',1);act('rvprep',1)"]] as const) test(`V6-SHT-33, preparing ${way}`, async ({ page, browser }, info) => {
  await openReview(page, D, FNS({ text: 'x', parts: [] })); if (way === 'a recording') await listen(page); else { await press(page, 'Write'); await page.getByLabel('Your words about the class').fill(SAY.drawing); }
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.evaluate(() => { const ask = window.fetch; window.fetch = (i, o) => (String((i as Request)?.url ?? i).includes('review-sort') ? new Promise(() => undefined) : ask(i, o)); }); // the words are there, the sorting never ends
  await press(page, 'Prepare my review'); await shows(page, 'Preparing your review'); await page.waitForTimeout(2200); await same(page, browser, info, `33-${way.split(' ')[1]}`, D, script);
});
test('V6-SHT-38, no microphone', async ({ page, browser }, info) => { await openReview(page, D, { mic: 'none' }); await press(page, 'Start recording'); await shows(page, 'We can’t use the microphone here'); await same(page, browser, info, '38', D, "act('rvdemo:blocked',1)"); });
// V6 waits 2.3 seconds before it says so; its state is set at once here.
const FAIL = (why: string) => `${HEAR};rvO.fail='${why}';render()`;
test('V6-SHT-39, offline at Prepare', async ({ page, browser, context }, info) => { await openReview(page); await listen(page); await context.setOffline(true); await press(page, 'Prepare my review'); await shows(page, 'You’re offline'); await same(page, browser, info, '39', D, FAIL('offline')); await press(page, 'Back to my words'); await shows(page, '0:42 recorded'); });
test('V6-SHT-40, the service failed', async ({ page, browser }, info) => { await openReview(page, D, FNS({ fail: 500 })); await listen(page); await press(page, 'Prepare my review'); await shows(page, 'We couldn’t prepare that just now'); await same(page, browser, info, '40', D, FAIL('error')); });
test('V6-SHT-41, no words heard', async ({ page, browser }, info) => { await openReview(page, D, FNS({ text: '', parts: [] })); await listen(page); await press(page, 'Prepare my review'); await shows(page, 'We couldn’t hear any words'); await same(page, browser, info, '41', D, FAIL('empty')); });
test('V6-SHT-43, left while recording', async ({ page, browser }, info) => { await openReview(page); await record(page, 24); await press(page, 'Close'); await shows(page, 'Stop recording?'); await same(page, browser, info, '43', D, `${REC};act('rvclose',1)`); });
test('V6-SHT-44, left while checking', async ({ page, browser }, info) => { await openReview(page); await press(page, 'Taps'); await press(page, 'Yes'); await press(page, 'Close'); await shows(page, 'Keep this draft?'); await same(page, browser, info, '44', D, "act('rvdemo:review',1);act('rvclose',1)"); });
test('V6-SHT-42, an unfinished review found: go on, or start again', async ({ page, browser }, info) => {
  // Home has "Continue" for it; the question stands where a review is asked for elsewhere, as on the page of the class.
  const again = () => button(page, 'Review this class').click(); await openReview(page); await press(page, 'Write'); await page.getByLabel('Your words about the class').fill('Diya was proud.'); await press(page, 'Close'); await press(page, 'Finish later'); await expect(sheet(page)).toHaveCount(0);
  await page.getByTestId('v6-bottombar').getByRole('button', { name: 'Classes', exact: true }).click(); await button(page, 'Open Beginners').click(); await again(); await shows(page, 'You have an unfinished review'); await same(page, browser, info, '42', D, "act('rvdemo:review',1);act('rvclose',1);act('rvlater',1);act('rvrev:any',1)");
  await press(page, 'Continue my draft'); await expect(page.getByLabel('Your words about the class')).toHaveValue('Diya was proud.'); await press(page, 'Close'); await press(page, 'Finish later'); await expect(sheet(page)).toHaveCount(0); await again(); await press(page, 'Discard it and start again'); await shows(page, 'Tap and talk');
});

/* ---------- how it behaves ---------- */
/** Every word and every button, brought into sight, lies whole inside the phone with nothing over it. */
async function whole(page: Page, name: string) {
  await page.waitForTimeout(400); const bad = await page.evaluate(() => {
    const root = document.querySelector('[data-testid=v6-review-sheet] > div:last-child')!, out: string[] = [], wide = document.documentElement.clientWidth, high = document.documentElement.clientHeight;
    const look = (e: Element, name: string, rects: DOMRect[]) => { for (const q of rects) { const x = q.x + q.width / 2, y = q.y + q.height / 2, top = document.elementFromPoint(x, y); if (q.left < 0 || q.right > wide || q.top < 0 || q.bottom > high + 1) out.push(`${name}: outside the phone`); else if (!top || !(e.contains(top) || top.contains(e))) out.push(`${name}: covered`); } };
    for (const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); w.nextNode();) { const n = w.currentNode, e = n.parentElement!; if (!n.textContent!.trim() || e.closest('[aria-hidden=true]')) continue; e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = document.createRange(); r.selectNodeContents(n); look(e, n.textContent!, [...r.getClientRects()]); }
    for (const e of root.querySelectorAll('[role=button],button,textarea')) { e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const q = e.getBoundingClientRect(), n = e.getAttribute('aria-label') || e.textContent!; look(e, n, [q]); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') out.push(`${n}: its words are cut`); }
    if (document.documentElement.scrollWidth > wide) out.push('the page moves sideways'); return out;
  }); expect.soft(bad, name).toEqual([]);
}
for (const [width, height] of [[320, 568], [360, 640], [390, 812], [430, 932]] as const) test(`nothing is cut off or covered at ${width} by ${height}`, async ({ page }, info) => {
  await openReview(page, D, { rpcs: { class_memory: [klass(CLASS, { reviewed: false, notes: [line({ section: 'class', body: 'Paint table was busy', capture: 'c1' })] })] } }); await page.setViewportSize({ width, height });
  const see = async (state: string) => { await whole(page, state); await page.screenshot({ path: info.outputPath(`app-${state}.png`) }); };
  await see('28'); await record(page, 42); await see('29'); expect((await button(page, 'Start again').boundingBox())!.height, 'its words stand on one line, as in V6 (.rvctl .btn)').toBeLessThan(46); await press(page, 'Pause'); await see('30'); await press(page, 'Close'); await see('43'); await press(page, 'Stop and listen'); await shows(page, 'Listen back'); await see('31'); await press(page, 'Write it myself instead'); await see('32');
  await press(page, 'Close'); await see('44');
});
test('the half sheet with three buttons on the smallest phone: no microphone', async ({ page }, info) => { await openReview(page, D, { mic: 'none' }); await page.setViewportSize({ width: 320, height: 568 }); await press(page, 'Start recording'); await shows(page, 'We can’t use the microphone here'); await whole(page, '38'); await page.screenshot({ path: info.outputPath('app-38.png') }); });
for (const [way, leave] of [['Close', (p: Page) => press(p, 'Close')], ['Escape', async (p: Page) => { await p.waitForTimeout(400); /* react-native-web hears Escape once the sheet has slid in */ await p.keyboard.press('Escape'); }], ['Back', async (p: Page) => { await p.waitForFunction(() => history.state?.v6 > 0); /* the app gives itself a new entry some 20 ms after each Back; no finger is faster, this test is */ await p.goBack(); }]] as const) test(`${way}: the first page closes; a recording pauses and asks, and goes on where it was`, async ({ page }) => {
  await openReview(page); await leave(page); await expect(sheet(page)).toHaveCount(0); await expect(page.getByTestId('v6-today')).toBeVisible();
  await page.getByText('Review Beginners', { exact: true }).click(); await record(page, 24); await leave(page); await shows(page, 'Stop recording?'); await shows(page, 'Recording is paused');
  await later(page, 90); await press(page, 'Keep recording'); await shows(page, '● Recording on this phone'); await expect(sheet(page).getByRole('timer')).toHaveText('0:24'); // the minute of the question does not count
  await later(page, 95); await expect(sheet(page).getByRole('timer')).toHaveText('0:29'); await leave(page); await shows(page, 'Stop recording?'); await leave(page); await shows(page, '● Recording on this phone');
  await press(page, 'Close'); await sheet(page).getByRole('button', { name: 'Discard', exact: true }).click(); await expect(sheet(page)).toHaveCount(0); expect(await page.evaluate(() => (window as any).__mics.every((s: MediaStream) => s.getTracks().every(t => t.readyState === 'ended')))).toBe(true);
});
test('a screen reader hears that it records, that it is paused, and what went wrong', async ({ page }) => {
  await openReview(page, D, FNS({ fail: 500 })); await record(page); await expect(sheet(page).getByRole('status')).toHaveText('● Recording on this phone'); await press(page, 'Pause'); await expect(sheet(page).getByRole('status')).toHaveText('❚❚ Paused'); await expect(sheet(page).getByRole('timer')).toHaveText('0:00');
  await press(page, 'Resume'); await press(page, 'Stop and listen'); await press(page, 'Prepare my review'); await expect(sheet(page).getByRole('alert')).toContainText('We couldn’t prepare that just now');
});
test('with reduced motion the wave, the ring and the step that is worked on stand still, and nothing is ticked before it is done', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await openReview(page, D, FNS({ text: 'x', parts: [] })); await record(page); await expect(sheet(page).getByTestId('v6-wave').locator('> *')).toHaveCount(19); expect(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)).toBe(0);
  await press(page, 'Stop and listen'); await page.evaluate(() => { Response.prototype.json = Response.prototype.text = () => new Promise(() => undefined); }); await press(page, 'Prepare my review'); await shows(page, 'Sorting class, children and you');
  const lit = (words: string) => sheet(page).getByText(words, { exact: true }).evaluate(e => { let o = 1; for (let x: Element | null = e; x; x = x.parentElement) o *= Number(getComputedStyle(x).opacity); return o; });
  await page.waitForTimeout(1600); expect([await lit('Turning your recording into words'), await lit('Sorting class, children and you')]).toEqual([1, 0.25]); await expect(sheet(page).getByRole('status').getByText('✓')).toHaveCount(0); expect(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)).toBe(0);
});
