// V6-SCR-20, route `roadmap`: compared with the locked prototype in all four subjects, before and after the course is confirmed; "style" and "course".
import { expect, test, type Page } from '@playwright/test';
import { DRAFT_NOTICE_EN, loadPack } from '../../src/curriculum';
import { SIZES, SUBJECTS, draftNotice, fits, open, press, same, sent, v6At, week } from './classesFixture';

const toRoadmap = async (page: Page) => { await page.getByRole('button', { name: /Open →|Explore →/ }).first().click(); await expect(page.getByTestId('v6-roadmap')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); await page.mouse.move(0, 0); };
const NONE = (subject = 'drawing') => ({ ...week(subject), batch_teaching_paths: [] });
for (const [subject, key] of SUBJECTS) for (const confirmed of [true, false]) test(`matches V6, ${subject}, ${confirmed ? 'course confirmed' : 'course not chosen yet'}`, async ({ page, browser }, info) => {
  await open(page, { subject, data: confirmed ? week(subject) : NONE(subject) }); await toRoadmap(page); const v6 = await v6At(browser, 'roadmap', key, `S.f.c=${confirmed}`);
  if (subject === 'phonetics') await v6.evaluate(() => { const h = document.querySelector('#p1 .pt h2')!.firstChild!; h.textContent = h.textContent!.replace('adventures awaits', 'adventures await'); }); // the library's correction (06-CONTENT-LIBRARY section 5)
  await draftNotice(v6, subject, '.scr>.c'); await same(page, v6, 'roadmap', info);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, { subject: 'football', size }); await toRoadmap(page); await fits(page, 'roadmap', width); });
test('Use this course: parents’ exact words first, then every class without a course is confirmed', async ({ page }) => {
  await open(page, { data: { ...NONE(), batch_teaching_paths: [{ batch_id: 'b2', created_at: '2026-12-20T00:00:00Z' }] } }); await toRoadmap(page); await press(page, 'Use this course');
  await expect(page.getByText('Parents in Beginners, Advanced will see these four weeks in their app.')).toBeVisible(); await expect(page.getByText('Week 2 · Colour play', { exact: true })).toBeVisible(); expect(await sent(page, 'publish_teaching_path_versioned')).toEqual([]);
  await press(page, 'Approve and use it'); await expect(page.getByText('Course confirmed. Your plans are updated')).toBeVisible(); await expect(page.getByText('✓ Course confirmed · Playful', { exact: true })).toBeVisible();
  const made = await sent(page, 'publish_teaching_path_versioned'); expect(made.map(a => a.target_batch).sort()).toEqual(['b1', 'b3']); expect(made[0].new_stages.map((s: any) => s.name)).toEqual(['Shapes and lines', 'Colour play', 'Characters', 'Story scene and showcase']);
});
test('a sport course shows the draft notice also where it is approved; a course that is no sport shows none', async ({ page, browser }) => {
  await open(page, { subject: 'skating', data: NONE() }); await toRoadmap(page); await press(page, 'Use this course'); await expect(page.getByRole('dialog').getByText(DRAFT_NOTICE_EN, { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: 'Approve and use it' })).toBeEnabled();
  const other = await browser.newPage(); await open(other, { subject: 'music', data: NONE() }); await toRoadmap(other); await expect(other.getByText(/^Draft content/)).toHaveCount(0); await other.close();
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
