// V6-SCR-16, route `plan`: compared with the locked prototype in all four subjects, with the real lesson's words; the coach's own plan is shown too.
import { expect, test, type Page } from '@playwright/test';
import { COACH, DAY, SIZES, SUBJECTS, at, draftNotice, fits, kept, lesson, open, press, same, sent, toClass, v6At, week } from './classesFixture';
import { shownIn } from './picks';
import { loadPack } from '../../src/curriculum';
import { addActivityToPlan as withIdea, buildPlan } from '../../src/teaching';
import { fourWeeks } from '../../src/v6/classes/month';
import { test as published } from './productionSite'; // where a course or its words are a file of their own

const toPlan = async (page: Page) => { await toClass(page); await page.getByText('Plan', { exact: true }).click(); await expect(page.getByTestId('v6-plan')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); await page.mouse.move(0, 0); };
for (const [subject, key] of SUBJECTS) test(`matches V6, ${subject}`, async ({ page, browser }, info) => {
  await open(page, { subject }); await toPlan(page);
  const v6 = await v6At(browser, 'plan', key), { plan, idea, ages } = await lesson(subject);
  await v6.evaluate(({ plan, idea, ages }) => {
    const q = (s: string) => [...document.querySelectorAll<HTMLElement>(`#p1 ${s}`)], rows = q('.scr>.li'), chips = q('.scr .chip');
    q('.hero h1')[0].textContent = plan.title; q('.hero .m')[0].textContent = `${plan.minutes} minutes · ages ${ages}`;
    plan.stages.forEach((s, i) => { rows[i].querySelector('.ic')!.textContent = `${s.minutes}′`; rows[i].querySelector('b')!.textContent = s.title; rows[i].querySelector('.m')!.textContent = s.steps.join(' '); });
    const box = chips[0].parentElement!; box.innerHTML = plan.materials.map(m => `<span class="chip">${m}</span>`).join(''); q('.scr button.c h3')[0].textContent = idea.title;
  }, { plan, idea, ages });
  await draftNotice(v6, subject, '.scr>.c:not(button)'); await same(page, v6, 'plan', info);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, { subject: 'gymnastics', size }); await toPlan(page); await fits(page, 'plan', width); });
/** Rolls come after a balance lesson (QA-DEF-14018): this class had one the week before. */
const hadBalance = (data: ReturnType<typeof week>) => { const mon = data.class_sessions.find(s => s.id === 'mon1')!, back = (iso: string) => new Date(Date.parse(iso) - 7 * 864e5).toISOString(); data.class_sessions.unshift({ ...mon, id: 'mon0', starts_at: back(mon.starts_at), ends_at: back(mon.ends_at) }); return data; };
test('Make it your own opens Prepare for this class, and Try this today its activity', async ({ page }) => {
  await open(page); await toPlan(page); await press(page, 'Make it your own', 'prep'); await expect(page.getByText('Mon · 4 – 5 PM', { exact: true })).toBeVisible(); await press(page, 'Back', 'plan');
  await page.getByText('Try this today', { exact: true }).click(); await expect(page.getByTestId('v6-try')).toBeVisible();
});
test('a saved lesson of another of the coach’s courses: the minutes, and no empty “ages” (QA-DEF-13549)', async ({ page }) => {
  const { plan } = await lesson('drawing'), data = week('drawing'); data.session_plans = [{ id: 'p', session_id: 'mon1', status: 'approved', version: 1, plan: { ...plan, templateId: 'of-another-course' }, source_plan_id: null }];
  await open(page, { data }); await toPlan(page); await expect(page.getByText(plan.title, { exact: true })).toBeVisible();
  await expect(page.getByText(`${plan.minutes} minutes`, { exact: true })).toBeVisible(); await expect(page.getByText(/ages/)).toHaveCount(0);
});
test('a plan that cannot be read offers Try again; no classes says so', async ({ page }) => {
  await open(page); await page.evaluate(() => { (window as any).__failTables = ['session_plans']; }); await toClass(page, 'Advanced'); await page.getByText('Plan', { exact: true }).click(); await expect(page.getByTestId('v6-error')).toBeVisible();
  await page.evaluate(() => { (window as any).__failTables = []; }); await press(page, 'Try again'); await expect(page.getByText('Theme', { exact: true })).toBeVisible();
});
/** The football course is a file of its own, fetched when it is first needed (its name in the dev server and in a build). */
const COURSE = /packs\/football|web\/football-/;
published('a course that cannot load is never replaced by the general one: the V6 error, then Try again', async ({ page }) => {
  await page.route(COURSE, r => r.abort()); await open(page, { subject: 'football' }); await toClass(page); await page.getByText('Plan', { exact: true }).click();
  await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(page.getByText(/Explore and practise/)).toHaveCount(0);
  await page.unroute(COURSE); await press(page, 'Try again'); await expect(page.getByText((await lesson('football')).plan.title, { exact: true })).toBeVisible();
});
published('nor on Try, Ideas and Course roadmap', async ({ page }) => {
  await page.route(COURSE, r => r.abort()); await open(page, { subject: 'football' });
  for (const [name, route] of [['Try this today', 'try'], ['Explore Class Activities', 'ideas'], [/Open →|Explore →/, 'roadmap']] as const) { await press(page, name); await expect(page.getByTestId(`v6-${route}`)).toBeVisible(); await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(page.getByRole('button', { name: 'Use this course' })).toHaveCount(0); await page.getByTestId('v6-bottombar').getByText('Home', { exact: true }).click(); await expect(page.getByTestId('v6-today')).toBeVisible(); } // V6 has no Back on this screen
});
test('sport: more lessons open once the coach says the class has the kit; asked per class, changeable in the same place, and left alone after "Not yet" (V6-R-37)', async ({ page }) => {
  const data = week('gymnastics'); data.students.forEach(s => { s.age_years = 10; }); await open(page, { subject: 'skating', data }); await toPlan(page); const card = page.getByTestId('v6-kit');
  await expect(card.getByText('Some lessons need helmet, knee guards, elbow guards & wrist guards. Does this class have that?', { exact: true })).toBeVisible(); await expect(page.getByText('Theme', { exact: true })).toBeVisible();
  await press(page, 'Yes, we have it'); await expect(card.getByRole('button', { name: 'helmet' })).toBeVisible(); expect(await sent(page, 'save_class_kit_checked')).toEqual([{ target_batch: 'b1', items: ['helmet', 'knee guards', 'elbow guards', 'wrist guards'], have_in: true, seen_in: null }]);
  await expect(card.getByText('Some lessons need skates & thick mats. Does this class have that?', { exact: true })).toBeVisible(); await press(page, 'Not yet'); await expect(card.getByText(/^Some lessons need/)).toHaveCount(0); // on wheels falling comes first, and that needs mats: one without the other opens nothing (P289)
  await expect(card.getByRole('button', { name: 'No skates', exact: true })).toBeVisible();
  await expect(card.getByRole('button', { name: 'No thick mats', exact: true })).toBeVisible(); const before = (await sent(page, 'save_class_kit_checked')).length; await card.getByRole('button', { name: 'No thick mats', exact: true }).click(); // "no" is read, and a tap asks: only a clear yes brings the mats (QA-DEF-13556)
  await expect(card.getByText('Some lessons need thick mats. Does this class have that?', { exact: true })).toBeVisible(); expect(await sent(page, 'save_class_kit_checked')).toHaveLength(before); await press(page, 'Not yet'); await expect(card.getByText(/^Some lessons need/)).toHaveCount(0);
  await card.getByRole('button', { name: 'helmet' }).click(); await expect.poll(async () => (await sent(page, 'save_class_kit_checked')).at(-1)).toEqual({ target_batch: 'b1', items: ['helmet'], have_in: false, seen_in: true });
  await toClass(page, 'Intermediate'); await page.getByText('Plan', { exact: true }).click(); await expect(page.getByText(/^Some lessons need helmet/)).toBeVisible();
});
test('a refused answer says so and changes nothing; an admin and a course without kit are not asked', async ({ page, browser }) => {
  const data = week('gymnastics'); await open(page, { subject: 'skating', data, refuse: { save_class_kit_checked: '42501' } }); await toPlan(page); await press(page, 'Yes, we have it'); await expect(page.getByText('Only the academy can change this. Ask the owner.')).toBeVisible(); await expect(page.getByText(/^Some lessons need/)).toBeVisible();
  const other = await browser.newPage(); await open(other); await toPlan(other); await expect(other.getByTestId('v6-kit')).toHaveCount(0); await other.close();
});
test('each class has its own lesson: another subject by its name, and the next one on the next day', async ({ page }) => {
  const data = week(); data.batches[1].name = 'Chess'; await open(page, { data }); await toPlan(page); await expect(page.getByText((await lesson('drawing', data)).plan.title, { exact: true })).toBeVisible();
  const other = await shownIn({ timezone: 'Asia/Kolkata', batches: data.batches, students: data.students, enrolments: data.enrolments, sessions: data.class_sessions, started: { b2: data.batch_teaching_paths[1].created_at } } as never, 'drawing', data.class_sessions.find(s => s.id === 'mon2'), COACH, new Date(at(DAY, '13:50')));
  expect(other.pack.code).toBe('chess'); await toClass(page, 'Chess'); await page.getByText('Plan', { exact: true }).click(); await expect(page.getByTestId('v6-plan').getByText(other.plan!.title, { exact: true })).toBeVisible();
  expect((await lesson('drawing', data, 'wed1')).plan.templateId).not.toBe((await lesson('drawing', data)).plan.templateId);
});
test('a course with no lesson for these ages says so and offers none for another age', async ({ page }) => {
  const data = week('gymnastics'); data.students.forEach(s => { s.age_years = 14; }); await open(page, { subject: 'gymnastics', data }); await toPlan(page);
  await expect(page.getByText('This course has no lesson for these ages yet. You can write your own.', { exact: true })).toBeVisible(); await expect(page.getByText('Theme', { exact: true })).toHaveCount(0); await expect(page.getByText(/^Some lessons need/)).toHaveCount(0);
});
test('a saved lesson that no longer fits the class says so and is not shown as the plan; the coach’s own words stay; Today, Plan and Class name the same lesson', async ({ page, browser }) => {
  const data = hadBalance(week('gymnastics')), rolls = (await loadPack('gymnastics')).sessionTemplates.find(t => t.id === 'gy-rolls')!; data.students.forEach(s => { s.age_years = 10; }); data.class_kit = [{ batch_id: 'b1', item: 'mats', have: true }];
  const saved = { pack: 'gymnastics', curriculumVersion: 1, templateId: rolls.id, title: rolls.title, objective: rolls.objective, minutes: 60, stages: rolls.stages.map(s => ({ kind: s.kind, title: s.title, steps: s.steps, minutes: 15 })), materials: [], observe: [], own: 'Bring the blue rope' }, plans = [{ id: 'p', session_id: 'mon1', status: 'approved', version: 1, plan: saved, source_plan_id: null }];
  await open(page, { subject: 'gymnastics', data: { ...data, session_plans: plans }, now: at(DAY, '16:20') }); await expect(page.getByTestId('v6-today').getByText(rolls.stages[1].title, { exact: true })).toBeVisible(); await toPlan(page); await expect(page.getByTestId('v6-plan').getByText(rolls.title, { exact: true })).toBeVisible(); await expect(page.getByText(/no longer fits/)).toHaveCount(0);
  const young = { ...data, session_plans: plans, students: data.students.map(s => ({ ...s, age_years: 4 })) }, other = await browser.newPage(); await open(other, { subject: 'gymnastics', data: young, now: at(DAY, '16:20') }); await expect(other.getByRole('button', { name: 'End class' }).or(other.getByText('Today’s activities', { exact: true })).first()).toBeVisible(); await expect(other.getByTestId('v6-today').getByText(rolls.stages[1].title, { exact: true })).toHaveCount(0); await toPlan(other);
  await expect(other.getByText('The lesson saved for this class no longer fits its ages or kit. Your own words are kept.', { exact: true })).toBeVisible(); await expect(other.getByText('Bring the blue rope', { exact: true })).toBeVisible(); await expect(other.getByTestId('v6-plan').getByText(rolls.title, { exact: true })).toHaveCount(0); await other.close();
});
test('a class whose ages nobody said is asked once; the lesson then fits them, it can be changed, and a class with known ages is not asked', async ({ page }) => {
  const data = week(); data.students.forEach(s => { s.age_years = null; }); data.batches[1].name = 'Ages 9-12'; await open(page, { data }); await toPlan(page); const card = page.getByTestId('v6-ages'), plan = page.getByTestId('v6-plan');
  await expect(card.getByText('How old are the children? Then the lessons fit them.', { exact: true })).toBeVisible(); await expect(plan.getByText((await lesson('drawing', data)).plan.title, { exact: true })).toBeVisible();
  await fits(page, 'plan', 390);
  await card.getByRole('button', { name: '13 and over' }).click(); expect(await sent(page, 'save_class_ages_checked')).toEqual([{ target_batch: 'b1', new_band: '13+', seen_band: null }]); await expect(card.getByRole('button', { name: '13 and over' })).toHaveAttribute('aria-pressed', 'true');
  const teen = { ...data, students: data.students.map(s => ({ ...s, age_years: 14 })) }; await expect(plan.getByText((await lesson('drawing', teen)).plan.title, { exact: true })).toBeVisible();
  await toClass(page, 'Ages 9-12'); await page.getByText('Plan', { exact: true }).click(); await expect(page.getByTestId('v6-plan').getByText('Theme', { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-ages')).toHaveCount(0);
});
test('"no mats" and then the line is lost: the lesson with mats is on no screen any more, and the right one comes back by itself', async ({ page, context }) => {
  const data = hadBalance(week('gymnastics')); data.students.forEach(s => { s.age_years = 10; }); data.class_kit = [{ batch_id: 'b1', item: 'mats', have: true }]; data.class_runs = [{ session_id: 'mon1', started_at: at(DAY, '16:00'), ended_at: null }];
  const before = (await loadPack('gymnastics')).sessionTemplates.find(t => t.id === 'gy-rolls')!; expect(before.equipment).toContain('mats'); // the lesson the class began with, saved: rolls need mats
  data.session_plans = [{ id: 'p', session_id: 'mon1', status: 'approved', version: 1, source_plan_id: null, plan: { pack: 'gymnastics', curriculumVersion: 1, templateId: before.id, title: before.title, objective: before.objective, minutes: 60, stages: before.stages.map(s => ({ kind: s.kind, title: s.title, steps: s.steps, minutes: 15 })), materials: [], observe: [] } }];
  await open(page, { subject: 'gymnastics', data, now: at(DAY, '16:20') }); const { offered } = await lesson('gymnastics', { ...data, class_kit: [{ batch_id: 'b1', item: 'mats', have: false }] }), after = offered.sessionTemplates.map(t => t.title); expect(after.length).toBeGreaterThan(0); expect(after).not.toContain(before.title); // any lesson this class may have without mats
  await page.getByTestId('v6-bottombar').getByRole('button', { name: /Students/ }).click(); await expect(page.getByText('Rehan', { exact: true }).first()).toBeVisible(); await page.getByTestId('v6-bottombar').getByRole('button', { name: /Home/ }).click(); await expect(page.getByTestId('v6-today').getByText(before.stages[1].title, { exact: true })).toBeVisible();
  await toPlan(page); await expect(page.getByTestId('v6-plan').getByText(before.title, { exact: true })).toBeVisible();
  await page.evaluate(() => { const w = window as any, inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => { const url = String(i?.url ?? i); if (url.includes('.supabase.co') && w.__gone) throw new TypeError('Failed to fetch'); const r = await inner(i, o); if (url.endsWith('/rpc/save_class_kit_checked')) w.__gone = true; return r; }; });
  await page.getByTestId('v6-kit').getByRole('button', { name: 'mats' }).click(); await expect(page.getByTestId('v6-plan').getByText(before.title, { exact: true })).toHaveCount(0); await context.setOffline(true);
  await page.getByTestId('v6-bottombar').getByRole('button', { name: /Home/ }).click(); await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(page.getByText(new RegExp(`${before.title}|${before.stages[1].title}`))).toHaveCount(0); await expect(page.getByText(/marked present/)).toBeVisible();
  await page.evaluate(() => { (window as any).__gone = false; }); await context.setOffline(false); await expect(page.getByTestId('v6-today').getByText(new RegExp(`^(${offered.sessionTemplates.map(t => t.stages.find(x => x.kind === 'main')!.title).join('|')})$`))).toBeVisible();
});
test('the owner says "Not yet" while the coach has the plan open from before: "Yes" is refused, says so and shows the owner’s answer; only after that a clear yes counts (QA-DEF-13563)', async ({ page }) => {
  const data = week('gymnastics'); data.students.forEach(s => { s.age_years = 10; }); await open(page, { subject: 'gymnastics', data }); await toPlan(page); const card = page.getByTestId('v6-kit'), kept = () => page.evaluate(() => (window as any).__data.class_kit.map((k: any) => [k.item, k.have]));
  await expect(card.getByText('Some lessons need mats. Does this class have that?', { exact: true })).toBeVisible(); await page.evaluate(() => { (window as any).__data.class_kit = [{ batch_id: 'b1', item: 'mats', have: false }]; });
  await press(page, 'Yes, we have it'); await expect(page.getByText('This class changed meanwhile. Open it again and check.', { exact: true })).toBeVisible(); await expect(card.getByRole('button', { name: 'No mats', exact: true })).toBeVisible(); await expect(card.getByText(/^Some lessons need/)).toHaveCount(0); expect(await kept()).toEqual([['mats', false]]);
  await card.getByRole('button', { name: 'No mats', exact: true }).click(); await press(page, 'Yes, we have it'); await expect(card.getByRole('button', { name: 'mats', exact: true })).toBeVisible(); expect(await kept()).toEqual([['mats', true]]);
});
test('the owner says 3 to 5 while the coach has the plan open from before: "13 and over" is refused, says so and shows the owner’s answer; seen, it can be changed', async ({ page }) => {
  const data = week(); data.students.forEach(s => { s.age_years = null; }); await open(page, { data }); await toPlan(page); const card = page.getByTestId('v6-ages'), chip = (name: string) => card.getByRole('button', { name, exact: true }), kept = () => page.evaluate(() => (window as any).__data.class_ages.map((a: any) => a.band));
  await expect(chip('13 and over')).toBeVisible(); await page.evaluate(() => { (window as any).__data.class_ages = [{ batch_id: 'b1', band: '3-5' }]; });
  await chip('13 and over').click(); await expect(page.getByText('This class changed meanwhile. Open it again and check.', { exact: true })).toBeVisible(); await expect(card.locator('[aria-pressed=true]')).toHaveCount(1); await expect(chip('13 and over')).toHaveAttribute('aria-pressed', 'false'); expect(await kept()).toEqual(['3-5']);
  await chip('13 and over').click(); await expect(chip('13 and over')).toHaveAttribute('aria-pressed', 'true'); expect(await kept()).toEqual(['13+']);
});
// PostgREST says P0409 with 500; with 400 the app's own transport hands it on as 40001 (src/auth/requestBudget.ts). Both are the same refusal.
for (const [status, heard] of [[500, 'P0409'], [400, '40001']] as const) test(`refused as ${heard}, and then the line is lost: no screen shows the lesson with mats from the older answer`, async ({ page, context }) => {
  const data = hadBalance(week('gymnastics')); data.students.forEach(s => { s.age_years = 10; }); data.class_kit = [{ batch_id: 'b1', item: 'mats', have: true }]; const rolls = (await loadPack('gymnastics')).sessionTemplates.find(t => t.id === 'gy-rolls')!;
  data.session_plans = [{ id: 'p', session_id: 'mon1', status: 'approved', version: 1, source_plan_id: null, plan: { pack: 'gymnastics', curriculumVersion: 1, templateId: rolls.id, title: rolls.title, objective: rolls.objective, minutes: 60, stages: rolls.stages.map(s => ({ kind: s.kind, title: s.title, steps: s.steps, minutes: 15 })), materials: [], observe: [] } }];
  await open(page, { subject: 'gymnastics', data, now: at(DAY, '16:20') }); await expect(page.getByTestId('v6-today').getByText(rolls.stages[1].title, { exact: true })).toBeVisible(); await toPlan(page); await expect(page.getByTestId('v6-plan').getByText(rolls.title, { exact: true })).toBeVisible();
  await page.evaluate(status => { const w = window as any, inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => { const url = String(i?.url ?? i); if (url.includes('.supabase.co') && w.__gone) throw new TypeError('Failed to fetch'); if (!url.endsWith('/rpc/save_class_kit_checked')) return inner(i, o); w.__gone = true; return new Response(JSON.stringify({ code: 'P0409', message: 'This was answered meanwhile' }), { status, headers: { 'Content-Type': 'application/json' } }); }; }, status);
  await page.getByTestId('v6-kit').getByRole('button', { name: 'mats', exact: true }).click(); await expect(page.getByText('This class changed meanwhile. Open it again and check.', { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-plan').getByText(rolls.title, { exact: true })).toHaveCount(0); await context.setOffline(true);
  await page.getByTestId('v6-bottombar').getByRole('button', { name: /Home/ }).click(); await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(page.getByText(/marked present/)).toBeVisible(); await expect(page.getByText(new RegExp(`${rolls.title}|${rolls.stages[1].title}`))).toHaveCount(0);
});
test('the owner took the mats away while the coach’s plan says "mats": a tap is no way round it, and the same answer twice is no quarrel', async ({ page }) => {
  const data = week('gymnastics'); data.students.forEach(s => { s.age_years = 10; }); data.class_kit = [{ batch_id: 'b1', item: 'mats', have: true }]; await open(page, { subject: 'gymnastics', data }); await toPlan(page); const card = page.getByTestId('v6-kit');
  await page.evaluate(() => { (window as any).__data.class_kit[0].have = false; }); await card.getByRole('button', { name: 'mats', exact: true }).click(); await expect(card.getByRole('button', { name: 'No mats', exact: true })).toBeVisible(); await expect(page.getByText(/changed meanwhile/)).toHaveCount(0);
});
test('"no mats" after a month with rolls was approved: Plan and Roadmap say parents still see it, and confirming again gives them weeks that fit (QA-DEF-13539)', async ({ page }) => {
  const data = week('gymnastics'), pack = await loadPack('gymnastics'), old = fourWeeks(pack, { ageBand: '9-12', equipment: ['mats'] })!.weeks.map(w => w.theme), now = fourWeeks(pack, { ageBand: '9-12', lacks: ['mats'] })!.weeks.map(w => w.theme); expect(old).not.toEqual(now);
  data.students.forEach(s => { s.age_years = 10; }); data.class_kit = ['b1', 'b2', 'b3'].map(batch_id => ({ batch_id, item: 'mats', have: true })); data.batch_teaching_paths = ['b1', 'b2', 'b3'].map(batch_id => ({ batch_id, version: 1, created_at: '2026-12-01T00:00:00Z', stages: old.map(name => ({ name })) }));
  await open(page, { subject: 'gymnastics', data }); await toPlan(page); await expect(page.getByText('Parents still see earlier weeks')).toHaveCount(0); await page.getByTestId('v6-kit').getByRole('button', { name: 'mats' }).click(); await page.getByText('Parents still see earlier weeks', { exact: true }).click();
  const road = page.getByTestId('v6-roadmap'); await expect(road.getByText('The weeks parents see for Beginners no longer fit its ages or kit. Confirm the course again and they see these.', { exact: true })).toBeVisible(); await expect(road.getByText(now[0], { exact: true }).first()).toBeVisible();
  await press(page, 'Use this course'); await press(page, 'Approve and use it'); await expect.poll(async () => (await sent(page, 'publish_teaching_path_versioned')).map(a => [a.target_batch, a.new_stages.map((s: any) => s.name)])).toEqual([['b1', now]]);
});
test('older children than the course is written for: the plan says so, and still shows the oldest work (QA-DEF-13613)', async ({ page }) => {
  const data = week('phonetics'); data.students.forEach(s => { s.age_years = 14; }); await open(page, { subject: 'phonetics', data }); await toPlan(page);
  await expect(page.getByText('This course has no lesson for these ages yet. You can write your own.', { exact: true })).toBeVisible(); await expect(page.getByText('Theme', { exact: true })).toBeVisible(); await fits(page, 'plan', 390);
});
test('"Make it fit your style" shares the minutes of the class out differently (QA-DEF-13608)', async ({ browser }) => {
  const minutes = async (courseStyle?: string) => { const page = await browser.newPage(), data = week(); if (courseStyle) data.coach_persona = [{ prefs: { courseStyle } }]; await open(page, { data }); await toPlan(page); const got = await page.getByTestId('v6-plan').getByText(/^\d+′$/).allTextContents(); await page.close(); return got.map(x => parseInt(x, 10)); };
  const [plain, structured, exam] = [await minutes(), await minutes('structured'), await minutes('exam')]; for (const m of [plain, structured, exam]) expect(m.reduce((a, b) => a + b, 0)).toBe(60); expect(structured[1]).toBeGreaterThan(plain[1]); expect(exam[3]).toBeGreaterThan(plain[3]); expect([structured[0], exam[0]]).toEqual([plain[0], plain[0]]);
});
test('a class that has begun keeps its lesson, also when nobody tapped Start and a new answer opens other lessons', async ({ page }) => {
  const data = week('gymnastics'); data.students.forEach(s => { s.age_years = 10; }); await open(page, { subject: 'gymnastics', data, now: at(DAY, '16:20') }); await toPlan(page); const kept = async () => page.evaluate(() => (window as any).__data.session_plans.filter((p: any) => p.session_id === 'mon1').map((p: any) => p.plan.templateId));
  await expect.poll(async () => (await kept()).length).toBe(1); const [before] = await kept(); await press(page, 'Yes, we have it'); await expect(page.getByTestId('v6-kit').getByRole('button', { name: 'mats' })).toBeVisible(); expect(await kept()).toEqual([before]);
  const { whole } = await lesson('gymnastics'); await expect(page.getByText(whole.sessionTemplates.find(t => t.id === before)!.title, { exact: true })).toBeVisible();
});
test('an idea added before the course was approved stays in the plan, under the lesson of the course (QA-DEF-13557)', async ({ page }) => {
  const pack = await loadPack('drawing'), closing = pack.sessionTemplates.find(x => x.id === 'dr-bring-together')!, idea = pack.activities.find(a => a.ageBands.includes('6-8'))!, { plan } = await lesson('drawing'), data = week();
  data.session_plans = [{ id: 'p', session_id: 'mon1', status: 'approved', version: 1, updated_at: at('2026-12-19', '09:00'), source_plan_id: null, plan: { ...withIdea(buildPlan({ pack, templateId: closing.id, minutes: 60, batchId: 'b1', sessionId: 'mon1' }), idea, pack), own: 'Bring the blue rope' } }];
  await open(page, { data }); await toPlan(page); await expect(page.getByText(plan.title, { exact: true })).toBeVisible(); await expect(page.getByText(closing.title, { exact: true })).toHaveCount(0); await expect(page.getByText(`Try this: ${idea.title}`, { exact: false })).toBeVisible(); await expect(page.getByText('Bring the blue rope', { exact: true })).toBeVisible();
});
test('and it is still that lesson once the class has begun: Plan and Today say it, and it is saved in place of the old one (13616)', async ({ page }) => {
  const pack = await loadPack('drawing'), closing = pack.sessionTemplates.find(x => x.id === 'dr-bring-together')!, { plan } = await lesson('drawing'), data = week();
  data.session_plans = [{ id: 'p', session_id: 'mon1', status: 'approved', version: 1, updated_at: at('2026-12-19', '09:00'), source_plan_id: null, plan: { ...buildPlan({ pack, templateId: closing.id, minutes: 60, batchId: 'b1', sessionId: 'mon1' }), own: 'Bring the blue rope' } }];
  await open(page, { data, now: at(DAY, '16:20') }); await expect(page.getByTestId('v6-today').getByText(plan.stages[1].title, { exact: true })).toBeVisible(); await expect.poll(async () => (await sent(page, 'update_session_plan')).map(a => [a.plan.sessionId, a.plan.templateId, a.plan.own])).toEqual([['mon1', plan.templateId, 'Bring the blue rope']]);
  await toPlan(page); await expect(page.getByText(plan.title, { exact: true })).toBeVisible(); await expect(page.getByText(closing.title, { exact: true })).toHaveCount(0); await expect(page.getByText('Bring the blue rope', { exact: true })).toBeVisible(); expect(await sent(page, 'update_session_plan')).toHaveLength(1); expect(await sent(page, 'save_session_plan')).toEqual([]);
});
for (const why of ['the course file comes last', 'the first try finds no connection'] as const) published(`the lesson of a class that has begun is saved also when ${why} (QA-DEF-13736)`, async ({ page }) => {
  const pack = await loadPack('craft'), old = pack.sessionTemplates.at(-1)!, data = week(); data.batch_teaching_paths.forEach((p: any) => { p.created_at = at(DAY, '15:43'); }); let asked = 0;
  data.session_plans = [{ id: 'p', session_id: 'mon1', status: 'approved', version: 1, updated_at: at(DAY, '15:23'), source_plan_id: null, plan: { ...buildPlan({ pack, templateId: old.id, minutes: 60, batchId: 'b1', sessionId: 'mon1' }), own: 'Bring the blue rope' } }];
  // Craft is a file of its own, fetched when a class first needs it: here only after everything else has been read.
  let arrives = () => {}; const course = new Promise<void>(done => { arrives = done; }); await page.route(/packs\/craft|web\/craft-/, async route => { asked++; await course; await route.continue(); });
  await open(page, { subject: 'craft', data, now: at(DAY, '16:03') }); const kept = () => page.evaluate(() => (window as any).__data.session_plans.map((p: any) => [p.version, p.plan.templateId, p.plan.own])); await expect.poll(() => asked).toBeGreaterThan(0); await page.waitForTimeout(1500);
  if (why === 'the first try finds no connection') await page.evaluate(() => { const w = window as any, inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => { if (o?.method === 'PATCH' && String(i?.url ?? i).includes('/session_plans') && !w.__lost) { w.__lost = true; throw new TypeError('Failed to fetch'); } return inner(i, o); }; });
  arrives(); if (why === 'the first try finds no connection') { await expect.poll(() => page.evaluate(() => (window as any).__lost)).toBe(true); expect((await kept())[0][1]).toBe(old.id); await toClass(page); }
  await expect.poll(async () => (await kept())[0][1], { timeout: 8000 }).not.toBe(old.id); const [[version, , own]] = await kept(); expect([version, own]).toEqual([1, 'Bring the blue rope']);
});

// It opens with what was kept (V6.6-CHG-47).
const v6Lesson = async (v6: Page, subject: string) => { const { plan, idea, ages } = await lesson(subject); await v6.evaluate(({ plan, idea, ages }) => {
  const q = (s: string) => [...document.querySelectorAll<HTMLElement>(`#p1 ${s}`)], rows = q('.scr>.li'), chips = q('.scr .chip'); q('.hero h1')[0].textContent = plan.title; q('.hero .m')[0].textContent = `${plan.minutes} minutes · ages ${ages}`;
  plan.stages.forEach((s, i) => { rows[i].querySelector('.ic')!.textContent = `${s.minutes}′`; rows[i].querySelector('b')!.textContent = s.title; rows[i].querySelector('.m')!.textContent = s.steps.join(' '); }); chips[0].parentElement!.innerHTML = plan.materials.map(m => `<span class="chip">${m}</span>`).join(''); q('.scr button.c h3')[0].textContent = idea.title; }, { plan, idea, ages }); };
for (const [subject, key] of SUBJECTS) test(`the plan opens with what was kept, as V6 draws it, ${subject}`, async ({ page, browser }, info) => {
  const was = kept(subject); await open(page, { subject, data: was.data }); await toPlan(page); await expect(page.getByText('Remember for this class', { exact: true })).toBeVisible(); const v6 = await v6At(browser, 'plan', key, was.v6); await v6Lesson(v6, subject); await draftNotice(v6, subject, '.scr>.c:not(button)'); await same(page, v6, 'plan', info);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps with what was kept, ${size} text at ${width}`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, { subject: 'gymnastics', size, data: kept('gymnastics').data }); await toPlan(page); await fits(page, 'plan', width); });
test('a plan of the coach’s own words opens with what was kept too, and shows no activities', async ({ page }) => {
  const was = kept('drawing').data; was.session_plans = [{ id: 'p', session_id: 'mon1', status: 'approved', version: 1, plan: { pack: 'other', templateId: '', title: '', stages: [], materials: [], observe: [], own: 'We paint outside.' }, source_plan_id: null }]; await open(page, { data: was }); await toPlan(page);
  await expect(page.getByText('We paint outside.', { exact: true })).toBeVisible(); await expect(page.getByText('Start with a shorter explanation', { exact: true })).toBeVisible(); await fits(page, 'plan', 390);
});
for (const how of ['missing', 'fails', 'slow'] as const) test(`the plan opens although the memory ${how === 'missing' ? 'is not in the database yet' : how === 'fails' ? 'is refused' : 'is slow'}`, async ({ page }) => {
  await open(page, { data: kept('drawing').data }); await page.evaluate(h => { (window as any).__memory = h; }, how); await toPlan(page); await expect(page.getByText('Theme', { exact: true })).toBeVisible(); await expect(page.getByText('Remember for this class')).toHaveCount(0); await expect(page.getByTestId('v6-plan').getByTestId('v6-error')).toHaveCount(0);
});
