// V6-SCR-20, route `roadmap`: compared with the locked prototype in all four subjects, before and after the course is confirmed; "style" and "course".
import { expect, test, type Page } from '@playwright/test';
import { fourWeeks } from '../../src/v6/classes/month';
import { DRAFT_NOTICE_EN, loadPack } from '../../src/curriculum';
import { klass } from './memoryRows';
import { SIZES, SUBJECTS, at, kept, draftNotice, fits, open, press, rewrite, same, sent, v6At, week } from './classesFixture';

const toRoadmap = async (page: Page) => { await page.getByRole('button', { name: /Open →|Explore →/ }).first().click(); await expect(page.getByTestId('v6-roadmap')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); await page.mouse.move(0, 0); };
const NONE = (subject = 'drawing') => ({ ...week(subject), batch_teaching_paths: [] });
for (const [subject, key] of SUBJECTS) for (const confirmed of [true, false]) test(`matches V6, ${subject}, ${confirmed ? 'course confirmed' : 'course not chosen yet'}`, async ({ page, browser }, info) => {
  await open(page, { subject, data: confirmed ? week(subject) : NONE(subject) }); await toRoadmap(page); const v6 = await v6At(browser, 'roadmap', key, `S.f.c=${confirmed}`);
  if (subject === 'phonetics') await v6.evaluate(() => { const h = document.querySelector('#p1 .pt h2')!.firstChild!; h.textContent = h.textContent!.replace('adventures awaits', 'adventures await'); }); // the library's correction (06-CONTENT-LIBRARY section 5)
  // V6's week names are samples; the app shows the course's own, as parents read them.
  const month = fourWeeks(await loadPack(subject), { ageBand: '6-8' })!; await rewrite(v6, month.weeks.map((w, i) => ['.scr>.li .m', i, w.theme]));
  await draftNotice(v6, subject, '.scr>.c'); await same(page, v6, 'roadmap', info);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, { subject: 'football', size }); await toRoadmap(page); await fits(page, 'roadmap', width); });
test('Use this course: parents’ exact words first, then every class without a course is confirmed', async ({ page }) => {
  const month = fourWeeks(await loadPack('drawing'), { ageBand: '6-8' })!;
  await open(page, { data: { ...NONE(), batch_teaching_paths: [{ batch_id: 'b2', created_at: '2026-12-20T00:00:00Z' }] } }); await toRoadmap(page); await press(page, 'Use this course');
  await expect(page.getByText('Parents in Beginners, Advanced will see these four weeks in their app.')).toBeVisible(); await expect(page.getByText(`Week 2 · ${month.weeks[1].theme}`, { exact: true })).toBeVisible(); expect(await sent(page, 'publish_teaching_path_versioned')).toEqual([]);
  await press(page, 'Approve and use it'); await expect(page.getByText('Course confirmed. Your plans are updated')).toBeVisible(); await expect(page.getByText('✓ Course confirmed · Playful', { exact: true })).toBeVisible();
  const made = await sent(page, 'publish_teaching_path_versioned'); expect(made.map(a => a.target_batch).sort()).toEqual(['b1', 'b3']); expect(made[0].new_stages.map((s: any) => s.name)).toEqual(month.weeks.map(w => w.theme));
});
test('gymnastics: each class gets the month for its ages, and parents of each read their own; one that no month fits is offered none', async ({ page }) => {
  const data = week('gymnastics'); data.batch_teaching_paths = []; data.batches[0].name = 'Toddlers'; data.batches[1].name = 'Under 12'; data.batches[2].name = 'Teens'; data.students.forEach(s => { s.age_years = null; });
  await open(page, { subject: 'gymnastics', data }); await toRoadmap(page); await expect(page.getByText('Animal moves', { exact: true })).toBeVisible(); await expect(page.getByText('No month of this course fits Teens yet. You can write your own plan for each class.', { exact: true })).toBeVisible();
  await press(page, 'Use this course'); const sheet = page.getByRole('dialog'); await expect(sheet.getByText('Parents in Toddlers will see these four weeks in their app.', { exact: true })).toBeVisible(); await expect(sheet.getByText('Parents in Under 12 will see these four weeks in their app.', { exact: true })).toBeVisible();
  await press(page, 'Approve and use it'); await expect.poll(async () => (await sent(page, 'publish_teaching_path_versioned')).length).toBe(2);
  const made = Object.fromEntries((await sent(page, 'publish_teaching_path_versioned')).map(a => [a.target_batch, a.new_stages.map((s: any) => s.name)[1]])); expect(made).toEqual({ b1: 'Animal moves', b2: fourWeeks(await loadPack('gymnastics'), { ageBand: '9-12' })!.weeks[1].theme });
});
test('a sport course shows the draft notice also where it is approved; a course that is no sport shows none', async ({ page, browser }) => {
  await open(page, { subject: 'skating', data: NONE() }); await toRoadmap(page); await press(page, 'Use this course'); await expect(page.getByRole('dialog').getByText(DRAFT_NOTICE_EN, { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: 'Approve and use it' })).toBeEnabled();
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
  await expect(page.getByText(/Sounds/)).toHaveCount(0); await expect(page.getByText(fourWeeks(await loadPack('chess'), { ageBand: '6-8' })!.weeks[0].theme, { exact: true })).toBeVisible(); await fits(page, 'roadmap', 390);
});
test('a gymnastics class of unknown ages can still choose a course, made of safe lessons only (review P267)', async ({ page }) => {
  const data = week('gymnastics'); data.batch_teaching_paths = []; data.students.forEach(s => { s.age_years = null; }); await open(page, { subject: 'gymnastics', data }); await toRoadmap(page); await press(page, 'Use this course'); await press(page, 'Approve and use it'); await expect.poll(async () => (await sent(page, 'publish_teaching_path_versioned')).length).toBe(3);
  const safe = fourWeeks(await loadPack('gymnastics'))!.weeks.map(w => w.theme); for (const a of await sent(page, 'publish_teaching_path_versioned')) expect(a.new_stages.map((s: any) => s.name)).toEqual(safe);
});
test('a second subject that is a sport brings its draft notice, before and in the approval; the title speaks of the class that waits', async ({ page }) => {
  const data = week(); data.batches[1].name = 'Football'; data.batch_teaching_paths = []; await open(page, { data }); await toRoadmap(page); await expect(page.getByTestId('v6-roadmap').getByText(DRAFT_NOTICE_EN, { exact: true })).toBeVisible();
  await press(page, 'Use this course'); await expect(page.getByRole('dialog').getByText(DRAFT_NOTICE_EN, { exact: true })).toHaveCount(1);
});
test('after approval each class’s weeks stand under its name when they differ (QA-DEF-13503)', async ({ page }) => {
  const data = week(), given = (batch_id: string, names: string[]) => ({ batch_id, version: 1, created_at: '2026-12-01T00:00:00Z', stages: names.map(name => ({ name })) }); data.batch_teaching_paths = [given('b1', ['Lines', 'Paint']), given('b2', ['Lines', 'Paint']), given('b3', ['Portraits', 'Light'])];
  await open(page, { data }); await toRoadmap(page); for (const x of ['Beginners, Intermediate', 'Advanced', 'Paint', 'Portraits']) await expect(page.getByTestId('v6-roadmap').getByText(x, { exact: true })).toBeVisible(); await fits(page, 'roadmap', 390);
});
test('the title and the line are those of the course, not V6’s for four subjects (QA-DEF-13444)', async ({ browser }) => {
  for (const [subject, title, card, line] of [['chess', 'A month of clever moves awaits', 'Clever moves await', '4 weeks · Moves · Patterns · Plans'], ['tennis', 'A month of tennis awaits', 'Tennis awaits', '4 weeks · Footwork · Swing · Rallies'], ['swimming', 'A month of progress awaits', 'Progress awaits', '4 weeks · New skills · Practice · Confidence']] as const) {
    const page = await browser.newPage(); await open(page, { subject, data: NONE() }); await expect(page.getByText(line, { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-today').getByText(card, { exact: true })).toBeVisible() /* QA-DEF-13577 */; await fits(page, 'today', 390); await toRoadmap(page); const road = page.getByTestId('v6-roadmap'); await expect(road.getByText(title, { exact: true })).toBeVisible(); await expect(road.getByText(line, { exact: true })).toBeVisible(); await page.close(); }
});
const MONTH = async (page: Page) => (await sent(page, 'publish_teaching_path_versioned')).map(a => a.new_stages.map((s: any) => s.name));
test('after four weeks Today no longer says "Week 4 of 4": the next month is there to look at, parents get it when it is approved, and it is another one (QA-DEF-13606)', async ({ page }) => {
  const pack = await loadPack('drawing'), first = fourWeeks(pack, { ageBand: '6-8' })!, title = (id: string) => pack.sessionTemplates.find(t => t.id === id)!.title, data = week(), at0 = '2026-11-20T03:30:00.000Z';
  data.batch_teaching_paths = ['b1', 'b2', 'b3'].map(batch_id => ({ batch_id, version: 1, created_at: at0, stages: first.weeks.map(w => ({ name: w.theme, acts: w.templateIds.map(title) })) }));
  data.class_sessions = [...['b1', 'b2', 'b3'].map(b => ({ ...data.class_sessions[0], id: `old-${b}`, batch_id: b, starts_at: '2026-11-23T10:30:00.000Z', ends_at: '2026-11-23T11:30:00.000Z' })), ...data.class_sessions]; // it has met since the first approval
  await open(page, { data }); await expect(page.getByText(/Week \d\s*of 4/)).toHaveCount(0); await expect(page.getByRole('button', { name: /Explore →/ })).toBeVisible(); await toRoadmap(page);
  await expect(page.getByTestId('v6-roadmap').getByText(first.weeks[0].theme, { exact: true })).toHaveCount(0); await press(page, 'Use this course'); await expect(page.getByText('Parents in Beginners, Intermediate, Advanced will see these four weeks in their app.')).toBeVisible(); expect(await MONTH(page)).toEqual([]);
  await press(page, 'Approve and use it'); await expect(page.getByText('✓ Course confirmed · Playful', { exact: true })).toBeVisible(); const made = await MONTH(page); expect(made).toHaveLength(3); expect(made[0]).not.toEqual(first.weeks.map(w => w.theme)); expect(made[1]).toEqual(made[0]);
  await press(page, 'Back', 'today'); await expect(page.getByRole('button', { name: /Open →/ })).toBeVisible();
});
// QA-DEF-14462: the picture is of the course that is named, or there is none (V6-R-07).
for (const [own, name, picture] of [['drawing', 'Football juniors', 'football'], ['phonetics', 'Drawing juniors', 'drawing'], ['drawing', 'Chess juniors', null], ['chess', 'Football juniors', 'football']] as const) test(`a ${own} coach’s next class is ${name}: ${picture ?? 'no'} picture on Today and on the roadmap`, async ({ page }) => {
  const data = week(); data.batches = data.batches.slice(0, 1).map(b => ({ ...b, name })); data.class_sessions = data.class_sessions.filter(s => s.batch_id === 'b1'); data.enrolments = data.enrolments.filter(e => e.batch_id === 'b1'); data.batch_teaching_paths = [];
  await open(page, { subject: own, data }); const weeks = page.getByTestId('v6-weeks').locator('image'); await expect(page.getByTestId('v6-weeks')).toHaveCount(1); await expect(weeks).toHaveCount(picture ? 4 : 0);
  if (picture) for (const href of await weeks.evaluateAll(all => all.map(e => e.getAttribute('href') ?? ''))) expect(href).toContain(`week-${picture}`);
  await toRoadmap(page); const road = page.getByTestId('v6-roadmap').locator('img'); await expect(road).toHaveCount(picture ? 1 : 0); if (picture) expect(await road.getAttribute('src')).toContain(`road-${picture}`);
});
test('a class whose own course is still being checked gets general weeks: the coach reads why before parents get them (QA-DEF-13569)', async ({ page }) => {
  const data = week(); data.batches[1].name = 'Swimming'; data.batch_teaching_paths = []; await open(page, { data }); await toRoadmap(page); await press(page, 'Use this course'); const sheet = page.getByRole('dialog');
  await expect(sheet.getByText('Parents in Swimming will see these four weeks in their app.', { exact: true })).toBeVisible(); await expect(sheet.getByText('Your swimming course is still being checked. Until then you see general lessons.', { exact: true })).toHaveCount(1);
});

// Covered only by the coach's own answer about the aim (V6.6-CHG-48, V6-R-88).
const taught = (n: number, aim: 'yes' | 'part' | 'no' | null, more = {}, batch = 'b1') => { const day = `2026-12-${String(n).padStart(2, '0')}`, row = klass({ id: `t${n}${batch}`, batch_id: batch, starts_at: at(day, '16:00'), ends_at: at(day, '17:00') }, { aim }); Object.assign(row.review!, more); return row; };
/** The same classes, confirmed on 30 November and held since 1 December. */
const since = (data: ReturnType<typeof week>) => { data.batch_teaching_paths = data.batch_teaching_paths.map(p => ({ ...p, created_at: at('2026-11-30', '09:00') })); data.class_sessions.unshift(...[1, 2, 3].map(b => ({ ...data.class_sessions[0], id: `first${b}`, batch_id: `b${b}`, starts_at: at('2026-12-01', '16:00'), ends_at: at('2026-12-01', '17:00') }))); return data; };
for (const [subject, key] of SUBJECTS) test(`in how many classes a week was covered, as V6 draws it, ${subject}`, async ({ page, browser }, info) => {
  const data = since(week(subject)); data.class_memory = [taught(14, 'yes', { course: subject }), taught(15, 'part', { course: subject })]; await open(page, { subject, data }); await toRoadmap(page); await expect(page.getByText('✓ Covered in 2 classes', { exact: true })).toBeVisible();
  const v6 = await v6At(browser, 'roadmap', key, `S.f.c=true;S.recs=[14,15].map(n=>({id:'x|'+n,n,cls:nextS().name,wk:0,here:[],away:[],aim:'yes',notes:[]}));`), month = fourWeeks(await loadPack(subject), { ageBand: '6-8' })!;
  if (subject === 'phonetics') await v6.evaluate(() => { const h = document.querySelector('#p1 .pt h2')!.firstChild!; h.textContent = h.textContent!.replace('adventures awaits', 'adventures await'); });
  await v6.evaluate(themes => [...document.querySelectorAll('#p1 .scr>.li')].forEach((row, i) => { row.querySelector('.m')!.textContent = themes[i]; }), month.weeks.map(w => w.theme)); await draftNotice(v6, subject, '.scr>.c'); await same(page, v6, 'roadmap', info);
});
test('not yet, no answer, another month or another course cover nothing; each week counts for itself, over the classes that share it', async ({ page }) => {
  const data = since(week()); data.class_memory = [taught(1, 'no'), taught(2, null), taught(3, 'yes', { course_month: 2 }), taught(4, 'yes', { course: 'football' }), taught(5, 'yes', { course_week: 2 }), taught(6, 'part', { course_week: 3 }), taught(7, 'yes', { course_week: 3 }, 'b2')];
  await open(page, { data }); await toRoadmap(page); await expect(page.getByText('✓ Covered in 1 class', { exact: true })).toHaveCount(1); await expect(page.getByText('✓ Covered in 2 classes', { exact: true })).toHaveCount(1); await expect(page.getByText(/^✓ Covered/)).toHaveCount(2); await fits(page, 'roadmap', 320 + 70);
});
for (const how of ['missing', 'fails', 'slow'] as const) test(`the course opens although the memory ${how === 'missing' ? 'is not in the database yet' : how === 'fails' ? 'is refused' : 'is slow'}`, async ({ page }) => {
  await open(page, { data: kept('drawing').data }); await page.evaluate(h => { (window as any).__memory = h; }, how); await toRoadmap(page); await expect(page.getByText('✓ Course confirmed · Playful', { exact: true })).toBeVisible(); await expect(page.getByText(/^✓ Covered/)).toHaveCount(0);
});
test('what was taught before the course was confirmed, or without one, covers no week of it', async ({ page, browser }) => {
  const data = week(); data.batch_teaching_paths = data.batch_teaching_paths.map(p => ({ ...p, created_at: at('2026-12-20', '09:00') })); data.class_sessions.unshift(...[1, 8].map(n => ({ ...data.class_sessions[0], id: `was${n}`, starts_at: at(`2026-12-0${n}`, '16:00'), ends_at: at(`2026-12-0${n}`, '17:00') })));
  data.class_memory = [taught(1, 'yes'), taught(8, 'yes', { course_week: 2 })]; await open(page, { data }); await toRoadmap(page); await expect(page.getByText('✓ Course confirmed · Playful', { exact: true })).toBeVisible(); await expect(page.getByText(/^✓ Covered/)).toHaveCount(0);
  const none = await browser.newPage(); await open(none, { data: { ...data, batch_teaching_paths: [] } }); await toRoadmap(none); await expect(none.getByRole('button', { name: 'Use this course' })).toBeVisible(); await expect(none.getByText(/^✓ Covered/)).toHaveCount(0); await none.close();
});
test('a class that still waits for its course does not hide what another one with the same weeks has covered', async ({ page }) => {
  const data = week(); data.batch_teaching_paths = data.batch_teaching_paths.filter(p => p.batch_id !== 'b2'); data.class_memory = [taught(21, 'yes'), taught(22, 'part')]; await open(page, { data, now: at('2026-12-22', '18:00') }); await toRoadmap(page);
  await expect(page.getByRole('button', { name: 'Use this course' })).toBeVisible(); await expect(page.getByText('✓ Covered in 2 classes', { exact: true })).toBeVisible();
});
