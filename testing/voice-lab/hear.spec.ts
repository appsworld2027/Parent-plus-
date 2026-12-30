// The words tab in a real browser under the lab's own header: the real tab, worker and download; a stand-in for the maker's engine and model (CI never fetches the model).
import { createHash } from 'node:crypto';
import { expect, test, type Page, type Route } from '@playwright/test';
import { rolldown } from 'rolldown';

const HOME = 'https://lab.test', MODEL = 'https://huggingface.co/invented/model.cact', file = Buffer.alloc(300_000, 7), sha256 = createHash('sha256').update(file).digest('hex');
const HEADER = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src 'self'; media-src blob:; worker-src 'self'; connect-src 'self' https://zcgcnycnanqkbdlwojln.supabase.co https://huggingface.co https://*.hf.co; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const NEEDLE = `var createNeedle = async () => { let at = 16, out = ''; const m = new Uint8Array(1 << 24); return { HEAPU8: m, UTF8ToString: () => out, _malloc: n => { if (at + n > m.length) at = 16; const p = at; at += (n + 7) & ~7; return p; }, _free() {}, _needle_last_error: () => 0, _needle_load: () => 0, _needle_models: () => 2,
  _needle_transcribe: () => { out = JSON.stringify({ words: [{ word: 'Good', start: 0.5, end: 1, probability: 0.9 }, { word: 'work', start: 1, end: 2.5, probability: 0.8 }] }); return 1; } }; };`;
let built: Record<string, string>;
const bundle = async (input: string) => { const b = await rolldown({ input, platform: 'browser' }), { output } = await b.generate({ format: 'iife' }); await b.close(); return output[0].code; };
test.beforeAll(async () => { const [page, worker] = await Promise.all([bundle('testing/voice-lab/hear-page.ts'), bundle('admin/voice-lab/hear/worker.ts')]); built = { '/page.js': page, '/admin/voice/worker.js': worker, '/admin/voice/needle/needle.js': NEEDLE, '/admin/voice/needle/needle.wasm': 'x' }; });

/** Opens the page; gives every request that left it. */
async function open(page: Page, set: object = {}, maker?: (r: Route) => Promise<void> | void): Promise<string[]> {
  const asked: string[] = []; page.context().on('request', r => { asked.push(r.url()); });
  await page.context().route('**/*', r => {
    const u = new URL(r.request().url()); if (u.href === MODEL) return maker ? maker(r) : r.fulfill({ body: file, headers: { 'access-control-allow-origin': '*' } });
    const body = u.pathname === '/admin/voice.html' ? '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Words</title></head><body><main></main><script src="/page.js"></script></body></html>' : u.origin === HOME ? built[u.pathname] : undefined;
    return body === undefined ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ body, headers: { 'content-type': u.pathname.endsWith('.html') ? 'text/html' : u.pathname.endsWith('.wasm') ? 'application/wasm' : 'text/javascript', 'content-security-policy': HEADER } });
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
  let go = () => {}; const held = new Promise<void>(r => { go = r; }); const asked = await open(page, { model: { url: MODEL, bytes: file.length, sha256 } }, async r => { await held; await r.fulfill({ body: file, headers: { 'access-control-allow-origin': '*' } }); });
  await engine(page, 'Shruti').getByRole('button', { name: 'Download 1 MB' }).click(); await expect(engine(page, 'Shruti').getByRole('progressbar')).toBeVisible(); go(); await expect(engine(page, 'Shruti')).toContainText('Ready');
  const before = asked.length; await pick(page, 'shruti'); await runAll(page).click(); await expect(answer(page, 'Shruti')).toContainText('Good work'); expect(asked.slice(before)).toEqual([]); expect(asked.filter(u => u === MODEL)).toHaveLength(1);
  await expect(answer(page, 'Shruti')).toContainText('There was sound but no word from second 3 to 5'); await page.reload(); await expect(engine(page, 'Shruti')).toContainText('Ready');
});
test('VL-B-11: another file is refused and can be tried again', async ({ page }) => {
  await open(page, { model: { url: MODEL, bytes: file.length, sha256 } }, r => r.fulfill({ body: Buffer.alloc(file.length, 8), headers: { 'access-control-allow-origin': '*' } })); await engine(page, 'Shruti').getByRole('button', { name: 'Download 1 MB' }).click();
  await expect(engine(page, 'Shruti')).toContainText('The downloaded file is not the one we checked. It was not used.'); await expect(engine(page, 'Shruti')).toContainText('Needs download'); await expect(engine(page, 'Shruti').getByRole('button', { name: 'Download 1 MB' })).toBeEnabled();
});
test('VL-B-14: a double tap starts one run; Stop ends it', async ({ page }) => {
  await open(page, { cloud: ['slow'] }); await pick(page, 'slow'); await runAll(page).dblclick(); await expect(answer(page, 'SLOW')).toContainText('Listening'); expect(await page.evaluate(() => (globalThis as unknown as { asked: unknown[] }).asked.length)).toBe(1); await page.getByRole('button', { name: 'Stop all' }).click(); await expect(runAll(page)).toBeEnabled();
  await page.getByLabel('Engine for live words').selectOption({ label: 'TALKER' }); await page.getByRole('button', { name: 'Start talking' }).dblclick(); await expect(page.getByTestId('live-words')).toContainText('Good'); expect(await page.evaluate(() => (globalThis as unknown as { starts: number }).starts)).toBe(1);
});
test('VL-H-11: words of a service are text, never HTML; nothing recorded yet is said', async ({ page }) => {
  await open(page, { cloud: ['tags'] }); await pick(page, 'tags'); await runAll(page).click(); await expect(answer(page, 'TAGS')).toContainText('<img src=x onerror=alert(1)> Mira'); expect(await page.locator('main img').count()).toBe(0);
});
test('no recording yet: says what to do first; nothing can be started', async ({ page }) => { await open(page, { recordings: 0 }); await expect(page.getByText('No recording yet.')).toBeVisible(); await expect(runAll(page)).toBeDisabled(); });
test('fits a small phone, every control has a name', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); await open(page, { cloud: ['groq-a', 'full'] }); await pick(page, 'groq-a', 'full'); await runAll(page).click(); await expect(answer(page, 'GROQ-A')).toContainText('Good'); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  for (const c of await page.locator('button, select, textarea, input').all()) if (await c.isVisible()) expect(await c.evaluate(e => ((e as HTMLInputElement).labels?.length ?? 0) > 0 || !!e.getAttribute('aria-label') || !!e.textContent?.trim())).toBe(true);
});
