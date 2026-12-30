// The Results tab on the joined page: all runs, the file, my choice, Delete one and Delete all (ACCEPTANCE.md VL-F), its widths and keyboard (VL-I).
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { test, expect, type LabTest } from './support/lab.ts';
import { keptFeedback, keptTranscript, recording, SPOKEN, transcript } from './support/samples.ts';
import { misfits } from './support/words.ts';

const button = (at: Locator, name: string | RegExp) => at.getByRole('button', { name }), runs = (tab: Locator) => tab.locator('[data-run]');
/** Two recordings, five runs: one failed, one live, one with what was really said, one feedback with a rating. */
async function five(lab: LabTest) {
  await lab.give({ recording: recording({ id: 'r1' }), transcript: keptTranscript({ id: 't1', recording: 'r1', truth: SPOKEN.replace('brave', 'late') }), feedback: keptFeedback({ id: 'f1', transcript: 't1', is: 'good', note: 'Clear and short' }) });
  await lab.give({ transcript: keptTranscript({ id: 't2', recording: 'r1', at: '2026-12-30T10:01:30.000Z', engine: 'cloudflare-whisper', result: { ok: false, code: 'FULL' } }) });
  await lab.give({ recording: recording({ id: 'r2', recorder: 'focus', at: '2026-12-30T11:00:00.000Z' }), transcript: keptTranscript({ id: 't3', recording: 'r2', at: '2026-12-30T11:01:00.000Z', live: true, engine: 'shruti', result: { ok: true, ...transcript('Zoya ran.', { engine: 'shruti', firstMs: 700 }) } }) });
  await lab.give({ transcript: keptTranscript({ id: 't4', recording: 'r2', at: '2026-12-30T11:02:00.000Z' }) });
}
const choose = async (tab: Locator, over: Record<string, string> = {}) => { for (const [label, value] of Object.entries({ Recorder: 'standard', Transcript: 'groq-whisper', 'Second listener': 'cloudflare-whisper', 'AI feedback': 'groq-feedback', ...over })) await tab.getByLabel(label, { exact: true }).selectOption(value); };
const saves = (lab: LabTest) => lab.server.calls.filter(c => c.door === 'choice-save').map(c => c.json);

/** Upper edges of a run's first two cells, in one step: the list is drawn anew when the engines answer. */
const tops = (page: Page, run: string) => page.evaluate(id => { const [a, b] = [...document.querySelectorAll(`[data-run=${id}] [role=cell], [data-run=${id}] td`)].map(c => c.getBoundingClientRect()); if (!a?.height || !b?.height) throw new Error('two cells in sight expected'); return [a.y, b.y] as const; }, run);
test('VL-F-01 five runs at 320: cards with recorder, engine, time, wrong words and rating; no table heads in sight, yet a table for a screen reader', async ({ lab, page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await five(lab); const tab = await lab.open('results'); await expect(runs(tab)).toHaveCount(5);
  await expect(runs(tab).first()).toContainText('Whisper on Groq'); await expect(runs(tab).first()).toContainText('Voice focus'); await expect(runs(tab).first()).toContainText('0.9 s');
  const said = tab.locator('[data-run=t1]'); await expect(said).toContainText('9%'); await expect(tab.locator('[data-run=f1]')).toContainText('Good'); await expect(tab.locator('[data-run=f1]')).toContainText('Clear and short'); await expect(tab.locator('[data-run=f1]')).toContainText('Original'); await expect(tab.locator('[data-run=t2]')).toContainText('The service is full just now.'); await expect(tab.locator('[data-run=t4]')).toContainText('Not measured');
  await expect(tab.getByRole('table')).toBeVisible(); await expect(tab.getByRole('columnheader', { name: 'Wrong words' })).toHaveCount(1); expect(await tab.getByRole('row').count()).toBeGreaterThan(5);
  const [a, b] = await tops(page, 't1'); expect(b).toBeGreaterThan(a); expect(await misfits(page)).toEqual([]);
});
test('VL-F-01 on a computer it is a table: one line a run', async ({ lab, page }) => { await page.setViewportSize({ width: 1280, height: 900 }); await five(lab); const tab = await lab.open('results'); await expect(runs(tab)).toHaveCount(5); const [a, b] = await tops(page, 't4'); expect(Math.abs(a - b)).toBeLessThan(2); });
test('a run made in another tab stands here when I come back', async ({ lab }) => { const tab = await lab.open('results'); await expect(tab).toContainText('No run yet'); await lab.go('record'); await lab.give({ transcript: keptTranscript() }); await lab.go('results'); await expect(runs(tab)).toHaveCount(1); });
test('VL-F-02 the file: every run, my rating, harmless cells, no sound; nothing is asked of a server', async ({ lab, page }) => {
  await five(lab); await lab.give({ feedback: keptFeedback({ id: 'f1', transcript: 't1', is: 'bad', note: '=1+1' }) }); const tab = await lab.open('results'); await expect(runs(tab)).toHaveCount(5); await expect(tab.getByText('Whisper on Groq').first()).toBeVisible(); const before = lab.requests.length, wait = page.waitForEvent('download');
  await button(tab, 'Save as a file (CSV)').click(); const file = await wait; expect(file.suggestedFilename()).toMatch(/^voice-lab-\d{4}-\d\d-\d\d\.csv$/); const text = readFileSync((await file.path())!, 'utf8');
  expect(text.charCodeAt(0)).toBe(0xfeff); expect(text.trim().split('\r\n')).toHaveLength(6); expect(text).toContain('"\'=1+1"'); expect(text).toContain('"Bad"'); expect(text).not.toContain('RIFF'); expect(lab.requests.slice(before).filter(r => !r.includes('blob:'))).toEqual([]);
});
test('VL-F-03 save as my choice: said that nothing changes for coaches, saved, and there again after a new sign-in', async ({ lab, page }) => {
  lab.server.prompts = [{ id: '00000000-0000-4000-8000-000000000001', name: 'Short and warm', instruction: 'x', at: '2026-12-30T09:00:00.000Z' }]; const tab = await lab.open('results'); await expect(tab.getByText('Nothing changes for coaches')).toBeVisible();
  await choose(tab, { Prompt: '00000000-0000-4000-8000-000000000001' }); await button(tab, 'Save as my choice').click(); await expect(page.locator('#msgtext')).toHaveText('Saved as my choice. Nothing changes for coaches.');
  expect(saves(lab)).toEqual([{ recorder: 'standard', transcriber: 'groq-whisper', second: 'cloudflare-whisper', feedback: 'groq-feedback', prompt: '00000000-0000-4000-8000-000000000001' }]); await expect(button(tab, 'Save as my choice')).toBeFocused();
  await page.getByRole('button', { name: 'Sign out' }).click(); await page.evaluate(() => localStorage.removeItem('voice-lab-choice')); await page.locator('#em').fill('founder@example.com'); await page.locator('#pw').fill('right'); await page.getByRole('button', { name: 'Sign in' }).click();
  const again = page.locator('#panel-results'); await expect(again.locator('[data-saved]')).toContainText('Standard · Whisper on Groq, checked by Whisper on Cloudflare · Text model on Groq · Short and warm'); await expect(again.getByLabel('Prompt', { exact: true })).toHaveValue('00000000-0000-4000-8000-000000000001'); await expect(button(again, 'Save as my choice')).toBeEnabled();
});
test('VL-F-04 an option that is not ready: the button is off and the reason stands beside it', async ({ lab }) => {
  const tab = await lab.open('results'), save = button(tab, 'Save as my choice'); await expect(tab.getByText('Choose a recorder.')).toBeVisible(); await expect(save).toBeDisabled();
  await choose(tab); await expect(save).toBeEnabled(); await tab.getByLabel('Transcript', { exact: true }).selectOption('sarvam-saaras'); await expect(save).toBeDisabled(); await expect(tab.getByText('Saaras by Sarvam is not ready. There is no key for Sarvam on our server.')).toBeVisible();
  await tab.getByLabel('Transcript', { exact: true }).selectOption('cloudflare-whisper'); await expect(tab.getByText('The second listener must be another engine than the first.')).toBeVisible(); await expect(save).toBeDisabled(); expect(saves(lab)).toEqual([]);
});
test('VL-F-04 a run with an edited prompt without a name fills the choice, but cannot be saved until the prompt has a name', async ({ lab }) => {
  await lab.give({ recording: recording(), transcript: keptTranscript(), feedback: keptFeedback({ prompt: { id: null, name: 'Edited, not saved' }, input: { ...keptFeedback().input, instruction: 'Be brief.' } }) }); const tab = await lab.open('results'), save = button(tab, 'Save as my choice');
  await button(tab.locator('[data-run=fb-1]'), /^Into my choice/).click(); await expect(tab.getByRole('heading', { name: 'My choice' })).toBeFocused(); for (const [l, v] of [['Recorder', 'standard'], ['Transcript', 'groq-whisper'], ['AI feedback', 'groq-feedback']]) await expect(tab.getByLabel(l, { exact: true })).toHaveValue(v);
  await expect(tab.getByText('Save this prompt under a name first, in the tab AI feedback.')).toBeVisible(); await expect(save).toBeDisabled(); await tab.getByLabel('Prompt', { exact: true }).selectOption({ label: 'Original' }); await expect(save).toBeEnabled(); await save.click(); await expect.poll(() => saves(lab)).toEqual([{ recorder: 'standard', transcriber: 'groq-whisper', second: null, feedback: 'groq-feedback', prompt: null }]);
});
test('a failed run cannot be chosen; a good one can be opened in Review', async ({ lab, page }) => {
  await five(lab); const tab = await lab.open('results'); await expect(tab.locator('[data-run=t2]').getByRole('button')).toHaveCount(0); await button(tab.locator('[data-run=t1]'), /^Open in Review/).click(); await expect(page.locator('#panel-review')).toBeVisible(); await expect(page.locator('#pick')).toHaveValue('t1');
});
test('the server refuses or cannot be reached: said in words, my choice stays', async ({ lab, page }) => {
  lab.server.doors['choice-save'] = () => ({ ok: false, code: 'GONE' }); const tab = await lab.open('results'); await choose(tab); await button(tab, 'Save as my choice').click(); await expect(page.locator('#msgtext')).toHaveText('Not saved. This prompt version is no longer there.'); await expect(tab.getByLabel('Recorder', { exact: true })).toHaveValue('standard');
  lab.server.doors.options = () => ({ ok: false, code: 'PROVIDER' }); await button(tab, 'Look again').click(); await expect(tab.getByText('“groq-feedback” could not be checked. The service failed.')).toBeVisible(); await expect(button(tab, 'Save as my choice')).toBeDisabled();
});
test('VL-F-05 Delete one: asked once with what goes; its sound, transcripts and feedback are gone, the other stays, the focus is not lost', async ({ lab, page }) => {
  await five(lab); const tab = await lab.open('results'), one = tab.locator('[data-group=r1]').getByRole('button', { name: /^Delete/ }); let asked = ''; page.once('dialog', d => { asked = d.message(); void d.dismiss(); }); await one.click(); expect(asked).toBe('Delete this recording from this device, with its sound, 2 transcripts and 1 feedback?'); await expect(runs(tab)).toHaveCount(5);
  page.once('dialog', d => void d.accept()); await one.click(); await expect(runs(tab)).toHaveCount(2); await expect(tab.locator('[data-group=r2]').getByRole('button', { name: /^Delete/ })).toBeFocused(); const s = await lab.stored(); expect([s.recordings.map(r => r.id), s.transcripts.map(t => t.id).sort(), s.feedback, s.pieces]).toEqual([['r2'], ['t3', 't4'], [], 3]);
});
test('VL-F-05 Delete all: said before that the model goes too; asked once; the device is empty, also after a reload', async ({ lab, page }) => {
  await five(lab); const tab = await lab.open('results'); await expect(runs(tab)).toHaveCount(5); await page.evaluate(async () => { await (await caches.open('voice-lab-models')).put('https://x.example/m', new Response('model')); await caches.open('another-page'); localStorage.setItem('another-page', '1'); });
  await expect(tab.locator('[data-all]')).toContainText('downloaded models'); await expect(tab.locator('[data-all]')).toContainText('Your saved choice and your named prompts stay on our server.'); let asked = 0; page.on('dialog', d => { asked++; expect(d.message()).toContain('downloaded models'); void d.accept(); }); await button(tab, 'Delete all').click();
  await expect(page.locator('#msgtext')).toHaveText('Everything is deleted from this device.'); await expect(tab).toContainText('No run yet'); expect(asked).toBe(1); const s = await lab.stored(); expect(s).toEqual({ recordings: [], transcripts: [], feedback: [], pieces: 0 });
  const left = () => page.evaluate(async () => ({ files: (await Promise.all((await caches.keys()).map(async k => (await (await caches.open(k)).keys()).map(r => r.url)))).flat(), other: (await caches.keys()).includes('another-page'), local: Object.keys(localStorage).sort() })); expect(await left()).toEqual({ files: [], other: true, local: ['another-page'] }); /* an engine that looks for its model leaves an empty box */ const emptied = async () => { await expect(page.locator('#inputs summary')).toContainText('0 names · 0 skills'); await expect(page.locator('#inputs summary')).not.toContainText('Gymnastics'); /* the hint under the field names it too, so the fields themselves are asked */ expect(await page.locator('#inputs input, #inputs textarea').evaluateAll(all => all.map(e => (e as HTMLInputElement).value).join(''))).toBe(''); }; await emptied(); await page.reload(); await expect(tab).toContainText('No run yet'); await expect(page.locator('#msg')).toBeHidden(); await emptied();
});
test('VL-F-05 Delete all without a run takes a recording too; no is no', async ({ lab, page }) => { await lab.give({ recording: recording() }); const tab = await lab.open('results'); page.once('dialog', d => void d.dismiss()); await button(tab, 'Delete all').click(); expect((await lab.stored()).recordings).toHaveLength(1); page.once('dialog', d => void d.accept()); await button(tab, 'Delete all').click(); await expect(page.locator('#msgtext')).toHaveText('Everything is deleted from this device.'); expect((await lab.stored()).recordings).toHaveLength(0); });
test('VL-F-06 no run yet: said, and the file is off', async ({ lab }) => { const tab = await lab.open('results'); await expect(tab).toContainText('No run yet'); await expect(button(tab, 'Save as a file (CSV)')).toBeDisabled(); await expect(tab.getByRole('table')).toHaveCount(0); });
test('VL-H-11 notes, names and answers are text, never HTML', async ({ lab }) => {
  const evil = '<img src=x onerror=alert(1)>'; await lab.give({ recording: recording({ recorder: evil }), transcript: keptTranscript({ engine: evil }), feedback: keptFeedback({ note: evil, engine: evil, prompt: { id: null, name: evil } }) }); lab.server.prompts = [{ id: '00000000-0000-4000-8000-000000000001', name: evil, instruction: evil, at: '2026-12-30T09:00:00.000Z' }];
  const tab = await lab.open('results'); await expect(tab.locator('[data-run=fb-1]')).toContainText(evil); await expect(tab.locator('img')).toHaveCount(0);
});
test('VL-I-07 Wording, Courses and Voice lab lead to each other', async ({ lab, page }) => {
  await lab.open(); for (const [from, to] of [['Wording', 'index'], ['Voice lab', 'voice'], ['Courses', 'courses'], ['Voice lab', 'voice']]) { await page.getByRole('link', { name: from, exact: true }).click(); await expect(page).toHaveURL(new RegExp(`/admin/${to}\\.html`)); await expect(page.locator('.top')).toBeVisible(); }
  for (const at of ['index', 'courses']) { await page.setViewportSize({ width: 320, height: 700 }); await page.goto(`${lab.server.page}/admin/${at}.html`); await expect(page.locator('.top')).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth), at).toBeLessThanOrEqual(320); }
});
const quiet = async (page: Page) => { const a = await new AxeBuilder({ page }).include('#app').analyze(); expect(a.violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${v.id}: ${v.nodes[0].html}`)).toEqual([]); };
for (const width of [320, 360, 390, 430, 1280]) test(`VL-I-01 VL-I-03 VL-I-04 page and results at ${width}: nothing cut off, 44 pixels, no serious axe fault`, async ({ lab, page }) => {
  await page.setViewportSize({ width, height: 800 }); await five(lab); const tab = await lab.open('results'); await expect(runs(tab)).toHaveCount(5); await expect(tab.getByLabel('Recorder', { exact: true })).toBeVisible(); await expect(tab.locator('[data-run=t1]')).toContainText('Whisper on Groq');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/results-${width}.png`, fullPage: true }); expect(await misfits(page)).toEqual([]); await quiet(page);
  await page.locator('#inputs summary').click(); expect(await misfits(page)).toEqual([]); await quiet(page);
});
test('VL-I-02 one round with the keyboard: choose a run, save the choice, delete', async ({ lab, page }) => {
  await lab.give({ recording: recording(), transcript: keptTranscript(), feedback: keptFeedback() }); const tab = await lab.open('results'); await button(tab.locator('[data-run=fb-1]'), /^Into my choice/).focus(); await page.keyboard.press('Enter'); await expect(tab.getByRole('heading', { name: 'My choice' })).toBeFocused();
  for (const l of ['Recorder', 'Transcript', 'Second listener', 'AI feedback', 'Prompt']) { await page.keyboard.press('Tab'); await expect(tab.getByLabel(l, { exact: true })).toBeFocused(); } await page.keyboard.press('Tab'); await expect(button(tab, 'Save as my choice')).toBeFocused(); await page.keyboard.press('Enter'); await expect(page.locator('#msgtext')).toContainText('Saved'); await expect(button(tab, 'Save as my choice')).toBeFocused();
  page.once('dialog', d => void d.accept()); await tab.locator('[data-group]').getByRole('button', { name: /^Delete/ }).focus(); await page.keyboard.press('Enter'); await expect(tab).toContainText('No run yet'); await expect(tab.getByRole('heading', { name: 'All runs' })).toBeFocused();
});
test('every recorder has its name, in the list and in the file, also a sound file', async ({ lab, page }) => {
  const all = [['standard', 'Standard'], ['focus', 'Voice focus'], ['raw', 'Raw'], ['file', 'Sound file']] as const;
  for (const [i, [recorder]] of all.entries()) await lab.give({ recording: recording({ id: `n${i}`, recorder, at: `2026-12-30T1${i}:00:00.000Z` }), transcript: keptTranscript({ id: `x${i}`, recording: `n${i}`, at: `2026-12-30T1${i}:01:00.000Z` }) });
  const tab = await lab.open('results'); await expect(runs(tab)).toHaveCount(4); for (const [i, [, name]] of all.entries()) { await expect(tab.locator(`[data-run=x${i}]`).getByRole('cell').nth(1)).toContainText(name); }
  const wait = page.waitForEvent('download'); await tab.getByRole('button', { name: /file|CSV/i }).first().click(); const csv = readFileSync(await (await wait).path(), 'utf8'); for (const [, name] of all) expect(csv).toContain(`"${name}"`); expect(csv).not.toMatch(/"(standard|focus|raw|file)"/);
});
