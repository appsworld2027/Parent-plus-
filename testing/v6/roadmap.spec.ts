// V6-SCR-20, route `roadmap`: compared with the locked prototype in all four subjects, before and after the course is confirmed; "style" and "course".
import { expect, test, type Page } from '@playwright/test';
import { fourWeeks } from '../../src/v6/classes/month';
import { DRAFT_NOTICE_EN, loadPack } from '../../src/curriculum';
import { KIT, SIZES, SUBJECTS, type Data, draftNotice, fits, open, press, rewrite, same, sent, v6At, week } from './classesFixture';

const toRoadmap = async (page: Page) => { await page.getByRole('button', { name: /Open →|Explore →/ }).first().click(); await expect(page.getByTestId('v6-roadmap')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); await page.mouse.move(0, 0); };
const NONE = (subject = 'drawing') => ({ ...week(subject), batch_teaching_paths: [] });
for (const [subject, key] of SUBJECTS) for (const confirmed of [true, false]) test(`matches V6, ${subject}, ${confirmed ? 'course confirmed' : 'course not chosen yet'}`, async ({ page, browser }, info) => {
  await open(page, { subject, data: confirmed ? week(subject) : NONE(subject) }); await toRoadmap(page); const v6 = await v6At(browser, 'roadmap', key, `S.f.c=${confirmed}`);
  if (subject === 'phonetics') await v6.evaluate(() => { const h = document.querySelector('#p1 .pt h2')!.firstChild!; h.textContent = h.textContent!.replace('adventures awaits', 'adventures await'); }); // the library's correction (06-CONTENT-LIBRARY section 5)
  // V6's week names are samples; the app shows the course's own, as parents read them.
  const month = fourWeeks(await loadPack(subject), { ageBand: '6-8', equipment: KIT[subject] })!; await rewrite(v6, month.weeks.map((w, i) => ['.scr>.li .m', i, w.theme]));
  await draftNotice(v6, subject, '.scr>.c'); await same(page, v6, 'roadmap', info);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, { subject: 'football', size }); await toRoadmap(page); await fits(page, 'roadmap', width); });
test('Use this course: parents’ exact words first, then every class without a course is confirmed', async ({ page }) => {
  await open(page, { data: { ...NONE(), batch_teaching_paths: [{ batch_id: 'b2', created_at: '2026-12-20T00:00:00Z' }] } }); await toRoadmap(page); await press(page, 'Use this course');
  await expect(page.getByText('Parents in Beginners, Advanced will see these four weeks in their app.')).toBeVisible(); await expect(page.getByText('Week 2 · Explore colour and expression', { exact: true })).toBeVisible(); expect(await sent(page, 'publish_teaching_path_versioned')).toEqual([]);
  await press(page, 'Approve and use it'); await expect(page.getByText('Course confirmed. Your plans are updated')).toBeVisible(); await expect(page.getByText('✓ Course confirmed · Playful', { exact: true })).toBeVisible();
  const made = await sent(page, 'publish_teaching_path_versioned'); expect(made.map(a => a.target_batch).sort()).toEqual(['b1', 'b3']); expect(made[0].new_stages.map((s: any) => s.name)).toEqual(['Discover shapes and lines', 'Explore colour and expression', 'Create characters and stories', 'Bring it all together']);
});
test('gymnastics: each class gets the month for its ages, and parents of each read their own; one that no month fits is offered none', async ({ page }) => {
  const data = week('gymnastics'); data.batch_teaching_paths = []; data.batches[0].name = 'Toddlers'; data.batches[1].name = 'Under 12'; data.batches[2].name = 'Teens'; data.students.forEach(s => { s.age_years = null; });
  await open(page, { subject: 'gymnastics', data }); await toRoadmap(page); await expect(page.getByText('Animal moves', { exact: true })).toBeVisible(); await expect(page.getByText('No month of this course fits Teens yet. You can write your own plan for each class.', { exact: true })).toBeVisible();
  await press(page, 'Use this course'); const sheet = page.getByRole('dialog'); await expect(sheet.getByText('Parents in Toddlers will see these four weeks in their app.', { exact: true })).toBeVisible(); await expect(sheet.getByText('Parents in Under 12 will see these four weeks in their app.', { exact: true })).toBeVisible();
  await press(page, 'Approve and use it'); await expect.poll(async () => (await sent(page, 'publish_teaching_path_versioned')).length).toBe(2);
  const made = Object.fromEntries((await sent(page, 'publish_teaching_path_versioned')).map(a => [a.target_batch, a.new_stages.map((s: any) => s.name)[1]])); expect(made).toEqual({ b1: 'Animal moves', b2: 'Rolling and landing safely' });
});
test('a sport course shows the draft notice also where it is approved; a course that is no sport shows none', async ({ page, browser }) => {
  await open(page, { subject: 'skating', data: { ...NONE(), class_kit: ['b1', 'b2', 'b3'].flatMap(batch_id => ['skates', 'helmet', 'knee guards', 'elbow guards', 'wrist guards', 'cones'].map(item => ({ batch_id, item, have: true }))) } }); await toRoadmap(page); await press(page, 'Use this course'); await expect(page.getByRole('dialog').getByText(DRAFT_NOTICE_EN, { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: 'Approve and use it' })).toBeEnabled();
  const other = await browser.newPage(); await open(other, { subject: 'music', data: NONE() }); await toRoadmap(other); await expect(other.getByText(/^Draft content/)).toHaveCount(0); await other.close();
});
test('a confirmed course shows the weeks parents were given, whatever the ages or the course say today', async ({ page }) => {
  const data = week(), given = (batch_id: string, version: number, names: string[]) => ({ batch_id, version, created_at: '2026-12-01T00:00:00Z', stages: names.map(name => ({ name })) });
  data.batch_teaching_paths = ['b1', 'b2', 'b3'].flatMap(b => [given(b, 2, ['Lines', 'Paint', 'People', 'Our show']), given(b, 1, ['Old one'])]);
  await open(page, { data }); await toRoadmap(page); for (const w of ['Lines', 'Paint', 'People', 'Our show']) await expect(page.getByText(w, { exact: true })).toBeVisible(); await expect(page.getByText('Old one')).toHaveCount(0); await expect(page.getByText('Discover shapes and lines')).toHaveCount(0);
});
test('a refusal keeps the question open and confirms nothing', async ({ page }) => {
  await open(page, { data: NONE(), refuse: { publish_teaching_path_versioned: '42501' } }); await toRoadmap(page); await press(page, 'Use this course'); await press(page, 'Approve and use it'); await expect(page.getByText('Some classes were not confirmed. Try again.')).toBeVisible(); await expect(page.getByText(/✓ Course confirmed/)).toHaveCount(0);
});
test('the style is saved to the coach and shown in the confirmation; a failed save goes back', async ({ page }) => {
  await open(page); await toRoadmap(page); await press(page, 'Exam-focused'); await expect(page.getByText('✓ Course confirmed · Exam-focused', { exact: true })).toBeVisible(); expect(await sent(page, 'save_course_style')).toEqual([{ style: 'exam' }]);
  await page.evaluate(() => { (window as any).__refuse = { save_course_style: 'P0001' }; }); await press(page, 'Structured'); await expect(page.getByText(/That did not save/)).toBeVisible(); await expect(page.getByText('✓ Course confirmed · Exam-focused', { exact: true })).toBeVisible();
});
test('a subject with its own course shows its own weeks and no other subject’s words or pictures (V6-R-07)', async ({ page }) => {
  await open(page, { subject: 'chess', data: NONE() }); await expect(page.getByTestId('v6-weeks').locator('img')).toHaveCount(0); await toRoadmap(page); await expect(page.getByTestId('v6-roadmap').locator('img')).toHaveCount(0);
  await expect(page.getByText(/Sounds/)).toHaveCount(0); await expect(page.getByText((await loadPack('chess')).roadmaps[0].weeks[0].theme, { exact: true })).toBeVisible(); await fits(page, 'roadmap', 390);
});
test('football without a word about kit: no month yet, and the coach is told where to say it', async ({ page }) => {
  const data: Data = NONE('football'); data.class_kit = []; await open(page, { subject: 'football', data }); await toRoadmap(page); await expect(page.getByText('Open the plan of a class in Advanced, Beginners, Intermediate and say what kit it has. Then its four weeks appear here.', { exact: true }).or(page.getByText('Open the plan of a class in Beginners, Intermediate, Advanced and say what kit it has. Then its four weeks appear here.', { exact: true }))).toBeVisible();
  await expect(page.getByRole('button', { name: 'Use this course' })).toHaveCount(0);
});
