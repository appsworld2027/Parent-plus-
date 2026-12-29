// QA-DEF-15088: a screen that was left open remembers how a class was. A lesson is saved only from what is known now. Fictional data.
import { expect, test, type Page } from '@playwright/test';
import { at, button, calls, openToday, SUBJECTS } from './w6-support';

const paths = [{ batch_id: 'b1', created_at: '2026-12-20T03:30:00Z', version: 1, stages: ['One', 'Two', 'Three', 'Four'].map(name => ({ name, acts: [] })) }], RUNS = at('2026-12-21', '16:20');
const told = (ages: string) => [{ batch_id: 'b1', started_at: '2026-12-20T03:30:00Z', weeks: ['One', 'Two', 'Three', 'Four'], kit: ['mats'], no_kit: [], subjects: ['gymnastics'], ages }];
const open = (page: Page, ages: string, now?: string) => openToday(page, SUBJECTS[2], { ...(now && { now }), rpcs: { class_teaching: told(ages), class_lessons: [] }, tables: { batch_teaching_paths: paths } });
const home = (p: Page) => p.getByTestId('v6-today'), tab = (p: Page, name: string) => p.getByRole('tab', { name: new RegExp(name) }).or(button(p, name)).first();
const saved = async (p: Page) => (await calls(p)).filter(c => /session_plans/.test(c[0]) && c[1]?.session_id === 's0210').map(c => c[1].plan.templateId as string);
/** What a coach who never saw the old ages gets. */
async function lessonFor(page: Page, ages: string) { await open(page, ages, RUNS); await expect.poll(async () => (await saved(page)).length).toBe(1); const [id] = await saved(page); await page.close(); return id; }
/** Another phone says 9 to 12; from now on the lessons are `slow`, or there at once. */
const elsewhere = (page: Page, slow: boolean) => page.evaluate(([t, s]) => { const d = (window as any).__data; d.rpcs.class_teaching = t; d.rpcs.class_lessons = s ? 'never' : []; (window as any).__calls.length = 0; }, [told('9-12'), slow] as const);
const answer = (page: Page) => page.evaluate(() => (window as any).__late([]));

for (const slow of [false, true]) test(`Home left open until the class begins, ages changed on another phone${slow ? ', slow answer' : ''}: the lesson for the new ages is saved, never the old one`, async ({ page, browser }) => {
  const right = await lessonFor(await browser.newPage(), '9-12'), wrong = await lessonFor(await browser.newPage(), '3-5'); expect(right).not.toBe(wrong);
  await open(page, '3-5'); await expect(home(page).getByText(/^Theme:/)).toBeVisible(); await elsewhere(page, slow);
  await page.clock.setFixedTime(new Date(RUNS)); await expect(button(page, 'End class')).toBeVisible({ timeout: 15_000 });
  if (slow) { await page.waitForTimeout(3000); expect(await saved(page)).toEqual([]); await answer(page); }
  await expect.poll(() => saved(page)).toEqual([right]); await page.waitForTimeout(1500); expect(await saved(page)).toEqual([right]);
});
test('To parents opened again, ages changed on another phone, slow answer: nothing is saved from the list of before', async ({ page, browser }) => {
  const right = await lessonFor(await browser.newPage(), '9-12');
  await open(page, '3-5'); await tab(page, 'Feedback').click(); await button(page, 'To parents').click(); await expect(button(page, 'Preview message')).toBeVisible(); await page.waitForTimeout(1500); await tab(page, 'Classes').click(); await page.waitForTimeout(1000); await page.clock.setFixedTime(new Date(RUNS)); await elsewhere(page, true);
  await tab(page, 'Feedback').click(); await page.waitForTimeout(3000); expect(await saved(page)).toEqual([]);
  await answer(page); await expect.poll(() => saved(page)).toEqual([right]);
});
