// The words tab on the joined page, under the headers of vercel.json, against the stand-in server. Live words with our own recorder: hear.spec.ts, until record/lab.ts stands in main.ts.
import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { test, expect, type LabTest } from './support/lab.ts';
import { recording, transcript } from './support/samples.ts';

const answer = (tab: Locator, name: string) => tab.getByRole('article', { name, exact: true });
const ready = async (tab: Locator) => { await expect(tab.getByRole('listitem', { name: 'Whisper on Groq' })).toContainText('Ready'); await expect(tab.getByLabel('Recording', { exact: true })).toHaveValue('rec-1'); return tab; };
const axe = async (page: Page) => (await new AxeBuilder({ page }).include('#panel-live').analyze()).violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' ')}`);

test('Run all with a second listener: the same bytes, one row each, one put into use', async ({ lab }) => {
  await lab.give({ recording: recording() }); /* Cloudflare answers last, so Groq is the one in use at first. */ lab.server.doors.transcribe = async c => c.form.engine === 'groq-whisper' ? { ok: true, ...transcript('<b>Mira</b> was brave'), engine: 'groq-whisper' } : (await new Promise(r => setTimeout(r, 400)), { ok: true, ...transcript(), engine: c.form.engine });
  const tab = await ready(await lab.open('live')); await tab.getByLabel('Second listener').selectOption({ label: 'Whisper on Cloudflare' }); await tab.getByRole('checkbox', { name: /Cloudflare/ }).uncheck(); await tab.getByRole('button', { name: 'Run all' }).click();
  await expect(answer(tab, 'Whisper on Groq')).toContainText('<b>Mira</b> was brave'); await expect(answer(tab, 'Whisper on Cloudflare')).toContainText('Kabir held his balance'); await expect(answer(tab, 'Whisper on Groq').getByRole('button')).toHaveText('✓ In use'); await answer(tab, 'Whisper on Cloudflare').getByRole('button', { name: 'Use this one' }).click(); await expect(answer(tab, 'Whisper on Cloudflare').getByRole('button')).toHaveText('✓ In use');
  const calls = lab.server.calls.filter(c => c.door === 'transcribe'), sound = Buffer.from(await lab.sound('rec-1')); expect(calls).toHaveLength(2); for (const c of calls) expect(Buffer.from(c.sound!).equals(sound)).toBe(true);
  const kept = (await lab.stored()).transcripts; expect(kept.map(t => `${t.engine} ${t.live}`).sort()).toEqual(['cloudflare-whisper false', 'groq-whisper false']); await lab.go('review'); await expect(tab.page().locator('#pick')).toHaveValue(kept.find(t => t.engine === 'cloudflare-whisper')!.id);
});
for (const width of [320, 360, 390, 430, 1280]) test(`VL-I-01, I-03 at ${width} wide: nothing cut off, 44 pixels, no serious fault`, async ({ lab, page }, info) => {
  await page.setViewportSize({ width, height: 800 }); await lab.give({ recording: recording() }); const tab = await ready(await lab.open('live')); await tab.getByRole('button', { name: 'Run all' }).click(); await tab.getByLabel('What was really said').fill('Mira was brave today'); await expect(answer(tab, 'Whisper on Groq')).toContainText('wrong words');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const bad = await tab.locator('button:visible, select:visible, textarea:visible, label.tick:visible').evaluateAll((all, w) => all.filter(e => { const r = e.getBoundingClientRect(); return r.height < 43.9 || r.left < 0 || r.right > w; }).map(e => e.outerHTML.slice(0, 120)), width); expect(bad).toEqual([]); expect(await axe(page)).toEqual([]);
  await page.screenshot({ path: info.outputPath('page.png'), fullPage: true, scale: 'css' });
});
test('VL-I-02 one round with the keyboard: the focus is seen and stays where it was', async ({ lab, page }) => {
  await lab.give({ recording: recording() }); const tab = await ready(await lab.open('live')), run = tab.getByRole('button', { name: 'Run all' }); await run.focus(); await page.keyboard.press('Enter'); await expect(answer(tab, 'Whisper on Groq')).toContainText('Mira'); await expect(run).toBeEnabled(); await expect(run).toBeFocused(); expect(await run.evaluate(b => getComputedStyle(b).outlineStyle)).toBe('solid');
  const tick = tab.getByRole('checkbox', { name: /Whisper on Groq/ }); await tick.focus(); await page.keyboard.press('Space'); await expect(tick).not.toBeChecked(); await page.locator('#refresh').evaluate(b => (b as HTMLElement).click()); await expect(tick).toBeFocused();
});
test('VL-B-10 the net is cut: the cloud says so and nothing is sent', async ({ lab, context }) => {
  await lab.give({ recording: recording() }); const tab = await ready(await lab.open('live')); await context.setOffline(true); await tab.getByRole('button', { name: 'Run all' }).click(); await expect(answer(tab, 'Whisper on Groq')).toContainText('No connection'); expect(lab.server.calls.filter(c => c.door === 'transcribe')).toEqual([]);
});
test('opened here first and then without a net: the microphone is ready all the same', async ({ lab, page, context }) => {
  await page.addInitScript(() => { const add = AudioWorklet.prototype.addModule; AudioWorklet.prototype.addModule = async function (this: AudioWorklet, ...a: [string]) { await add.apply(this, a); (window as any).tapIsHere = true; }; });
  await lab.open('live'); await expect.poll(() => page.evaluate(() => (window as any).tapIsHere ?? false)).toBe(true); await context.setOffline(true); const tab = await lab.go('record'); await tab.getByRole('button', { name: 'Record', exact: true }).click(); await expect(tab.getByTestId('clock')).toContainText('0:01 '); await tab.getByRole('button', { name: 'Stop', exact: true }).click(); await expect(tab.locator('[data-recording]')).toHaveCount(1);
});
test('VL-B-10 the page fetches the program of an engine whose model is here as it opens, before the tab is opened; without a model nothing is fetched', async ({ lab, page }) => {
  const { SHRUTI, NEEDLE } = await import('../../admin/voice-lab/hear/shruti.ts'), program = () => lab.requests.filter(r => r.endsWith('/admin/voice/needle/needle.js')).length; await lab.open('record'); await expect(page.locator('#left')).toContainText('Groq'); expect(program()).toBe(0);
  await page.evaluate(async urls => { const b = await caches.open('voice-lab-models'); for (const u of urls) await b.put(u, new Response('kept')); }, [SHRUTI.url, NEEDLE.url]); await page.reload(); await expect(page.locator('#panel-record')).toBeVisible(); await expect.poll(program).toBe(1); expect(lab.requests.filter(r => r.includes('huggingface'))).toEqual([]);
});
/** What I typed in tab b and a correction in tab c, in one moment: both presses in one step of the page. */
const both = (page: Page, first: 'typed' | 'corrected', again = false) => page.evaluate(([order, saveAgain]) => {
  const truth = document.querySelector<HTMLTextAreaElement>('#hear-truth')!, named = (panel: string, name: string) => [...document.querySelectorAll<HTMLButtonElement>(`${panel} button`)].find(b => b.textContent === name)!, save = named('#panel-review', 'Save'), more = named('#panel-live', 'Save again');
  const typed = () => { if (saveAgain) more.click(); else { truth.value = 'What I said'; truth.dispatchEvent(new Event('change')); } }, corrected = () => save.click(); if (order === 'typed') { typed(); corrected(); } else { corrected(); typed(); }
}, [first, again] as const);
const begun = async (lab: LabTest) => { await lab.give({ recording: recording() }); lab.server.doors.transcribe = async c => ({ ok: true, ...transcript('Mira was brave'), engine: c.form.engine }); const tab = await ready(await lab.open('live')); await tab.getByRole('checkbox', { name: /Cloudflare/ }).uncheck(); await tab.getByRole('button', { name: 'Run all' }).click(); await expect(answer(tab, 'Whisper on Groq').getByRole('button')).toHaveText('✓ In use'); await expect(tab.getByRole('button', { name: 'Run all' })).toBeEnabled(); return tab; };
const correcting = async (lab: LabTest) => { const tab = await lab.go('review'); await tab.getByRole('button', { name: 'brave', exact: true }).click(); await tab.getByLabel('Write it as').fill('grave'); }, keptOnes = async (lab: LabTest) => (await lab.stored()).transcripts.map(t => [t.truth, t.corrected]);
for (const first of ['typed', 'corrected'] as const) test(`what was really said and a correction saved in the same moment, ${first} first: both stay`, async ({ lab, page }) => {
  await begun(lab); await correcting(lab); await both(page, first); await expect(page.getByText('You changed 1 word.')).toBeVisible(); await expect.poll(() => keptOnes(lab)).toEqual([['What I said', 'Mira was grave']]);
});
for (const first of ['typed', 'corrected'] as const) test(`Save again and a correction in the same moment, ${first} first: both stay`, async ({ lab, page }) => {
  const tab = await begun(lab); await page.evaluate(() => { const g = globalThis as unknown as { room(): void }, put = IDBObjectStore.prototype.put; g.room = () => { IDBObjectStore.prototype.put = put; }; IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await tab.getByLabel('What was really said').fill('What I said'); await tab.getByLabel('What was really said').blur(); await expect(tab.getByText(/Not saved on this phone yet: 1 transcript\./)).toBeVisible(); await page.evaluate(() => { (globalThis as unknown as { room(): void }).room(); });
  await correcting(lab); await both(page, first, true); await expect.poll(() => keptOnes(lab)).toEqual([['What I said', 'Mira was grave']]); await lab.go('live'); await expect(tab.getByText(/Not saved on this phone yet/)).toBeHidden();
});
