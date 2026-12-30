// P495: new text typed while "Save again" runs, and a row deleted in that moment, in the real browser database. npx playwright test -c playwright.voice-lab.config.ts p495/race
import type { Locator, Page } from '@playwright/test';
import { test, expect, type LabTest } from '../support/lab.ts';
import { recording, transcript } from '../support/samples.ts';

const full = (page: Page) => page.evaluate(() => { const g = globalThis as any, put = IDBObjectStore.prototype.put; g.room = () => { IDBObjectStore.prototype.put = put; }; IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
const note = (tab: Locator) => tab.getByText(/Not saved on this phone yet/), typed = async (tab: Locator, text: string) => { await tab.getByLabel('What was really said').fill(text); await tab.getByLabel('What was really said').blur(); };
/** `isNew`: the transcript itself did not fit; else only the typed text did not. */
async function owing(lab: LabTest, page: Page, isNew: boolean) {
  await lab.give({ recording: recording() }); lab.server.doors.transcribe = async c => ({ ok: true, ...transcript('Mira was brave'), engine: c.form.engine }); const tab = await lab.open('live');
  await expect(tab.getByRole('listitem', { name: 'Whisper on Groq' })).toContainText('Ready'); await expect(tab.getByLabel('Recording', { exact: true })).toHaveValue('rec-1'); if (isNew) await full(page);
  await tab.getByRole('button', { name: 'Run all' }).click(); for (const name of ['Whisper on Groq', 'Whisper on Cloudflare']) await expect(tab.getByRole('article', { name, exact: true }).filter({ hasText: 'Took' })).toContainText('Mira was brave'); await expect(tab.getByRole('button', { name: 'Run all' })).toBeEnabled();
  if (!isNew) await full(page); await typed(tab, 'Old text'); await expect(note(tab)).toContainText('2 transcripts'); await page.evaluate(() => (globalThis as any).room()); return tab;
}
/** Presses "Save again" and types new text `after` milliseconds later (-1: in the same step). */
const race = (page: Page, after: number, second?: string) => page.evaluate(async ([ms, more]) => {
  const t = document.querySelector<HTMLTextAreaElement>('#hear-truth')!, type = (x: string) => { t.value = x; t.dispatchEvent(new Event('input')); t.dispatchEvent(new Event('change')); };
  [...document.querySelectorAll<HTMLButtonElement>('#panel-live button')].find(b => b.textContent === 'Save again')!.click(); if (ms as number >= 0) await new Promise(r => setTimeout(r, ms as number)); if (more) type(more as string); type('Newest text');
}, [after, second ?? ''] as const);
for (const isNew of [true, false]) for (const after of [-1, 0, 1, 3, 6, 12]) test(`typed ${after} ms after Save again, ${isNew ? 'transcript' : 'only the text'} was missing: the newest counts`, async ({ lab, page }) => {
  const tab = await owing(lab, page, isNew); await race(page, after, 'Middle text'); await page.waitForTimeout(400);
  const waits = await note(tab).isVisible(); console.log(`isNew ${isNew} after ${after}: still owed ${waits}, stored ${JSON.stringify((await lab.stored()).transcripts.map(t => t.truth))}`);
  if (waits) { await tab.getByRole('button', { name: 'Save again' }).click(); await expect(note(tab)).toBeHidden(); }
  expect((await lab.stored()).transcripts.map(t => t.truth)).toEqual(['Newest text', 'Newest text']);
});
for (const isNew of [true, false]) for (const first of ['deleted', 'saved'] as const) test(`recording deleted as Save again runs, ${first} first, ${isNew ? 'transcript' : 'only the text'} was missing: nothing comes back`, async ({ lab, page }) => {
  const tab = await owing(lab, page, isNew);
  await page.evaluate(async order => {
    const q = indexedDB.open('voice-lab', 1), db = await new Promise<IDBDatabase>(r => { q.onsuccess = () => r(q.result); });
    const drop = () => { const t = db.transaction(['recordings', 'transcripts', 'feedback', 'pieces'], 'readwrite'); for (const n of ['recordings', 'transcripts', 'pieces']) t.objectStore(n).clear(); };
    const b = [...document.querySelectorAll<HTMLButtonElement>('#panel-live button')].find(x => x.textContent === 'Save again')!; if (order === 'deleted') { drop(); b.click(); } else { b.click(); drop(); }
  }, first);
  await page.waitForTimeout(300); if (await note(tab).isVisible()) await tab.getByRole('button', { name: 'Save again' }).click(); await typed(tab, 'Later text'); await page.waitForTimeout(300); expect((await lab.stored()).transcripts).toEqual([]); await expect(note(tab)).toBeHidden();
});
