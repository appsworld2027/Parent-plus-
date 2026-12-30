// The words tab in a real browser under the lab's own header: the real tab, worker and download; a stand-in for the maker's engine and model (CI never fetches the model).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';
import { rolldown } from 'rolldown';

const HOME = 'https://lab.test', MODEL = 'https://huggingface.co/invented/model.cact', file = Buffer.alloc(300_000, 7), sum = (b: Buffer | string) => createHash('sha256').update(b).digest('hex'), files = [{ url: MODEL, bytes: file.length, sha256: sum(file) }, { url: '/admin/voice/needle/needle.wasm', bytes: 1, sha256: sum('x') }];
const HEADER = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src 'self'; media-src blob:; worker-src 'self'; connect-src 'self' https://zcgcnycnanqkbdlwojln.supabase.co https://huggingface.co https://*.hf.co; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
/** The worker reaches no address at all (CONTRACT section 7). */
const NOWHERE = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'", LOOK = /<style>.*?<\/style>/s.exec(readFileSync('public/admin/voice.html', 'utf8'))![0];
// Stands for the maker's engine. Like a bad one it tries every way out, and writes down as its words how many worked.
const NEEDLE = `var createNeedle = async () => { let at = 16, out = '', ways = 0; for (const u of ['/admin/leak', 'https://huggingface.co/leak', 'https://zcgcnycnanqkbdlwojln.supabase.co/leak']) { try { await fetch(u, { mode: 'no-cors' }); ways++; } catch {} try { const x = new XMLHttpRequest(); x.open('GET', u, false); x.send(); ways++; } catch {} } const m = new Uint8Array(1 << 24); return { HEAPU8: m, UTF8ToString: () => out, _malloc: n => { if (at + n > m.length) at = 16; const p = at; at += (n + 7) & ~7; return p; }, _free() {}, _needle_last_error: () => 0, _needle_load: () => 0, _needle_models: () => 2,
  _needle_transcribe: () => { out = JSON.stringify({ words: [{ word: 'Good', start: 0.5, end: 1, probability: 0.9 }, { word: 'work', start: 1, end: 2.5, probability: 0.8 }, ...(ways ? [{ word: 'LEAKED' + ways, start: 2.5, end: 2.6, probability: 1 }] : [])] }); return 1; } }; };`;
/** Stands for the program of IndicConformer, which tries every way out too. A first byte 9 of the model: too little memory; 8: the worker dies in the middle. */
const SIGNS = '<unk> 0\n▁मीरा 1\n▁LEAKED 2\n<blk> 3\n', ONNX = `let ways = 0, kind = 0; const out = (async () => { for (const u of ['/admin/leak', 'https://huggingface.co/leak']) try { await fetch(u, { mode: 'no-cors' }); ways++; } catch {} })();
  export const env = { wasm: {} }; export class Tensor { constructor(type, data, dims) { Object.assign(this, { type, data, dims }); } } export const InferenceSession = { async create(model) { await out; kind = model[0]; if (kind === 9) throw new RangeError('WebAssembly.Memory(): could not allocate memory'); return { async run() { if (kind === 8) { setTimeout(() => { throw new Error('gone'); }); return new Promise(() => {}); } const data = new Float32Array(8).fill(-9); data[1] = -0.1; data[4 + (ways ? 2 : 3)] = -0.1; return { logprobs: { data, dims: [1, 2, 4] } }; } }; } };`;
const hindiFiles = (kind = 7) => { const model = Buffer.alloc(300_000, 7); model[0] = kind; return { model, indic: [{ url: 'https://huggingface.co/invented/hindi.onnx', bytes: model.length, sha256: sum(model) }, { url: '/admin/voice/onnx/signs.txt', bytes: Buffer.byteLength(SIGNS), sha256: sum(SIGNS) }, { url: '/admin/voice/onnx/ort-wasm-simd-threaded.wasm', bytes: 1, sha256: sum('y') }] }; };
let built: Record<string, string>;
const bundle = async (input: string) => { const b = await rolldown({ input, platform: 'browser' }), { output } = await b.generate({ format: 'iife' }); await b.close(); return output[0].code; };
test.beforeAll(async () => { const [page, worker] = await Promise.all([bundle('testing/voice-lab/hear-page.ts'), bundle('admin/voice-lab/hear/worker.ts')]); built = { '/page.js': page, '/admin/voice/worker.js': worker, '/admin/voice/needle/needle.js': NEEDLE, '/admin/voice/needle/needle.wasm': 'x', '/admin/voice/onnx/ort.wasm.bundle.min.js': ONNX, '/admin/voice/onnx/signs.txt': SIGNS, '/admin/voice/onnx/ort-wasm-simd-threaded.wasm': 'y' }; });

/** Opens the page; gives every request that left it. What the header refuses never arrives here. `worker`: the header of the worker. */
async function open(page: Page, set: object = {}, maker?: (r: Route) => Promise<void> | void, worker = NOWHERE): Promise<string[]> {
  const asked: string[] = [];
  await page.context().route('**/*', r => {
    const u = new URL(r.request().url()); asked.push(u.href); if (u.href === MODEL || u.href.endsWith('/hindi.onnx')) return maker ? maker(r) : r.fulfill({ body: file, headers: { 'access-control-allow-origin': '*' } });
    const body = u.pathname === '/admin/voice.html' ? '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Words</title>' + LOOK + '</head><body><main></main><script src="/page.js"></script></body></html>' : u.origin === HOME ? built[u.pathname] : undefined;
    return body === undefined ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ body, headers: { 'content-type': u.pathname.endsWith('.html') ? 'text/html' : u.pathname.endsWith('.wasm') ? 'application/wasm' : 'text/javascript', 'content-security-policy': u.pathname === '/admin/voice/worker.js' ? worker : HEADER } });
  });
  await page.goto(`${HOME}/admin/voice.html#${encodeURIComponent(JSON.stringify(set))}`); await expect(page.getByRole('heading', { name: 'Engines', exact: true })).toBeVisible(); await expect(page.getByRole('listitem').first()).toBeVisible(); return asked;
}
const engine = (p: Page, name: string) => p.getByRole('listitem', { name, exact: true }), answer = (p: Page, name: string) => p.getByRole('article', { name, exact: true }), runAll = (p: Page) => p.getByRole('button', { name: 'Run all' });
const pick = async (p: Page, ...names: string[]) => { for (const c of await p.getByRole('group', { name: 'Engines to compare' }).getByRole('checkbox').all()) if (await c.isEnabled()) await c.setChecked(names.includes(String(await c.getAttribute('value')))); };

test('VL-B-01, B-13: state with its reason, where the sound goes, cost and limit', async ({ page }) => {
  await open(page, { cloud: ['groq-a', 'nokey'] });
  await expect(engine(page, 'Shruti')).toContainText('Needs download'); await expect(engine(page, 'Shruti')).toContainText('30 MB'); await expect(engine(page, 'Shruti')).toContainText('Sound stays on this phone');
  await expect(engine(page, 'GROQ-A')).toContainText('Ready'); await expect(engine(page, 'GROQ-A')).toContainText('Sound leaves this phone'); await expect(engine(page, 'GROQ-A')).toContainText('19 of 20 left today'); await expect(engine(page, 'NOKEY')).toContainText('Needs key'); await expect(engine(page, 'NOKEY')).toContainText('No key is set for this service yet.');
  await page.getByLabel('Engine for live words').selectOption({ label: 'PHONE-SERVICE' }); await expect(page.getByText('Sound may leave this phone: ')).toBeVisible();
});
test('VL-B-02, B-03, B-04: words while I talk, then the final beside them with the differences marked', async ({ page }) => {
  await open(page); await page.getByLabel('Engine for live words').selectOption({ label: 'TALKER' }); await page.getByRole('button', { name: 'Start talking' }).click();
  await expect(page.getByTestId('live-words')).toContainText('Good work Mira'); await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await expect(page.getByText('First word after 1.2 s')).toBeVisible(); await expect(page.getByText('0.8 s behind')).toBeVisible();
  const live = page.getByRole('region', { name: 'While talking' }), final = page.getByRole('region', { name: 'Final' }); await expect(live.locator('mark')).toHaveText(['work', 'was']); await expect(final.locator('mark')).toHaveText(['walk', 'is', 'today']);
  expect(await live.locator('mark').first().evaluate(m => getComputedStyle(m).textDecorationLine)).toBe('underline'); expect(await page.evaluate(() => (globalThis as unknown as { rows: unknown[] }).rows.length)).toBe(2);
});
test('VL-B-05, B-06: the same bytes reach every engine; full, broken and slow ones do not stop the others', async ({ page }) => {
  await open(page, { cloud: ['groq-a', 'groq-b', 'full', 'breaks', 'slow'] }); await pick(page, 'groq-a', 'groq-b', 'full', 'breaks', 'slow', 'talker'); await runAll(page).click();
  for (const n of ['GROQ-A', 'GROQ-B']) await expect(answer(page, n)).toContainText('Good work Mira was brave today'); await expect(answer(page, 'FULL')).toContainText('The service is full just now'); await expect(answer(page, 'BREAKS')).toContainText('The service failed'); await expect(answer(page, 'SLOW')).toContainText('Listening');
  await page.getByRole('button', { name: 'Stop all' }).click(); await expect(answer(page, 'SLOW')).toContainText('You stopped this run'); await expect(runAll(page)).toBeEnabled();
  const asked = await page.evaluate(() => (globalThis as unknown as { asked: { bytes: number }[] }).asked); expect(asked).toHaveLength(5); expect(new Set(asked.map(a => a.bytes)).size).toBe(1);
});
test('VL-B-07, B-08: numbers only after I typed what was said', async ({ page }) => {
  await open(page, { cloud: ['groq-a'] }); await pick(page, 'groq-a'); await runAll(page).click(); await expect(answer(page, 'GROQ-A')).toContainText('0.7 s'); await expect(answer(page, 'GROQ-A')).not.toContainText('%');
  await page.getByLabel('What was really said').fill('Good work Mira is brave'); await expect(answer(page, 'GROQ-A')).toContainText('40% wrong words (2 of 5)'); await expect(answer(page, 'GROQ-A')).toContainText('Names right: 1 of 1'); await expect(answer(page, 'GROQ-A')).toContainText('Words nobody said: today');
  await page.getByLabel('What was really said').blur(); await expect.poll(() => page.evaluate(() => (globalThis as unknown as { rows: { truth: string }[] }).rows[0].truth)).toBe('Good work Mira is brave'); await page.getByLabel('What was really said').fill(''); await expect(answer(page, 'GROQ-A')).not.toContainText('%');
});
test('VL-B-10: without a net the phone engine runs, the cloud engine says so and sends nothing', async ({ page, context }) => {
  await open(page, { cloud: ['groq-a'] }); await pick(page, 'groq-a', 'talker'); await context.setOffline(true); await runAll(page).click(); await expect(answer(page, 'TALKER')).toContainText('Good walk'); await expect(answer(page, 'GROQ-A')).toContainText('No connection'); expect(await page.evaluate(() => (globalThis as unknown as { asked: unknown[] }).asked)).toEqual([]);
});
test('VL-B-11, B-12: downloads once with size and progress; while it listens not one request leaves', async ({ page }) => {
  let go = () => {}; const held = new Promise<void>(r => { go = r; }); const asked = await open(page, { files }, async r => { await held; await r.fulfill({ body: file, headers: { 'access-control-allow-origin': '*' } }); });
  await engine(page, 'Shruti').getByRole('button', { name: 'Download 1 MB' }).click(); await expect(engine(page, 'Shruti').getByRole('progressbar')).toBeVisible(); go(); await expect(engine(page, 'Shruti')).toContainText('Ready');
  const before = asked.length; await pick(page, 'shruti'); await runAll(page).click(); await expect(answer(page, 'Shruti')).toContainText('Good work'); expect(asked.slice(before)).toEqual([]); expect(asked.filter(u => u === MODEL)).toHaveLength(1);
  await expect(answer(page, 'Shruti')).toContainText('There was sound but no word from second 3 to 5'); await page.reload(); await expect(engine(page, 'Shruti')).toContainText('Ready');
});
test('VL-B-11: another file is refused and can be tried again', async ({ page }) => {
  await open(page, { files }, r => r.fulfill({ body: Buffer.alloc(file.length, 8), headers: { 'access-control-allow-origin': '*' } })); await engine(page, 'Shruti').getByRole('button', { name: 'Download 1 MB' }).click();
  await expect(engine(page, 'Shruti')).toContainText('The downloaded file is not the one we checked. It was not used.'); await expect(engine(page, 'Shruti')).toContainText('Needs download'); await expect(engine(page, 'Shruti').getByRole('button', { name: 'Download 1 MB' })).toBeEnabled();
});
test('VL-B-14: a double tap starts one run; Stop ends it', async ({ page }) => {
  await open(page, { cloud: ['slow'] }); await pick(page, 'slow'); await runAll(page).dblclick(); await expect(answer(page, 'SLOW')).toContainText('Listening'); expect(await page.evaluate(() => (globalThis as unknown as { asked: unknown[] }).asked.length)).toBe(1); await page.getByRole('button', { name: 'Stop all' }).click(); await expect(runAll(page)).toBeEnabled();
  await page.getByLabel('Engine for live words').selectOption({ label: 'TALKER' }); await page.getByRole('button', { name: 'Start talking' }).dblclick(); await expect(page.getByTestId('live-words')).toContainText('Good'); expect(await page.evaluate(() => (globalThis as unknown as { starts: number }).starts)).toBe(1);
});
test('VL-H-11: words of a service are text, never HTML; nothing recorded yet is said', async ({ page }) => {
  await open(page, { cloud: ['tags'] }); await pick(page, 'tags'); await runAll(page).click(); await expect(answer(page, 'TAGS')).toContainText('<img src=x onerror=alert(1)> Mira'); expect(await page.locator('main img').count()).toBe(0);
});
const seen = <T>(p: Page, what: string) => p.evaluate(w => (globalThis as unknown as Record<string, unknown>)[w], what) as Promise<T>;
type Row = { id: string; engine: string; live: boolean; recording: string; truth: string | null; corrected: string | null };
const talk = async (p: Page, name = 'TALKER') => { await p.getByLabel('Engine for live words').selectOption({ label: name }); await p.getByRole('button', { name: 'Start talking' }).click(); await expect(p.getByTestId('live-words')).toContainText('Good work'); };
for (const [name, header, ways] of [['every way is refused', NOWHERE, 0], ['the same engine gets out under the header of the page, so the test can see it', HEADER, 1]] as const) test(`VL-B-12: the engine tries to send from the worker: ${name}`, async ({ page }) => {
  const asked = await open(page, { files }, undefined, header); await engine(page, 'Shruti').getByRole('button', { name: 'Download 1 MB' }).click(); await expect(engine(page, 'Shruti')).toContainText('Ready'); await pick(page, 'shruti'); await runAll(page).click(); await expect(answer(page, 'Shruti')).toContainText('Good work'); expect((await answer(page, 'Shruti').textContent())!.includes('LEAKED')).toBe(ways > 0); expect(asked.some(u => u.includes('leak'))).toBe(ways > 0);
});
test('VL-B-02, I-04: words that may still change look different, not by colour alone, and the page says so', async ({ page }) => {
  await open(page); await talk(page); const open_ = page.getByTestId('live-words').locator('.unsettled'); await expect(open_).toHaveCount(1); const look = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.unsettled')!); return [s.textDecorationLine, s.textDecorationStyle]; }); expect(look).toEqual(['underline', 'dotted']); await expect(page.getByText('Words with dots under them may still change.')).toBeVisible(); await page.getByRole('button', { name: 'Stop', exact: true }).click();
});
test('a talk is recorded once by the lab; its words are kept as live and as final', async ({ page }) => {
  await open(page); await talk(page); await page.getByRole('button', { name: 'Stop', exact: true }).click(); await expect(page.getByRole('region', { name: 'Final' })).toBeVisible(); expect(await seen(page, 'opened')).toEqual([null]); expect(await seen(page, 'shut')).toBe(1);
  expect((await seen<Row[]>(page, 'rows')).map(r => [r.engine, r.live, r.recording])).toEqual([['talker', true, 'r0'], ['talker', false, 'r0']]);
});
test('the second listener: chosen here, hears the same recording, never the same engine twice', async ({ page }) => {
  await open(page, { cloud: ['groq-a'] }); await page.getByLabel('Engine for live words').selectOption({ label: 'TALKER' }); const second = page.getByLabel('Second listener'); await expect(second.locator('option')).toHaveText(['None', 'GROQ-A']); await second.selectOption({ label: 'GROQ-A' }); expect(await seen(page, 'chosen')).toMatchObject({ second: 'groq-a' });
  await talk(page); await page.getByRole('button', { name: 'Stop', exact: true }).click(); await expect(answer(page, 'GROQ-A')).toContainText('Good work Mira was brave today'); await expect(answer(page, 'TALKER')).toContainText('Good walk'); await expect(runAll(page)).toBeEnabled();
  expect((await seen<Row[]>(page, 'rows')).map(r => `${r.engine} ${r.live}`).sort()).toEqual(['groq-a false', 'talker false', 'talker true']);
  await pick(page, 'groq-a', 'talker'); await runAll(page).click(); await expect(runAll(page)).toBeEnabled(); expect(await seen(page, 'asked')).toHaveLength(2);
});
test('the browser’s own service: said before the start; nothing recorded, nothing kept; leaving gives the microphone back', async ({ page }) => {
  await open(page); await page.getByLabel('Engine for live words').selectOption({ label: 'PHONE-SERVICE' }); await expect(page.getByText('This service uses the microphone itself. Nothing is recorded, so there is no final transcript, Review or Run all.')).toBeVisible(); await talk(page, 'PHONE-SERVICE'); await page.getByRole('button', { name: 'Stop', exact: true }).click(); await expect(page.getByTestId('live-words')).toHaveText('Good work');
  await expect(page.getByRole('button', { name: 'Start talking' })).toBeEnabled(); expect(await seen(page, 'opened')).toEqual([]); expect(await seen(page, 'rows')).toEqual([]); await expect(page.getByRole('region', { name: 'Final' })).toHaveCount(0);
  await talk(page, 'PHONE-SERVICE'); await page.evaluate(() => document.querySelector('main')!.dispatchEvent(new Event('leave'))); await expect.poll(() => seen(page, 'givenBack')).toBe(1); await expect(page.getByRole('button', { name: 'Start talking' })).toBeEnabled();
});
test('a talk that ends by itself is finished and kept, and the reason is said', async ({ page }) => {
  for (const [why, text] of [['taken', 'A call or another app took the microphone.'], ['full-length', 'Three minutes are the most.'], ['left', '']]) { await open(page); await talk(page); await page.evaluate(w => (globalThis as unknown as { end(w: string): void }).end(w), why); await expect(page.getByRole('region', { name: 'Final' })).toBeVisible(); if (text) await expect(page.getByText(text)).toBeVisible(); expect((await seen<Row[]>(page, 'rows')).map(r => r.live)).toEqual([true, false]); await page.goto('about:blank'); await page.context().unrouteAll(); }
});
test('no microphone: said, the engine is let go, a new start is possible', async ({ page }) => {
  await open(page, { noMicrophone: true }); await page.getByLabel('Engine for live words').selectOption({ label: 'TALKER' }); await page.getByRole('button', { name: 'Start talking' }).click(); await expect(page.getByText('The microphone is not allowed.')).toBeVisible(); expect(await seen(page, 'givenBack')).toBe(1); expect(await seen(page, 'rows')).toEqual([]); await expect(page.getByRole('button', { name: 'Start talking' })).toBeEnabled();
});
test('Use this one: the transcript for the other tabs; a sign says which it is', async ({ page }) => {
  await open(page, { cloud: ['groq-a', 'full'] }); await pick(page, 'groq-a', 'full', 'talker'); await runAll(page).click(); await expect(runAll(page)).toBeEnabled(); await expect(answer(page, 'FULL').getByRole('button')).toHaveCount(0); await answer(page, 'GROQ-A').getByRole('button', { name: 'Use this one' }).click();
  await expect(answer(page, 'GROQ-A').getByRole('button', { name: '✓ In use' })).toBeVisible(); await expect(answer(page, 'TALKER').getByRole('button', { name: 'Use this one' })).toBeVisible(); const row = (await seen<Row[]>(page, 'rows')).find(r => r.engine === 'groq-a')!; expect(await seen(page, 'used')).toEqual([{ transcript: row.id }]); expect(await seen(page, 'chosen')).toMatchObject({ transcriber: 'groq-a' });
});
test('another recording is taken into use by choosing it', async ({ page }) => { await open(page, { recordings: 2 }); await page.getByLabel('Recording', { exact: true }).selectOption('r1'); expect(await seen(page, 'used')).toEqual([{ recording: 'r1' }]); await expect(page.getByLabel('Recording', { exact: true })).toHaveValue('r1'); });
test('typing what was said does not take away corrections made in Review meanwhile', async ({ page }) => {
  await open(page, { cloud: ['groq-a'] }); await pick(page, 'groq-a'); await runAll(page).click(); await expect(runAll(page)).toBeEnabled(); await page.evaluate(() => { const g = globalThis as unknown as { rows: { corrected: string | null }[] }; g.rows[0] = { ...g.rows[0], corrected: 'Mine' }; });
  await page.getByLabel('What was really said').fill('Good work'); await page.getByLabel('What was really said').blur(); await expect.poll(async () => (await seen<Row[]>(page, 'rows'))[0]).toMatchObject({ truth: 'Good work', corrected: 'Mine' });
});
test('says what was measured, with and without names, in noise, and what was not measured', async ({ page }) => {
  await open(page); for (const t of ['English 30 of 174 words wrong, 20 of 174 with 30 names typed in my inputs', 'Hindi 4 of 80 and both mixed 32 of 88, with names or without', 'With noise: English 19 of 92 and Hindi 14 of 72, without names; both mixed 30 of 51', 'English names are often wrong', 'words nobody said', 'These figures were counted before the counting was repaired, so they may change.', 'Real voices, a phone and a gym: not measured yet']) await expect(engine(page, 'Shruti')).toContainText(t);
});
const room = (page: Page, full = false) => page.evaluate(f => { (globalThis as unknown as { full: boolean }).full = f; }, full), again = (page: Page) => page.getByRole('button', { name: 'Save again' }), unsaved = (page: Page) => page.getByText(/Not saved on this phone yet/);
test('the phone is full: every transcript waits for Save again and none can be used before', async ({ page }) => {
  await open(page, { cloud: ['groq-a'], full: true }); await pick(page, 'groq-a', 'talker'); await runAll(page).click(); await expect(runAll(page)).toBeEnabled(); await expect(unsaved(page)).toContainText('2 transcripts'); await expect(unsaved(page)).toContainText('Delete old recordings'); await expect(answer(page, 'GROQ-A')).toContainText('Good work Mira was brave today');
  await expect(page.getByRole('button', { name: 'Use this one' })).toHaveCount(0); await page.getByLabel('What was really said').fill('Good work'); await page.getByLabel('What was really said').blur(); await again(page).click(); await expect(unsaved(page)).toBeVisible(); expect(await seen(page, 'rows')).toEqual([]);
  await room(page); await again(page).click(); await expect(unsaved(page)).toBeHidden(); await expect(runAll(page)).toBeFocused(); const rows = await seen<(Row & { truth: string })[]>(page, 'rows'); expect(rows.map(r => `${r.engine} ${r.truth}`).sort()).toEqual(['groq-a Good work', 'talker Good work']); await expect(page.getByRole('button', { name: 'Use this one' })).toHaveCount(1);
});
test('the phone is full: live words are saved again too, also after another recording was chosen', async ({ page }) => {
  await open(page, { recordings: 2, full: true }); await talk(page); await page.getByRole('button', { name: 'Stop', exact: true }).click(); await expect(page.getByRole('region', { name: 'Final' })).toBeVisible(); await expect(unsaved(page)).toContainText('2 transcripts'); await page.getByLabel('Recording', { exact: true }).selectOption('r1'); await room(page); await again(page).click();
  await expect(unsaved(page)).toBeHidden(); expect((await seen<Row[]>(page, 'rows')).map(r => `${r.live} ${r.recording}`).sort()).toEqual(['false r0', 'true r0']);
});
test('the phone is full when I type what was said: Save again adds only that, and brings no deleted transcript back', async ({ page }) => {
  await open(page, { cloud: ['groq-a', 'groq-b'] }); await pick(page, 'groq-a', 'groq-b'); await runAll(page).click(); await expect(runAll(page)).toBeEnabled(); await room(page, true); await page.getByLabel('What was really said').fill('Good work'); await page.getByLabel('What was really said').blur(); await expect(unsaved(page)).toContainText('2 transcripts');
  await page.evaluate(() => { const g = globalThis as unknown as { full: boolean; rows: { engine: string; corrected: string | null }[] }; g.full = false; g.rows = g.rows.filter(r => r.engine === 'groq-a').map(r => ({ ...r, corrected: 'Mine' })); }); await again(page).click(); await expect(unsaved(page)).toBeHidden(); const rows = await seen<Row[]>(page, 'rows'); expect(rows).toHaveLength(1); expect(rows[0]).toMatchObject({ engine: 'groq-a', truth: 'Good work', corrected: 'Mine' });
});
test('no recording yet: says what to do first; nothing can be started', async ({ page }) => { await open(page, { recordings: 0 }); await expect(page.getByText('No recording yet.')).toBeVisible(); await expect(runAll(page)).toBeDisabled(); });
test('fits a small phone, every control has a name', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); await open(page, { cloud: ['groq-a', 'full'] }); await pick(page, 'groq-a', 'full'); await runAll(page).click(); await expect(answer(page, 'GROQ-A')).toContainText('Good'); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  for (const c of await page.locator('button, select, textarea, input').all()) if (await c.isVisible()) expect(await c.evaluate(e => ((e as HTMLInputElement).labels?.length ?? 0) > 0 || !!e.getAttribute('aria-label') || !!e.textContent?.trim())).toBe(true);
});

const HINDI = 'IndicConformer Hindi', hindi = async (page: Page, kind = 7, given?: Buffer, header?: string) => { const { model, indic } = hindiFiles(kind), asked = await open(page, { files, indic, cloud: ['groq-a'] }, r => r.fulfill({ body: r.request().url() === MODEL ? file : given ?? model, headers: { 'access-control-allow-origin': '*' } }), header); return { asked, card: engine(page, HINDI), get: () => engine(page, HINDI).getByRole('button', { name: 'Download 1 MB' }).click() }; };
test('VL-B-01, B-11, B-12: the Hindi engine says what it needs, comes only after a tap, hears, and sends nothing', async ({ page }) => {
  const { asked, card, get } = await hindi(page); for (const t of ['Needs download', 'Hindi only', 'English words in Hindi letters', 'about 900 MB of memory', 'older phones', 'Sound stays on this phone', 'Licence: MIT', 'Words come after Stop']) await expect(card).toContainText(t); expect(asked.filter(u => /hindi\.onnx|\/onnx\//.test(u))).toEqual([]);
  await get(); await expect(card).toContainText('Ready'); const before = asked.length; await pick(page, 'indic-hindi'); await runAll(page).click(); await expect(answer(page, HINDI)).toContainText('मीरा'); await expect(runAll(page)).toBeEnabled(); await expect(answer(page, HINDI)).not.toContainText('LEAKED');
  expect(asked.filter(u => u.endsWith('hindi.onnx'))).toHaveLength(1); expect(asked.slice(before).filter(u => !/\/voice\/(worker|onnx\/ort\.wasm\.bundle\.min)\.js$/.test(u))).toEqual([]); await expect(page.getByLabel('Engine for live words').locator('option', { hasText: HINDI })).toHaveCount(0);
  await expect.poll(() => page.workers().length).toBeLessThanOrEqual(2); const again = asked.length; await page.reload(); await expect(card).toContainText('Ready'); expect(asked.slice(again).filter(u => /hindi\.onnx|\.wasm$/.test(u))).toEqual([]);
});
test('VL-B-12: the Hindi engine gets out under the header of the page, so the test can see it', async ({ page }) => { const { asked, card, get } = await hindi(page, 7, undefined, HEADER); await get(); await expect(card).toContainText('Ready'); await pick(page, 'indic-hindi'); await runAll(page).click(); await expect(answer(page, HINDI)).toContainText('LEAKED'); expect(asked.some(u => u.includes('leak'))).toBe(true); });
test('VL-B-11: another file for the Hindi engine is refused in plain words', async ({ page }) => { const { card, get } = await hindi(page, 7, Buffer.alloc(300_000, 6)); await get(); await expect(card).toContainText('The downloaded file is not the one we checked. It was not used.'); await expect(card).toContainText('Needs download'); });
test('VL-B-06: too little memory for the Hindi engine is said where I tapped, and stays said', async ({ page }) => {
  const { card, get } = await hindi(page, 9); await get(); await expect(card).toContainText('Not on this phone'); await expect(card).toContainText('too little free memory'); await expect(card).toContainText('Your recording is safe'); await expect(page.getByRole('heading', { name: HINDI })).toBeFocused();
});
test('VL-B-06: the worker of the Hindi engine dies in the middle: its column says why, the others finish, the recording is there', async ({ page }) => {
  // The moment of silence of the download goes well only for a good file, so the bad one is put on the device by hand.
  const { model, indic } = hindiFiles(8), { card } = await hindi(page, 8); await page.evaluate(async ({ urls, bodies }) => { const c = await caches.open('voice-lab-models'); for (const [i, u] of urls.entries()) await c.put(u, new Response(Uint8Array.from(atob(bodies[i]), x => x.charCodeAt(0)))); }, { urls: indic.map(f => f.url), bodies: [model.toString('base64'), Buffer.from(SIGNS).toString('base64'), Buffer.from('y').toString('base64')] });
  await page.reload(); await expect(card).toContainText('Ready'); await pick(page, 'indic-hindi', 'groq-a', 'talker'); await runAll(page).click(); await expect(answer(page, HINDI)).toContainText('too little free memory'); await expect(answer(page, 'GROQ-A')).toContainText('Good work'); await expect(answer(page, 'TALKER')).toContainText('Good walk'); await expect(card).toContainText('Not on this phone'); await expect(page.getByLabel('Recording', { exact: true })).toHaveValue('r0'); await expect(runAll(page)).toBeEnabled();
});
test('the Hindi engine says what was measured and what was not', async ({ page }) => { const { card } = await hindi(page); for (const t of ['Hindi 5 of 80', 'With noise: Hindi 8 of 72', 'These figures were counted before the counting was repaired, so they may change.', 'Real voices, a phone and a gym: not measured yet']) await expect(card).toContainText(t); });
/** The net is gone: nothing at all arrives any more, not the worker's program either. */
const cut = async (page: Page) => { await page.context().setOffline(true); await page.context().route('**/*', r => r.abort()); };
test('VL-B-10: engine downloaded, page opened, net gone, and only then the tab: it hears, again and again', async ({ page }) => {
  await open(page, { files }); await engine(page, 'Shruti').getByRole('button', { name: 'Download 1 MB' }).click(); await expect(engine(page, 'Shruti')).toContainText('Ready');
  const asked: string[] = []; page.on('request', r => asked.push(new URL(r.url()).pathname)); await page.goto('about:blank'); await page.goto(`${HOME}/admin/voice.html#${encodeURIComponent(JSON.stringify({ files, later: true }))}`); await expect.poll(() => asked).toContain('/admin/voice/needle/needle.js'); await page.waitForLoadState('networkidle'); await cut(page);
  await page.getByRole('button', { name: 'Open the tab' }).click(); await expect(engine(page, 'Shruti')).toContainText('Ready'); await pick(page, 'shruti'); for (let i = 0; i < 2; i++) { await runAll(page).click(); await expect(answer(page, 'Shruti')).toContainText('Good work'); await expect(runAll(page)).toBeEnabled(); }
});
test('VL-B-10: the Hindi engine without a net: one run hears, then the page says that its program is missing, not the memory; with the net back it is ready by itself', async ({ page }) => {
  const { model, indic } = hindiFiles(), hindi = engine(page, 'IndicConformer Hindi'); await open(page, { indic }, r => r.fulfill({ body: model, headers: { 'access-control-allow-origin': '*' } })); await hindi.getByRole('button', { name: /^Download \d/ }).click(); await expect(hindi).toContainText('Ready');
  await pick(page, 'indic-hindi'); await expect(runAll(page)).toBeEnabled(); await page.waitForLoadState('networkidle'); const gone = (r: Route) => r.abort(); await page.context().route('**/*', gone); await page.context().setOffline(true);
  await runAll(page).click(); await expect(answer(page, 'IndicConformer Hindi')).toContainText('मीरा'); await expect(hindi).toContainText('it needs a connection for a moment'); await expect(hindi).not.toContainText('too little free memory'); await expect(page.getByRole('checkbox', { name: /IndicConformer/ })).toBeDisabled();
  await page.context().unroute('**/*', gone); await page.context().setOffline(false); await expect(hindi).toContainText('Ready');
});
