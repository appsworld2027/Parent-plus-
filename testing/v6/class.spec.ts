// V6-SCR-22, route `class`: compared with the locked prototype in all four subjects; V6-ACT-40 (start), the way to every teaching screen.
import { expect, test, type Page } from '@playwright/test';
import { klass, line } from './memoryRows';
import { SIZES, SUBJECTS, at, calls, kept, draftNotice, fits, lesson, open, press, rewrite, same, sent, toClass, toClasses, v6At, week } from './classesFixture';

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
test('a class started before its time is the class of a recording from the bar (QA-DEF-15070)', async ({ page }) => {
  await open(page, { now: at('2026-12-21', '15:50') }); await toClass(page); await press(page, '▶ Start class', 'today'); await expect(page.getByRole('button', { name: 'End class' })).toBeVisible();
  await page.getByTestId('v6-record').click(); await page.getByRole('button', { name: /Write it instead/ }).click(); await expect(page.getByTestId('v6-check').getByText('Beginners, Mon, 21 Dec', { exact: true })).toBeVisible();
});
test('a class on another day says when it can start, and nothing changes', async ({ page }) => {
  await open(page, { refuse: { start_class: 'P0409' } }); await toClass(page); await press(page, '▶ Start class'); await expect(page.getByText('You can start it 30 minutes before the class')).toBeVisible(); await expect(page.getByTestId('v6-class')).toBeVisible();
});
test('each card opens its own screen for this class; no students leads to adding them', async ({ page }) => {
  await open(page); await toClass(page, 'Advanced'); await page.getByText('Attendance', { exact: true }).click(); await expect(page.getByTestId('v6-attendance').getByText('Advanced', { exact: true })).toBeVisible();
  await press(page, 'Back', 'class'); await page.getByText('Make it your own', { exact: true }).click(); await expect(page.getByTestId('v6-prep').getByText('Mon · 6 – 7 PM', { exact: true })).toBeVisible();
  await press(page, 'Back', 'class'); await page.getByText('Plan', { exact: true }).click(); await expect(page.getByTestId('v6-plan').getByText('Mon, 6 – 7 PM', { exact: true })).toBeVisible();
});
test('with no students it says so', async ({ page }) => { await open(page, { data: { ...week(), enrolments: [] } }); await toClass(page); await expect(page.getByText('No students yet', { exact: true })).toBeVisible(); });
const saving = async (page: Page) => (await calls(page)).filter(c => /session_plan$/.test(c.name));
test('a class keeps the lesson it started with', async ({ page }) => {
  const { plan } = await lesson('drawing'); await open(page, { now: at('2026-12-21', '15:58') }); await toClass(page); await press(page, '▶ Start class', 'today');
  await expect.poll(async () => (await saving(page)).map(c => [c.name, c.args.session_id, c.args.plan.templateId])).toEqual([['insert_session_plan', 'mon1', plan.templateId]]);
});
test('starting never replaces what the coach saved: not when it is known, not while a slow line has not read it, not when another phone saved it since (review P297)', async ({ browser }) => {
  const { plan } = await lesson('drawing'), saved = [{ id: 'p', session_id: 'mon1', status: 'approved', version: 3, plan: { ...plan, own: 'Bring the blue rope' }, source_plan_id: null }], now = at('2026-12-21', '15:58'), kept = (p: Page) => p.evaluate(() => (window as any).__data.session_plans.map((x: any) => [x.version, x.plan.own]));
  const known = await browser.newPage(); await open(known, { now, data: { ...week(), session_plans: saved } }); await toClass(known); await press(known, '▶ Start class', 'today'); expect(await saving(known)).toEqual([]); expect(await kept(known)).toEqual([[3, 'Bring the blue rope']]); await known.close();
  const slow = await browser.newPage(); await open(slow, { now, data: { ...week(), session_plans: saved } }); await slow.evaluate(() => { (window as any).__slowPlans = 6000; }); await toClass(slow, 'Beginners'); await press(slow, '▶ Start class', 'today'); await slow.waitForTimeout(7000); expect(await kept(slow)).toEqual([[3, 'Bring the blue rope']]); expect((await saving(slow)).filter(c => c.name === 'save_session_plan')).toEqual([]); await slow.close();
  const other = await browser.newPage(); await open(other, { now }); await toClass(other); await other.evaluate(s => { (window as any).__data.session_plans = s; }, saved); await press(other, '▶ Start class', 'today'); await expect.poll(async () => (await saving(other)).length).toBe(1); expect(await kept(other)).toEqual([[3, 'Bring the blue rope']]); await other.close();
});

// What was kept, the history and the review (V6.6-CHG-46).
const HISTORY = /^Class history/, REVIEW = { name: 'Review this class', exact: true }, MON = { id: 'mon1', batch_id: 'b1', starts_at: at('2026-12-21', '16:00'), ends_at: at('2026-12-21', '17:00') }, AFTER = at('2026-12-21', '17:30');
const one = (v6: Page) => v6.evaluate(() => { const h = [...document.querySelectorAll('#p1 .scr h3')].find(x => x.textContent === '1 reviews')!; h.textContent = '1 review'; }); // V6's samples are always several
for (const [subject, key] of SUBJECTS) test(`what was kept stands above the plan, as V6 draws it, before the class and once it is over, ${subject}`, async ({ page, browser }, info) => {
  const was = kept(subject), { plan } = await lesson(subject), words: [string, number, string][] = [['.scr h3', 0, plan.title], ['.scr .m', 1, '60 minutes · ready']];
  await open(page, { subject, data: was.data }); await toClass(page); const v6 = await v6At(browser, 'class', key, was.v6); await rewrite(v6, words); await one(v6); await draftNotice(v6, subject, '.scr>button:nth-of-type(1)'); await same(page, v6, 'class', info);
  const late = await browser.newPage({ viewport: { width: 390, height: 812 } }); await open(late, { subject, data: was.data, now: AFTER }); await toClass(late); const over = await v6At(browser, 'class', key, `${was.v6}S.f.done=true;`); await rewrite(over, words); await one(over); await draftNotice(over, subject, '.scr>button:nth-of-type(1)');
  await over.evaluate(() => { const b = [...document.querySelectorAll('#p1 .scr button')].find(x => x.textContent!.includes('Start class'))!; document.querySelector('#p1 .scr>.sp')!.remove(); b.remove(); (window as any).fitAll(); }); // V6 still offers to start a class that is over (V6-GAP-24)
  await same(late, over, 'class', info); await late.close();
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps with what was kept, ${size} text at ${width}`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, { subject: 'gymnastics', size, data: kept('gymnastics').data, now: AFTER }); await toClass(page); await expect(page.getByText('Remember for this class', { exact: true })).toBeVisible(); await fits(page, 'class', width); });
test('Class history and the child open their own screens; Review this class opens the review', async ({ page }) => {
  await open(page, { data: kept('drawing').data, now: AFTER }); await toClass(page); await expect(page.getByText('1 review', { exact: true })).toBeVisible(); await press(page, 'Review this class'); await expect(page.getByTestId('v6-review-sheet')).toBeVisible();
  await page.getByTestId('v6-review-sheet').getByRole('button', { name: /^Close/ }).first().click(); await expect(page.getByTestId('v6-review-sheet')).toHaveCount(0); await press(page, /^Mira S, colour mixing/); await expect(page.getByTestId('v6-student')).toBeVisible(); await page.goBack(); await expect(page.getByTestId('v6-class')).toBeVisible(); await press(page, HISTORY); await expect(page.getByTestId('v6-chist')).toBeVisible();
});
test('Review this class: not before the end, not for a cancelled class, not once it is reviewed; moments alone still wait for it', async ({ browser }) => {
  const shows = async (n: number, o: Parameters<typeof open>[1]) => { const page = await browser.newPage(); await open(page, o); await toClass(page); await expect(page.getByRole('button', { name: HISTORY })).toBeVisible(); await expect(page.getByRole('button', REVIEW)).toHaveCount(n); await expect(page.getByRole('button', { name: '▶ Start class' })).toHaveCount(o!.now === AFTER ? 0 : 1); await page.close(); };
  const off = week(); off.class_sessions[0].status = 'cancelled';
  await Promise.all([shows(0, { now: at('2026-12-21', '16:20') }), shows(1, { now: AFTER }), shows(0, { now: AFTER, data: off }), shows(0, { now: AFTER, data: { ...week(), class_memory: [klass(MON)] } }), shows(1, { now: AFTER, data: { ...week(), class_memory: [klass(MON, { reviewed: false, notes: [line({ section: 'class', body: 'Good energy' })] })] } })]);
});
test('ended by the coach before its time: it is over, and can be reviewed', async ({ page }) => {
  await open(page, { now: at('2026-12-21', '16:20'), data: { ...week(), class_runs: [{ session_id: 'mon1', started_at: at('2026-12-21', '16:00'), ended_at: at('2026-12-21', '16:15') }] } }); await toClass(page); await expect(page.getByRole('button', REVIEW)).toBeVisible(); await expect(page.getByText('No reviews yet', { exact: true })).toBeVisible();
});
test('only what was kept before this class, and only children who are in it', async ({ page }) => {
  const was = kept('drawing').data; was.enrolments = was.enrolments.filter(e => e.student_id !== 'k1'); was.class_memory.push(klass(MON, { notes: [line({ section: 'next', body: 'Kept for Wednesday' })] })); was.class_memory[0].notes.unshift(line({ section: 'next', body: 'Watch the wrist that was hurt', safety: 'injury' })); await open(page, { data: was, now: AFTER }); await toClass(page);
  await expect(page.getByText('Start with a shorter explanation', { exact: true })).toBeVisible(); await expect(page.getByText(/Colour mixing|colour mixing/)).toHaveCount(0); await expect(page.getByText('Kept for Wednesday')).toHaveCount(0); await expect(page.getByText(/wrist/)).toHaveCount(0); await expect(page.getByText('2 reviews', { exact: true })).toBeVisible();
});
for (const how of ['missing', 'fails', 'slow'] as const) test(`the memory is ${how === 'missing' ? 'not in the database yet' : how === 'fails' ? 'refused' : 'slow'}: the class opens as before, and can be reviewed`, async ({ page }) => {
  await open(page, { data: kept('drawing').data, now: AFTER }); await page.evaluate(h => { (window as any).__memory = h; }, how); await toClasses(page); await page.getByRole('button', { name: 'Open Beginners', exact: true }).click(); await expect(page.getByText('Make it your own', { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-class').getByTestId('v6-error')).toHaveCount(0); await expect(page.getByRole('button', REVIEW)).toHaveCount(how === 'slow' ? 0 : 1); await expect(page.getByText('Remember for this class')).toHaveCount(0);
  if (how === 'slow') { await page.evaluate(() => (window as any).__remember()); await expect(page.getByRole('button', REVIEW)).toBeVisible(); await expect(page.getByText('Remember for this class', { exact: true })).toBeVisible(); }
});
test('what was read a moment ago stands there at once on the next screen and on the way back', async ({ page }) => {
  await open(page, { data: kept('drawing').data }); await toClass(page); await expect(page.getByText('Remember for this class', { exact: true })).toBeVisible(); await page.evaluate(() => { (window as any).__memory = 'slow'; }); await page.getByText('Plan', { exact: true }).click(); await expect(page.getByTestId('v6-plan').getByText('Remember for this class', { exact: true })).toBeVisible({ timeout: 1200 });
  await press(page, /^Back$/); await expect(page.getByTestId('v6-class').getByText('Remember for this class', { exact: true })).toBeVisible({ timeout: 1200 });
});
test('a line for next time that names a child who is not in this class any more is not brought up, and no older one comes in its place', async ({ page }) => {
  const was = kept('drawing').data; was.enrolments = was.enrolments.filter(e => !(e.student_id === 'k4' && e.batch_id === 'b1')); was.class_memory[0].notes.unshift(line({ section: 'next', body: 'Give Diya more time on colour mixing' }), line({ section: 'next', body: 'Give Kabir the thick brush' }));
  was.class_memory.push(klass({ id: 'older1', batch_id: 'b1', starts_at: at('2026-12-07', '16:00'), ends_at: at('2026-12-07', '17:00') }, { notes: [line({ section: 'next', body: 'An older idea' })] })); await open(page, { data: was }); await toClass(page);
  await expect(page.getByText('Give Kabir the thick brush', { exact: true })).toBeVisible(); await expect(page.getByText(/Diya/)).toHaveCount(0); was.class_memory[0].notes = [line({ section: 'next', body: 'Give Diya more time on colour mixing' })];
  await page.evaluate(m => { (window as any).__data.class_memory = m; }, was.class_memory); await toClass(page); await expect(page.getByText(/Kabir/)).toHaveCount(0); await expect(page.getByText(/Diya|An older idea/)).toHaveCount(0);
});
for (const role of ['admin', 'coach']) test(`${role}: without a review of their own it says so, for a colleague may have one`, async ({ page }) => { await open(page, { role }); await toClass(page); await expect(page.getByText('None from you yet', { exact: true })).toBeVisible(); await expect(page.getByText('No reviews yet')).toHaveCount(0); });
// P366, finding 3: the app knows the 30 minutes itself, so it does not ask a server that answers 500, and the message stays long enough to read.
test('a class started too early: the server is not asked, and the message can be read', async ({ page }) => {
  await open(page); await toClass(page); await press(page, '▶ Start class'); const early = page.getByText('You can start it 30 minutes before the class', { exact: true }); await expect(early).toBeVisible();
  await page.waitForTimeout(4500); await expect(early).toBeVisible(); expect(await sent(page, 'start_class')).toEqual([]);
});
// P366, finding 1: under Monday 28 stands the class of the next Monday; its own screens say which Monday.
test('the class of next week under a day that has gone by says its date, there and on its own screens', async ({ page }) => {
  const data = week(); data.class_sessions = data.class_sessions.map(s => ({ ...s, starts_at: new Date(Date.parse(s.starts_at) + 14 * 86_400_000).toISOString(), ends_at: new Date(Date.parse(s.ends_at) + 14 * 86_400_000).toISOString() }));
  await open(page, { data, now: at('2026-12-29', '10:22') }); await toClasses(page); await press(page, /^Mon 28/); await expect(page.getByRole('button', { name: /^Mon, 4 Jan · 4 – 5 PM, Beginners/ })).toBeVisible();
  await press(page, 'Open Beginners', 'class'); await expect(page.getByTestId('v6-class').getByText('Mon, 4 Jan · 4 – 5 PM', { exact: true })).toBeVisible();
  await page.getByText('Make it your own', { exact: true }).click(); await expect(page.getByTestId('v6-prep').getByText('Mon, 4 Jan · 4 – 5 PM', { exact: true })).toBeVisible(); await press(page, 'Back', 'class');
  await page.getByText('Plan', { exact: true }).click(); await expect(page.getByTestId('v6-plan').getByText('Mon, 4 Jan, 4 – 5 PM', { exact: true })).toBeVisible();
});
