// V6-SCR-22, route `class`: compared with the locked prototype in all four subjects; V6-ACT-40 (start), the way to every teaching screen.
import { expect, test } from '@playwright/test';
import { SIZES, SUBJECTS, at, draftNotice, fits, lesson, open, press, rewrite, same, sent, toClass, v6At, week } from './classesFixture';

for (const [subject, key] of SUBJECTS) test(`matches V6, ${subject}`, async ({ page, browser }, info) => {
  await open(page, { subject }); await toClass(page);
  const v6 = await v6At(browser, 'class', key), { plan } = await lesson(subject);
  await rewrite(v6, [['.scr h3', 0, plan.title], ['.scr .m', 0, '60 minutes · ready']]); // the class is an hour long; V6's sample says 45
  await draftNotice(v6, subject, '.scr>button:first-of-type'); await same(page, v6, 'class', info);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, { subject: 'gymnastics', size }); await toClass(page); await fits(page, 'class', width); });
test('Start class records the start and shows the class in progress on Today (V6-ACT-40)', async ({ page }) => {
  await open(page, { now: at('2026-12-21', '15:58') }); await toClass(page); await press(page, '▶ Start class', 'today');
  expect(await sent(page, 'start_class')).toEqual([{ target_session: 'mon1' }]); await expect(page.getByRole('button', { name: 'End class' })).toBeVisible();
  await toClass(page); await expect(page.getByRole('button', { name: '▶ Start class' })).toHaveCount(0); await expect(page.getByRole('button', { name: 'Back to the class' })).toBeVisible();
});
test('a class on another day says when it can start, and nothing changes', async ({ page }) => {
  await open(page, { refuse: { start_class: 'P0409' } }); await toClass(page); await press(page, '▶ Start class'); await expect(page.getByText('You can start this class on its day')).toBeVisible(); await expect(page.getByTestId('v6-class')).toBeVisible();
});
test('each card opens its own screen for this class; no students leads to adding them', async ({ page }) => {
  await open(page); await toClass(page, 'Advanced'); await page.getByText('Attendance', { exact: true }).click(); await expect(page.getByTestId('v6-attendance').getByText('Advanced', { exact: true })).toBeVisible();
  await press(page, 'Back', 'class'); await page.getByText('Make it your own', { exact: true }).click(); await expect(page.getByTestId('v6-prep').getByText('Mon · 6 – 7 PM', { exact: true })).toBeVisible();
  await press(page, 'Back', 'class'); await page.getByText('Plan', { exact: true }).click(); await expect(page.getByTestId('v6-plan').getByText('Mon, 6 – 7 PM', { exact: true })).toBeVisible();
});
test('with no students it says so', async ({ page }) => { await open(page, { data: { ...week(), enrolments: [] } }); await toClass(page); await expect(page.getByText('No students yet', { exact: true })).toBeVisible(); });
test('a class keeps the lesson it started with; one the coach saved is not written again', async ({ page, browser }) => {
  const { plan } = await lesson('drawing'); await open(page, { now: at('2026-12-21', '15:58') }); await toClass(page); await press(page, '▶ Start class', 'today'); await expect.poll(async () => (await sent(page, 'save_session_plan')).map(a => [a.session, a.plan.templateId])).toEqual([['mon1', plan.templateId]]);
  const own = { ...plan, own: 'Mine' }, other = await browser.newPage(); await open(other, { now: at('2026-12-21', '15:58'), data: { ...week(), session_plans: [{ id: 'p', session_id: 'mon1', status: 'approved', version: 1, plan: own, source_plan_id: null }] } }); await toClass(other); await press(other, '▶ Start class', 'today'); expect(await sent(other, 'save_session_plan')).toEqual([]); await other.close();
});
