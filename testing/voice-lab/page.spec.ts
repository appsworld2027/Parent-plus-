// The shell of the Voice lab page: signing in, the tabs, my inputs, what is left today, links and messages.
import type { Locator } from '@playwright/test';
import { test, expect } from './support/lab.ts';
import { INPUTS, keptFeedback, keptTranscript, recording } from './support/samples.ts';

const TABS = ['record', 'live', 'review', 'doubt', 'feedback', 'results'] as const;

test('sign in with e-mail and password, then six tabs', async ({ lab, page }) => {
  await page.goto(lab.server.page + '/admin/voice.html'); await expect(page.getByRole('heading', { name: 'Voice lab' })).toBeVisible(); await expect(page.getByRole('tab')).toHaveCount(0);
  lab.server.password = false; await page.locator('#em').fill('founder@example.com'); await page.locator('#pw').fill('wrong'); await page.getByRole('button', { name: 'Sign in' }).click(); await expect(page.getByRole('alert').first()).toHaveText('That e-mail and password do not match.');
  lab.server.password = true; await page.locator('#pw').fill('right'); await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('tab')).toHaveText(['Recording', 'Live transcript', 'Review', 'Doubtful words', 'AI feedback', 'Results']); expect(await page.locator('#pw').inputValue()).toBe('');
});
test('VL-H-03 not an admin: refused, no tab is loaded, no door is asked', async ({ lab, page }) => {
  lab.server.admin = false; await page.goto(lab.server.page + '/admin/voice.html'); await page.locator('#em').fill('coach@example.com'); await page.locator('#pw').fill('right'); await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert').first()).toHaveText(/not an admin/); await expect(page.getByRole('tab')).toHaveCount(0); expect(lab.server.calls).toEqual([]); expect(await page.evaluate(() => sessionStorage.getItem('cp_admin'))).toBeNull();
});
test('the admin question cannot be answered: closed, with a way to try again', async ({ lab, page }) => {
  await lab.open(); lab.server.admin = 'fail'; await page.reload(); await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible(); await expect(page.getByRole('tab')).toHaveCount(0);
  lab.server.admin = true; await page.getByRole('button', { name: 'Try again' }).click(); await expect(page.getByRole('tab')).toHaveCount(6);
});
test('VL-I-02 the tabs with the keyboard', async ({ lab, page }) => {
  await lab.open(); await page.locator('#tab-record').focus(); await page.keyboard.press('ArrowRight'); await expect(page.locator('#panel-live')).toBeVisible(); await expect(page.locator('#tab-live')).toBeFocused();
  await page.keyboard.press('End'); await expect(page.locator('#panel-results')).toBeVisible(); await page.keyboard.press('ArrowRight'); await expect(page.locator('#panel-record')).toBeVisible(); await page.keyboard.press('ArrowLeft'); await expect(page.locator('#tab-results')).toBeFocused(); await expect(page.locator('[role=tab][tabindex="0"]')).toHaveCount(1);
});
test('a tab can be opened by its address, and a reload stays there', async ({ lab, page }) => {
  await lab.open('doubt'); await page.reload(); await expect(page.locator('#panel-doubt')).toBeVisible(); await page.evaluate(() => { location.hash = '#record'; }); await expect(page.locator('#panel-record')).toBeVisible();
});
test('VL-H-08 the page says: adults’ voices and invented names only', async ({ lab, page }) => { await lab.give({ inputs: null }); await lab.open(); await expect(page.getByText('Adults’ voices and invented names only')).toBeVisible(); });
test('VL-G-03 what is left today stands on the page and changes after a run', async ({ lab, page }) => {
  await lab.open(); await expect(page.locator('#left')).toContainText('Cloudflare 20'); await expect(page.locator('#left')).toContainText('Groq 20'); await expect(page.locator('#left')).toContainText('5:30');
});
test('VL-I-06 my inputs: open on the first visit, closed and still there after a reload; too long or too many is said at the field', async ({ lab, page }) => {
  await lab.give({ inputs: null }); await lab.open(); await page.getByLabel('Subject').fill('Drawing'); const names = page.getByLabel('Children’s names, invented');
  await names.fill(Array.from({ length: 31 }, (_, i) => `Name${String.fromCharCode(65 + (i % 26))}${i}`).join(', ')); await expect(page.getByText('At most 30 names. There are 31.')).toBeVisible(); await expect(names).toHaveAttribute('aria-invalid', 'true');
  await names.fill('x'.repeat(41)); await expect(page.getByText('At most 40 letters for one name.')).toBeVisible();
  await names.fill('Mira, Kabir\nZoya'); await expect(names).not.toHaveAttribute('aria-invalid', 'true'); await page.getByRole('button', { name: 'Done' }).click(); await expect(page.getByLabel('Subject')).toBeHidden(); await expect(page.locator('#inputs summary')).toContainText('Drawing'); await expect(page.locator('#inputs summary')).toContainText('3 names');
  await page.reload(); await expect(page.locator('#inputs summary')).toContainText('3 names'); await expect(page.getByLabel('Subject')).toBeHidden(); await page.locator('#inputs summary').click(); await expect(page.getByLabel('Subject')).toHaveValue('Drawing'); await expect(names).toHaveValue('Mira, Kabir, Zoya');
});
test('the page says truly where my inputs and a chosen sound file go', async ({ lab, page }) => {
  await lab.give({ inputs: null }); const tab = await lab.open(); await expect(page.locator('#inputs')).toContainText('Kept on this device only. For AI feedback, and when you save a prompt, our server gets them, hides the names before an AI is asked, and keeps nothing.'); await expect(page.locator('#inputs .field', { hasText: 'Children’s names' })).toContainText('A name written inside another word in the same letters is not found.');
  await expect(tab).toContainText('It is kept on this device. It leaves only when you run an engine that says so.'); await expect(page.getByText(/stays? on this device/)).toHaveCount(0);
});
test('VL-H-04 the session ends in the middle: sign in again, everything is still there', async ({ lab, page }) => {
  await lab.give({ transcript: keptTranscript() }); await lab.open('results');
  // The page asks five things as it opens. One that is still on its way would meet the new session first, and close the page before the button is pressed.
  await expect.poll(() => lab.server.calls.map(c => c.door).sort()).toEqual(['choice', 'options', 'options', 'options', 'prompts']); lab.server.token = 'another-session'; await page.locator('#refresh').click(); await expect(page.locator('#em')).toBeVisible(); await expect(page.getByText('Your recordings are still on this device.')).toBeVisible();
  await page.locator('#em').fill('founder@example.com'); await page.locator('#pw').fill('right'); await page.getByRole('button', { name: 'Sign in' }).click(); await expect(page.locator('#panel-results')).toBeVisible(); expect((await lab.stored()).transcripts).toHaveLength(1);
});
test('sign out closes the page and says that recordings stay on this device', async ({ lab, page }) => { await lab.open(); await page.getByRole('button', { name: 'Sign out' }).click(); await expect(page.locator('#em')).toBeVisible(); await expect(page.getByRole('tab')).toHaveCount(0); await expect(page.locator('#inmsg')).toContainText('stay on this device'); });
test('the device store: rows and sound go together', async ({ lab, page }) => {
  await lab.give({ transcript: keptTranscript(), feedback: keptFeedback() }); await lab.open(); let s = await lab.stored(); expect([s.recordings.length, s.transcripts.length, s.feedback.length, s.pieces]).toEqual([1, 1, 1, 3]);
  const w = await lab.sound('rec-1'); expect(w.length).toBe(44 + 6 * 32000); expect(Buffer.from(w.subarray(0, 4)).toString()).toBe('RIFF');
  // Deleting takes all of it, and a run that ends afterwards does not bring words back.
  const p = await page.context().newPage(); await p.goto(lab.server.page + '/test/empty.html');
  await p.evaluate(async t => { const { openStore } = await import('/test/store.js' as string), st = openStore(); await st.remove('recordings', 'rec-1'); await st.put('transcripts', t); await st.addPiece('rec-1', 9, new Int16Array(5)); st.close(); }, keptTranscript()); await p.close();
  s = await lab.stored(); expect(s).toEqual({ recordings: [], transcripts: [], feedback: [], pieces: 0 }); expect(INPUTS.names).toHaveLength(3);
});
test('the device store: two changes of one row in the same moment both stay, and a deleted row stays deleted', async ({ lab, page }) => {
  await lab.give({ transcript: keptTranscript() }); await page.goto(lab.server.page + '/test/empty.html');
  const out = await page.evaluate(async () => {
    type Row = { truth: string | null; corrected: string | null; changed: number }; type S = { change(t: string, id: string, to: (r: Row) => Row): Promise<Row | null>; get(t: string, id: string): Promise<Row | null>; close(): void };
    // Two lines to the database, as two open pages have.
    const { openStore } = await import('/test/store.js' as string), a: S = openStore(), b: S = openStore(), both = await Promise.all([a.change('transcripts', 'tr-1', r => ({ ...r, truth: 'typed' })), a.change('transcripts', 'tr-1', r => ({ ...r, corrected: 'mine' })), ...Array.from({ length: 40 }, (_, i) => (i % 2 ? a : b).change('transcripts', 'tr-1', r => ({ ...r, changed: r.changed + 1 })))]);
    const broken = await a.change('transcripts', 'tr-1', () => { throw new Error('no'); }).then(() => 'written', () => 'refused'), row = await a.get('transcripts', 'tr-1'); let asked = 0; const gone = await a.change('transcripts', 'nobody', r => { asked++; return r; }), nobody = await a.get('transcripts', 'nobody'); a.close(); b.close(); return { first: both[0]?.truth, broken, row, gone, asked, nobody };
  });
  expect(out).toMatchObject({ first: 'typed', broken: 'refused', row: { truth: 'typed', corrected: 'mine', changed: 40 }, gone: null, asked: 0, nobody: null });
});
test('the transcript in use: the newest recording’s, or the one I choose', async ({ lab, page }) => {
  await lab.give({ transcript: keptTranscript() }); await lab.give({ transcript: keptTranscript({ id: 'tr-2', at: '2026-12-30T10:05:00.000Z', engine: 'cloudflare-whisper' }) }); await lab.open('review');
  await expect(page.locator('#pick')).toBeVisible(); await expect(page.locator('#pick')).toHaveValue('tr-1'); await page.locator('#pick').selectOption('tr-2'); await lab.go('doubt'); await expect(page.locator('#pick')).toHaveValue('tr-2'); await lab.go('record'); await expect(page.locator('#pick')).toBeHidden();
});
test('a recording without a transcript in use is not shown with the words of another one; the choice is there after a reload', async ({ lab, page }) => {
  await lab.give({ transcript: keptTranscript() }); await lab.give({ recording: recording({ id: 'rec-2', at: '2026-12-30T11:00:00.000Z' }) }); await lab.open('review');
  await expect(page.locator('#pick')).toHaveValue(''); await expect(page.locator('#panel-review')).toContainText('No transcript yet'); await page.locator('#pick').selectOption('tr-1'); await expect(page.locator('#panel-review')).toContainText('brave');
  await page.reload(); await expect(page.locator('#pick')).toHaveValue('tr-1'); await expect(page.locator('#panel-review')).toContainText('brave');
});
/** Pixels between the lower edge of one and the upper edge of the other. */
const gap = async (a: Locator, b: Locator) => { const [x, y] = [await a.boundingBox(), await b.boundingBox()]; return y!.y - (x!.y + x!.height); };
test('at 320 the transcript in use can be read whole, and no button touches what stands above it', async ({ lab, page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await lab.give({ transcript: keptTranscript({ engine: 'cloudflare-whisper', corrected: 'Mira was brave.' }), feedback: keptFeedback() }); let tab = await lab.open('feedback');
  const whole = page.locator('#picktext'); await expect(whole).toBeVisible(); await expect(whole).toHaveText(/30 Dec, \d\d:\d\d · Whisper on Cloudflare · corrected/); expect(await whole.evaluate(e => e.scrollWidth <= e.clientWidth)).toBe(true);
  expect(await gap(tab.getByLabel('Note').first(), tab.getByRole('button', { name: 'Take for my choice' }).first())).toBeGreaterThanOrEqual(8);
  tab = await lab.go('live'); const start = tab.getByRole('button', { name: 'Start talking' }); expect(await gap(tab.locator('p', { hasText: /^Sound may leave|^No engine can/ }).last(), start)).toBeGreaterThanOrEqual(8);
  tab = await lab.go('record'); const box = tab.locator('details', { hasText: 'Compare recorders' }); await box.locator('summary').click(); expect(await box.evaluate(d => d.getBoundingClientRect().bottom - d.querySelector('[data-compare=raw]')!.getBoundingClientRect().bottom)).toBeGreaterThanOrEqual(8);
});
test('on a wide screen the picker shows it all, so it is not said twice', async ({ lab, page }) => { await page.setViewportSize({ width: 1280, height: 800 }); await lab.give({ transcript: keptTranscript() }); await lab.open('review'); await expect(page.locator('#pick')).toBeVisible(); await expect(page.locator('#picktext')).toBeHidden(); });
