// QA-DEF-15088, the coach's own hand: Save, Add idea and Start keep a lesson chosen from what is known at that moment, never from what the open screen remembers; and typed words are always kept. Fictional data.
import { expect, test, type Page } from '@playwright/test';
import { COACH, at, open, press, sent, toClass, week, type Data } from './classesFixture';
import { shownIn } from './picks';

/** What somebody said of the ages counts where no child has one of its own. */
const aged = (band: string): Data => ({ ...week('gymnastics'), students: week('gymnastics').students.map(k => ({ ...k, age_years: null })), class_kit: [{ batch_id: 'b1', item: 'mats', have: true }], class_ages: [{ batch_id: 'b1', band }] });
const picked = async (band: string) => { const d = aged(band), start = at('2026-12-20', '09:00'); return (await shownIn({ timezone: 'Asia/Kolkata', batches: d.batches as never, students: d.students as never, enrolments: d.enrolments as never, sessions: d.class_sessions as never, kit: d.class_kit as never, started: { b1: start }, ages: { b1: band } as never }, 'gymnastics', d.class_sessions[0] as never, COACH, new Date(at('2026-12-21', '13:50')))).plan!.templateId; };
/** Another phone says how old the children really are. */
const elsewhere = (page: Page, band = '9-12') => page.evaluate(b => { (window as any).__data.class_ages = [{ batch_id: 'b1', band: b }]; }, band);
/** From now on the question about the classes gets no answer. */
const silent = (page: Page) => page.evaluate(() => { const w = window as any, inner = w.fetch.bind(w); w.fetch = (i: any, o?: any) => (String(i?.url ?? i).includes('/rpc/class_teaching') ? new Promise(() => undefined) : inner(i, o)); });
const plans = (page: Page) => page.evaluate(() => (window as any).__data.session_plans.map((p: any) => [p.session_id, p.plan.templateId, p.plan.own ?? '', p.plan.stages.length > 0]));
const box = (page: Page) => page.getByRole('textbox', { name: 'Your plan' });
const toPrep = async (page: Page) => { await toClass(page); await page.getByText('Make it your own', { exact: true }).click(); await expect(box(page)).toBeVisible(); };

test('Save my plan: the lesson beside the words is the one for the ages of now', async ({ page }) => {
  const right = await picked('9-12'); expect(right).not.toBe(await picked('3-5'));
  await open(page, { subject: 'gymnastics', data: aged('3-5') }); await toPrep(page); await elsewhere(page); await box(page).fill('Bring the blue rope'); await press(page, 'Save my plan'); await expect(page.getByText('Plan saved. It’s yours')).toBeVisible();
  expect(await plans(page)).toEqual([['mon1', right, 'Bring the blue rope', true]]);
});
for (const how of ['refused', 'without an answer'] as const) test(`Save my plan, the question about the class ${how}: the words are saved without a lesson, and the class gets the right one beside them when it begins`, async ({ page }) => {
  await open(page, { subject: 'gymnastics', data: aged('3-5') }); await toPrep(page); await elsewhere(page); if (how === 'refused') await page.evaluate(() => { (window as any).__failTeaching = true; }); else await silent(page);
  await box(page).fill('Bring the blue rope'); await press(page, 'Save my plan'); await expect(page.getByText('Plan saved. It’s yours')).toBeVisible({ timeout: 12_000 }); await expect(box(page)).toHaveValue('Bring the blue rope');
  expect(await plans(page)).toEqual([['mon1', '', 'Bring the blue rope', false]]);
  const data = await page.evaluate(() => (window as any).__data); const later = await page.context().newPage(); await open(later, { subject: 'gymnastics', data, now: at('2026-12-21', '16:20') });
  await expect.poll(() => plans(later)).toEqual([['mon1', await picked('9-12'), 'Bring the blue rope', true]]);
});
test('Save my plan over a saved lesson, the question refused: that lesson stays', async ({ page }) => {
  await open(page, { subject: 'gymnastics', data: aged('9-12') }); await toPrep(page); await box(page).fill('One'); await press(page, 'Save my plan'); await expect.poll(async () => (await plans(page)).length).toBe(1); const [[, was]] = await plans(page);
  await page.evaluate(() => { (window as any).__failTeaching = true; }); await box(page).fill('Two'); await press(page, 'Save my plan'); await expect.poll(() => plans(page)).toEqual([['mon1', was, 'Two', true]]);
});
test('Add to my next class: an idea for the ages of before is not put into the plan, and no old lesson is saved with it', async ({ page }) => {
  await open(page, { subject: 'gymnastics', data: aged('3-5') }); await press(page, 'Try this today', 'try'); await elsewhere(page); await press(page, 'Add to my next class');
  await expect(page.getByText(/^(Not saved|It could not be saved|Added to Monday)/).first()).toBeVisible(); expect((await plans(page)).map((p: string[]) => p[1])).not.toContain(await picked('3-5'));
  await expect.poll(async () => { await press(page, 'Add to my next class'); return (await plans(page)).map((p: string[]) => p[1]); }, { timeout: 15_000 }).toEqual([await picked('9-12')]);
});
test('Start class: the lesson kept is the one for the ages of now', async ({ page }) => {
  await open(page, { subject: 'gymnastics', data: aged('3-5'), now: at('2026-12-21', '15:50') }); await toClass(page); await elsewhere(page); await press(page, '▶ Start class', 'today');
  await expect.poll(async () => (await sent(page, 'insert_session_plan')).map((p: any) => p.plan.templateId)).toEqual([await picked('9-12')]);
});
test('Start class, the question refused: it starts, and no old lesson is kept', async ({ page }) => {
  await open(page, { subject: 'gymnastics', data: aged('3-5'), now: at('2026-12-21', '15:50') }); await toClass(page); await elsewhere(page); await page.evaluate(() => { (window as any).__failTeaching = true; }); await press(page, '▶ Start class', 'today');
  await page.waitForTimeout(3000); expect(await sent(page, 'start_class')).toHaveLength(1); expect(await plans(page)).toEqual([]);
});
