// The class review sheet for the specs: Home of a coach whose class has just ended, the sheet opened from its card, a pretend microphone, and the same state in the prototype. Fictional children, a made-up tone for the sound.
import { expect, type Browser, type Page } from '@playwright/test';
import { differences, measure, prototype } from './compare';
import { PHONE_OWN, SESSIONS, SUBJECTS, at, button, openToday, type Data, type Subject } from './w6-support';

export { SUBJECTS, button, calls } from './w6-support';
export { klass, line } from './memoryRows';
/** The class that has just ended: Beginners, Monday 21 December 2026, 4 to 5 PM. */
export const CLASS = { id: 's0210', batch_id: 'b1', starts_at: at('2026-12-21', '16:00'), ends_at: at('2026-12-21', '17:00') }, AFTER = at('2026-12-21', '17:05');
export const sheet = (page: Page) => page.getByTestId('v6-review-sheet');
/** A finished review as save_class_review answers. */
const SAVED = { id: 'r1', revision: 1, saved_at: AFTER, joined: 0 };
/** `mic`: 'none' refuses it. The browser's own recorder writes a real, short tone. The clock of the page stands still unless a test runs it (page.clock). */
export async function openHome(page: Page, who: Subject = SUBJECTS[0], data: Data & { mic?: 'none' } = {}) {
  const { mic, ...rest } = data;
  await page.addInitScript(off => {
    const w = window as any; Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => {
      if (off) throw new DOMException('refused', 'NotAllowedError'); const c = new AudioContext(), o = c.createOscillator(), to = c.createMediaStreamDestination(); o.connect(to); o.start(); (w.__mics ??= []).push(to.stream); return to.stream; } } });
  }, mic === 'none');
  await openToday(page, who, { now: AFTER, ...rest, rpcs: { class_memory: [], my_teaching: [], student_memory: [], save_class_review: SAVED, save_capture: { id: 'c', state: 'alone', review: null, revision: null }, ...rest.rpcs }, tables: { class_activity_ticks: [], class_sessions: SESSIONS.filter(s => s.batch_id === 'b1') /* no other class runs at that moment */, ...rest.tables } });
}
export async function openReview(page: Page, who: Subject = SUBJECTS[0], data: Data & { mic?: 'none' } = {}) { await openHome(page, who, data); await page.getByText('Review Beginners', { exact: true }).click(); await expect(sheet(page)).toBeVisible(); await expect(sheet(page).getByText('How did it go?', { exact: true })).toBeVisible(); }
/** Writes the words of the prototype's own example and prepares them. */
export async function prepareWords(page: Page, words: string) { await button(page, 'Write').click(); await page.getByLabel('Your words about the class').fill(words); await button(page, 'Prepare my review').click(); await expect(sheet(page).getByText('Check your review', { exact: true })).toBeVisible(); }
export const SAY: Record<string, string> = {
  drawing: 'Today we worked on turning shapes into characters. Aarav was unsure at first but became more confident after the second activity. Diya was very engaged but needs more practice with colour mixing. The gallery walk worked really well. Mira helped a friend finish. I think I spent too much time explaining the first activity.',
  gymnastics: 'Today we worked on balancing and walking the beam. Rehan was hesitant at first but became more confident after the second activity. Anika was very engaged but needs more practice with balancing. The beam walk worked really well. I think I spent too much time explaining the first activity.',
};
/** The prototype after a class, in one state of the sheet (03-SCREENS, V6-SHT-28 to 45). `then`: a line of its own script, run after the state; `wait` in milliseconds after that. */
export async function v6Review(browser: Browser, who: Subject, script: string, { edit, arg, wait = 0 }: { edit?: (arg: any) => void; arg?: unknown; wait?: number } = {}): Promise<Page> {
  const v6 = await prototype(browser, 'today', { state: `S.exp='${who.proto}';S.theme=0;S.pal=0;setStage(9)` });
  await v6.evaluate(s => { (0, eval)(s); }, script); if (wait) await v6.waitForTimeout(wait);
  await v6.evaluate(() => { document.querySelectorAll('#p1 .frb,#p1 .sim').forEach(e => e.remove()); for (let i = 1; i < 90; i++) clearInterval(i); });
  // The app never shows heard words as sure (P314, 28 Dec 2026): the heading over them says so.
  await v6.evaluate(() => document.querySelectorAll('#p1 .hov .eb').forEach(e => { const n = e.firstChild; if (n?.nodeValue?.trim() === 'What you said') n.nodeValue = 'What we heard. Check it'; }));
  // V6's review calls the service "ours" and does not say that the sound is sent; V6's own check step does (V6-R-79, 15165).
  await v6.evaluate(() => document.querySelectorAll('#p1 .hov .rvd p').forEach(e => { if (e.textContent!.startsWith('Our speech service')) e.textContent = 'The recording is sent once to be turned into words, and is not kept there. AI sorts your words into class, students and you. It is deleted when you save, unless you keep it on this phone.'; }));
  if (edit) await v6.evaluate(edit, arg); return v6;
}
/** Everything the sheet shows, side by side with V6. Both pictures are kept in the test's own folder: v6-<name>.png and app-<name>.png. */
export async function sameSheet(page: Page, v6: Page, info: { outputPath: (n: string) => string }, name: string, { skip = [], added }: { skip?: string[]; added?: string[] } = {}) {
  await page.mouse.move(0, 0); await v6.mouse.move(0, 0); await page.waitForTimeout(350);
  await v6.locator('#p1').screenshot({ path: info.outputPath(`v6-${name}.png`) }); await page.screenshot({ path: info.outputPath(`app-${name}.png`) });
  const found = differences(await measure(v6, '#p1 .hov .hsh'), await measure(page, '[data-testid=v6-review-sheet] > div:last-child'), [...PHONE_OWN, ...skip], added); await v6.close(); expect(found).toEqual([]);
}
