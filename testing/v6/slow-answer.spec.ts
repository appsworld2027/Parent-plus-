// QA-DEF-15058: one answer that takes long (the lessons of the classes) kept the whole Home grey. Fictional data.
import { expect, test, type Page } from '@playwright/test';
import { at, button, calls, openToday, SUBJECTS } from './w6-support';

const paths = [{ batch_id: 'b1', created_at: '2026-12-20T03:30:00Z', version: 1, stages: ['One', 'Two', 'Three', 'Four'].map(name => ({ name, acts: [] })) }];
test('Home opens without the answer about the lessons, asks for no course meanwhile, and fills it in by itself', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { rpcs: { class_lessons: 'never' }, tables: { batch_teaching_paths: paths } }); // it waits until Home is drawn
  const home = page.getByTestId('v6-today'); await expect(home.getByText('Next class', { exact: true })).toBeVisible(); await expect(home.getByText(/students/).first()).toBeVisible();
  await expect(home.getByText(/^Theme:/)).toHaveCount(0); await expect(home.getByText(/choose.*course/i)).toHaveCount(0); await expect(home.getByText(/course confirmed/)).toHaveCount(0); // neither missing nor set
  await page.evaluate(() => (window as any).__late([])); await expect(home.getByText(/^Theme:/)).toBeVisible(); await expect(home.getByText(/course confirmed/)).toBeVisible();
});

// F1 and F2 of the review of #962: what is only remembered may be shown, a lesson is saved from the fresh answer alone; and slow is not "could not be loaded".
const told = (ages: string) => [{ batch_id: 'b1', started_at: '2026-12-20T03:30:00Z', weeks: ['One', 'Two', 'Three', 'Four'], kit: ['mats'], no_kit: [], subjects: ['gymnastics'], ages }];
const home = (p: Page) => p.getByTestId('v6-today'), card = (p: Page) => home(p).getByText(/We couldn.t load this/), answer = (p: Page, body: unknown = []) => p.evaluate(b => (window as any).__late(b), body);
const saved = async (p: Page) => (await calls(p)).filter(c => /session_plans/.test(c[0]) && c[1]?.session_id).map(c => c[1].plan as { title: string; templateId: string });
const RUNS = at('2026-12-21', '16:20');
/** Home seen with children of 3 to 5, then left; another phone says 9 to 12; Home opened again at `back` while the lessons are slow. */
async function changedElsewhere(page: Page, back: string) {
  await openToday(page, SUBJECTS[2], { rpcs: { class_teaching: told('3-5'), class_lessons: [] }, tables: { batch_teaching_paths: paths } }); await expect(home(page).getByText(/^Theme:/)).toBeVisible();
  await page.getByRole('tab', { name: /Feedback/ }).or(button(page, 'Feedback')).first().click(); await expect(home(page)).toHaveCount(0); await page.clock.setFixedTime(new Date(back));
  await page.evaluate(t => { const d = (window as any).__data; d.rpcs.class_teaching = t; d.rpcs.class_lessons = 'never'; (window as any).__calls.length = 0; }, told('9-12'));
  await page.getByRole('tab', { name: /Home/ }).or(button(page, 'Home')).first().click(); await expect(button(page, 'End class')).toBeVisible(); await page.waitForTimeout(3000);
}
/** What a coach who never saw the old ages gets. */
async function lessonFor(page: Page, ages: string, now: string) { await openToday(page, SUBJECTS[2], { now, rpcs: { class_teaching: told(ages), class_lessons: [] }, tables: { batch_teaching_paths: paths } }); await expect.poll(async () => (await saved(page)).length).toBe(1); return (await saved(page))[0].templateId; }
for (const [day, back] of [['another day', at('2026-12-23', '16:20')], ['the same day', RUNS]]) test(`ages changed on another phone, ${day}, slow answer: the running class saves the lesson for the new ages only`, async ({ page, browser }) => {
  const other = await browser.newPage(), right = await lessonFor(other, '9-12', back), wrong = await lessonFor(await browser.newPage(), '3-5', back); expect(right).not.toBe(wrong); await other.close();
  await changedElsewhere(page, back); expect(await saved(page)).toEqual([]); await expect(card(page)).toHaveCount(0);
  await answer(page); await expect.poll(async () => (await saved(page)).map(p => p.templateId)).toEqual([right]);
});
test('the class is over before the answer comes: nothing is saved from the old ages, before it or after', async ({ page, browser }) => {
  const right = await lessonFor(await browser.newPage(), '9-12', RUNS); await changedElsewhere(page, RUNS); await page.clock.setFixedTime(new Date(at('2026-12-21', '18:30'))); await page.waitForTimeout(1500); expect(await saved(page)).toEqual([]);
  await answer(page); await page.waitForTimeout(1500); 
  // Home shows the class after it by now, and that one is saved from the answer. Of the class that is over nothing older than the answer was saved.
  for (const c of (await calls(page)).filter(x => /session_plans/.test(x[0]) && x[1]?.session_id === 's0210')) expect(c[1].plan.templateId).toBe(right);
});
test('no connection while the lesson is only remembered: nothing is saved, and after it is back only from the fresh answer', async ({ page, context, browser }) => {
  const right = await lessonFor(await browser.newPage(), '9-12', RUNS); await changedElsewhere(page, RUNS); await context.setOffline(true); await page.waitForTimeout(1000); await context.setOffline(false); await page.waitForTimeout(2500); expect(await saved(page)).toEqual([]);
  await page.evaluate(() => { (window as any).__data.rpcs.class_lessons = []; }); await answer(page); await expect.poll(async () => (await saved(page)).map(p => p.templateId)).toEqual([right]);
});
test('a running class: a slow answer is not a failed one, and a failed one says so and can be asked again', async ({ page }) => {
  await openToday(page, SUBJECTS[2], { now: RUNS, rpcs: { class_lessons: 'never' }, tables: { batch_teaching_paths: paths } }); await expect(button(page, 'End class')).toBeVisible(); await page.waitForTimeout(2000);
  await expect(card(page)).toHaveCount(0); expect(await saved(page)).toEqual([]);
  await page.evaluate(() => { const d = (window as any).__data; d.tables.batch_teaching_paths = { fail: 500 }; d.rpcs.class_teaching = { fail: 500 }; }); await answer(page, { fail: 500 }); await expect(card(page)).toBeVisible(); expect(await saved(page)).toEqual([]);
  await page.evaluate(t => { const d = (window as any).__data; d.tables.batch_teaching_paths = []; d.rpcs.class_teaching = t; d.rpcs.class_lessons = []; }, told('9-12')); await home(page).getByRole('button', { name: /Try again/ }).click(); await expect(card(page)).toHaveCount(0); await expect.poll(async () => (await saved(page)).length).toBe(1);
});
test('the Classes screens: ages changed on another phone, slow answer, the class opened there saves the lesson for the new ages only', async ({ page, browser }) => {
  const right = await lessonFor(await browser.newPage(), '9-12', RUNS); await openToday(page, SUBJECTS[2], { rpcs: { class_teaching: told('3-5'), class_lessons: [] }, tables: { batch_teaching_paths: paths } });
  await page.getByRole('tab', { name: /Classes/ }).or(button(page, 'Classes')).first().click(); const row = page.getByRole('button', { name: /^Open Beginners/ }).first(); await expect(row).toBeVisible(); await page.waitForTimeout(1500); await page.clock.setFixedTime(new Date(RUNS));
  await page.evaluate(t => { const d = (window as any).__data; d.rpcs.class_teaching = t; d.rpcs.class_lessons = 'never'; (window as any).__calls.length = 0; }, told('9-12'));
  await row.click(); await expect(page.getByTestId('v6-class')).toBeVisible(); await page.waitForTimeout(3000); expect(await saved(page)).toEqual([]); await expect(page.getByText(/We couldn.t load this/)).toHaveCount(0);
  await answer(page); await expect.poll(async () => (await saved(page)).map(p => p.templateId)).toEqual([right]);
});
