// V6-SCR-15, route `today`: V6-STG-02 to 12 compared with the locked prototype in all four subjects, and its behaviour.
// V6-R-03, 08, 15, 16, 17, 18, 19, 37; V6-ACT-41; V6-FIX-03, V6-FIX-11.
// The data is fictional and consistent: the prototype's samples are not (next class "Monday" while Monday is already taught),
// so only those sample words are rewritten in the prototype before it is measured. Places, sizes and colours are compared as they are.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { DRAFT_NOTICE_EN, loadPack } from '../../src/curriculum';
import { shownIn } from './picks';
import { activitiesOf } from '../../src/v6/classes/activities';
import { themeOf } from '../../src/v6/classes/picked';
import { createLibrary } from '../../src/library';
import { differences, measure, prototype } from './compare';
import { test as published } from './productionSite'; // where a course or its words are a file of their own

const PHONE_OWN = ['9:41', '▂▄▆ ᯤ ▮'];
const SUBJECTS = [['drawing', 'drawing', 'Ananya', 'F'], ['phonetics', 'phonetics', 'Neha', 'F'], ['gymnastics', 'gym', 'Arjun', 'M'], ['football', 'football', 'Rahul', 'M']] as const;
const KIDS: Record<string, string[]> = { drawing: ['Aarav', 'Mira S', 'Mira K', 'Kabir', 'Diya', 'Rohan'], phonetics: ['Ishaan', 'Tara', 'Zoya', 'Ved', 'Anvi', 'Kiaan'], gymnastics: ['Rehan', 'Anika', 'Dev', 'Sana', 'Ira', 'Neil'], football: ['Veer', 'Arnav', 'Kabir', 'Jai', 'Aryan', 'Neel'] };
const at = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`).toISOString();
const session = (id: string, date: string, from = '16:00', to = '17:00') => ({ id, batch_id: 'b1', starts_at: at(date, from), ends_at: at(date, to), status: 'scheduled', attendance_revision: date < '2026-12-23' ? 1 : 0 /* what took place has its attendance (QA-DEF-13618) */ });
// Wednesday 23 December 2026. Three earlier weeks, Monday and Tuesday taught, three classes still to come.
const SESSIONS = [session('w1', '2026-11-30'), session('w2', '2026-12-07'), session('w3', '2026-12-14'), session('mon', '2026-12-21'), session('tue', '2026-12-22'), session('wed', '2026-12-23'), session('fri', '2026-12-25'), session('fri2', '2026-12-25', '18:00', '19:00')];
const NOW: Record<number, string> = { 8: '16:20', 9: '17:05' };

type Data = Record<string, unknown[]>;
function dataFor(stage: number, subject: string): Data {
  const classes = stage !== 2 && stage !== 4, students = stage !== 2 && stage !== 3 && stage !== 6, kids = KIDS[subject].map((name, i) => ({ id: `k${i}`, name }));
  return {
    batches: classes ? [{ id: 'b1', name: 'Beginners', archived_at: null }] : [],
    class_sessions: classes ? SESSIONS : [],
    students: students ? kids : [],
    enrolments: classes && students ? kids.map(k => ({ batch_id: 'b1', student_id: k.id, ends_on: null })) : [],
    batch_teaching_paths: stage >= 6 ? [{ batch_id: 'b1', created_at: at('2026-12-21', '09:00') }] : [],
    voice_drafts: stage === 10 ? [{ id: 'd1', voice_notes: { batch_id: 'b1' }, voice_draft_items: [
      { id: 'i1', student_id: null, text: 'Today the group worked well together.', status: 'pending', scope: 'batch', name_unclear: false, flag_category: null },
      { id: 'i2', student_id: 'k1', text: 'Showed real focus today.', status: 'pending', scope: 'student', name_unclear: false, flag_category: null }] }] : [],
    class_runs: [], observations: [], session_plans: [],
    attendance: stage === 9 ? kids.map(() => ({ session_id: 'wed' })) : [],
    coach_persona: [{ prefs: stage === 11 ? { lastSeenAt: at('2026-12-14', '09:00') } : stage === 12 ? { lastSeenAt: at('2026-11-01', '09:00') } : {} }],
  };
}

async function open(page: Page, stage: number, subject: string, name: string, gender: string, size = 'M') {
  await page.clock.setFixedTime(new Date(at('2026-12-23', NOW[stage] ?? '13:50')));
  await backend(page, { academy: true });
  await page.addInitScript(([data, coach, textSize]) => {
    (window as any).__rpc = [];
    const inner = window.fetch.bind(window);
    window.fetch = async (input: any, init?: any) => {
      const url = new URL(typeof input === 'string' ? input : input.url ?? String(input), location.origin), path = url.pathname;
      const reply = (body: unknown, extra: Record<string, string> = {}) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json', ...extra } });
      if (url.hostname.endsWith('.supabase.co')) {
        if (/\/rpc\/(end_class|coach_persona_save)$/.test(path)) { (window as any).__rpc.push(path.split('/').pop()); if (path.endsWith('end_class')) (data as any).class_runs.push({ session_id: 'wed', started_at: new Date().toISOString(), ended_at: new Date().toISOString() }); return reply({}); }
        if (path.endsWith('/rpc/class_teaching') && (window as any).__failTeaching) return new Response(JSON.stringify({ code: '57014', message: 'canceling statement due to statement timeout' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        if (path.endsWith('/rpc/get_my_coach_page')) return reply({ eligible: true, status: 'off', token: null, values: {}, removed: [] });
        if (/\/rpc\/(list_academy_link_requests|list_message_inbox|get_coach_parent_requests|v6_waiting_for_owner|v6_given_back)$/.test(path)) return reply([]); // nobody asks or wrote: the bell follows only what this stage holds
        const table = path.split('/rest/v1/')[1];
        if (table === 'coach_profile') return reply({ gender: coach.gender, expertise: [coach.subject] });
        if (table === 'profiles') return reply({ display_name: coach.name });
        if (table === 'coach_look') return reply({ size_id: `size:${textSize}` });
        if (table && table in (data as object)) {
          const rows = (data as Record<string, unknown[]>)[table], single = String(new Headers(init?.headers).get('accept')).includes('vnd.pgrst.object');
          return reply(single ? rows[0] ?? null : rows, { 'content-range': `0-${Math.max(0, rows.length - 1)}/${rows.length}` });
        }
      }
      return inner(input, init);
    };
  }, [dataFor(stage, subject), { name, gender, subject }, size] as const);
  await page.goto('/');
  await page.getByRole('button', { name: 'I already have an account', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByTestId('v6-today')).toBeVisible();
  await expect(page.getByTestId('v6-loading')).toHaveCount(0);
  if (stage !== 8 && stage !== 10) await expect(page.getByText(name).first()).toBeVisible(); // those two stages name no one
  await expect(page.getByText('Your account is connected', { exact: false })).toHaveCount(0); // the sign-in message has gone
  await page.mouse.move(0, 0);
}

const PART = (kind: string) => createLibrary({ subject: 'drawing', subjectName: 'Drawing' }).text(`today.part-${kind}` as never);
/** The prototype at `stage`, with only its sample words replaced by what this data makes true. */
async function v6At(browser: Browser, stage: number, subject: string, key: string) {
  await loadPack(subject as never); // so the expected words are the subject's own course, never the general one
  // What the app teaches in that class, from the rows it reads.
  const D = dataFor(stage, subject) as Record<string, any[]>, shown = (id: string) => shownIn({ timezone: 'Asia/Kolkata', batches: D.batches, students: D.students, enrolments: D.enrolments, sessions: D.class_sessions, started: Object.fromEntries(D.batch_teaching_paths.map(p => [p.batch_id, p.created_at])) } as never, subject, D.class_sessions.find(s => s.id === id), '00000000-0000-0000-0000-000000000001', new Date(at('2026-12-23', NOW[stage] ?? '13:50')));
  const live = stage === 8 ? await shown('wed') : null, next = [2, 4].includes(stage) ? null : await shown(stage < 8 || stage > 9 ? 'wed' : 'fri'), theme = next?.facts.way && themeOf(next.pack, next.facts); // V6's four activities and its theme are samples: here stand those of this class
  const v6 = await prototype(browser, 'today', { state: `S.exp='${key}';S.theme=0;S.pal=0;S.teach=null;setStage(${stage});S.hist=false;S.att={${stage === 9 ? "k:'p'" : ''}};${live ? `AC[S.exp]=${JSON.stringify(activitiesOf(live.plan, live.pack).map(a => [a.name, PART(a.kind), a.minutes, []]))};` : ''}${theme ? `EXP[S.exp].theme=${JSON.stringify(theme)};` : ''}` });
  const swap: [string, string][] = [['Mon, 21 Dec 2026', 'Wed, 23 Dec 2026'], ['Mon, 4 – 5 PM', 'Wed, 4 – 5 PM'], ['Mon, 21 Dec', 'Wed, 23 Dec']];
  await v6.evaluate(() => { document.querySelectorAll('#p1 .sim,#p1 .frb').forEach(e => e.remove()); // One run of words each, as the app draws them.
    document.querySelectorAll('#p1 .cdn').forEach(e => e.textContent = 'in 2 h 10 m 00 s');
    document.querySelectorAll<HTMLElement>('#p1 .c.road h3').forEach(e => { if (e.querySelector('br')) { e.textContent = 'Week 1 of 4\nis ready'; e.style.setProperty('white-space', 'pre-line', 'important'); } }); });
  if (stage === 6) swap.push(['0 students · choose a course', '0 students · course confirmed']); // V6-FIX-03
  if (subject === 'phonetics') swap.push(['Sound adventures awaits', 'Sound adventures await']); // the library's correction (06-CONTENT-LIBRARY section 5)
  if (stage === 9) {
    const plan = (await shown('fri')).plan!; // next class is Friday
    await v6.evaluate(words => { const c = [...document.querySelectorAll('#p1 button.c')].find(x => x.textContent!.includes('Plan is ready'))!; c.querySelector('.eb')!.textContent = 'Next class'; c.querySelector('h3')!.textContent = words; }, `Fri, 4 – 5 PM · ${plan.title}`);
  }
  if (stage === 10) await v6.evaluate(second => {
    const rows = [...document.querySelectorAll('#p1 .li')];
    rows[0].querySelector('.m')!.textContent = 'Today the group worked well together.';
    rows[1].querySelector('b')!.textContent = second; rows[1].querySelector('.m')!.textContent = 'Showed real focus today.';
  }, KIDS[subject][1]);
  if (stage === 11) await v6.evaluate(idea => {
    // Nothing records that a page answered a parent, so that line is not claimed.
    const rows = [...document.querySelectorAll('#p1 .li')]; rows[1].remove(); rows[2].querySelector('.m')!.textContent = idea;
  }, (await shown('wed')).idea!.title);
  if (['gymnastics', 'football'].includes(subject) && [8, 9, 11].includes(stage)) await v6.evaluate(([stage, words]) => { // the founder's notice of 16 Dec, wherever a sport lesson or idea is named
    const cards = [...document.querySelectorAll('#p1 .scr>.c')], at = stage === 8 ? cards.pop()! : stage === 9 ? cards.find(x => x.textContent!.includes('Plan is ready'))! : cards.find(x => x.querySelector('.li'))!; at.insertAdjacentHTML('afterend', `<div class="banner">${words}</div>`);
  }, [stage, DRAFT_NOTICE_EN] as const);
  await v6.evaluate(list => { const walk = document.createTreeWalker(document.querySelector('#p1')!, NodeFilter.SHOW_TEXT); for (let n = walk.nextNode(); n; n = walk.nextNode()) for (const [a, b] of list) if (n.textContent!.includes(a)) n.textContent = n.textContent!.replace(a, b); }, swap);
  return v6;
}

for (const [subject, key, name, gender] of SUBJECTS) for (const stage of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
  test(`stage ${stage} matches V6, ${subject}`, async ({ page, browser }, info) => {
    await open(page, stage, subject, name, gender);
    const v6 = await v6At(browser, stage, subject, key);
    await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
    expect(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-today]'), PHONE_OWN)).toEqual([]);
  });
}

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
test('unfinished setup says to tell us when you teach, with one next step', async ({ page }) => {
  await open(page, 2, 'drawing', 'Ananya', 'F');
  await expect(page.getByText('Tell us when you teach.', { exact: true })).toBeVisible();
  await expect(page.getByText('Let’s set up your week', { exact: true })).toBeVisible();
});
for (const role of ['coach', 'admin']) test(`${role}: no card asks for a course only the owner may choose (QA-DEF-13413)`, async ({ page }) => {
  await page.addInitScript(r => sessionStorage.setItem('__staff_role', r), role); await open(page, 5, 'drawing', 'Ananya', 'F');
  await expect(page.getByText('Pick a course for these classes', { exact: true })).toHaveCount(0); await expect(page.getByText(/choose a course/)).toHaveCount(0); await expect(page.getByText('6 students', { exact: true })).toBeVisible();
});
test('the next-class clock ticks and the whole band opens the plan (V6-R-17)', async ({ page }) => {
  await open(page, 7, 'drawing', 'Ananya', 'F');
  await page.clock.setFixedTime(new Date(at('2026-12-23', '13:51')));
  await expect(page.getByText('in 2 h 09 m 00 s', { exact: true })).toBeVisible();
  await button(page, /^Next class, .*open plan$/).click();
  await expect(page.getByTestId('v6-today')).toHaveCount(0);
});
published('football, course file missing: Today opens at once, names no general lesson, and the plan comes with Try again', async ({ page }) => {
  await page.route(/packs\/football|web\/football-/, r => r.abort()); await open(page, 8, 'football', 'Rahul', 'M');
  await expect(button(page, 'End class')).toBeVisible(); await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(page.getByText(/Explore and practise/)).toHaveCount(0);
  await page.unroute(/packs\/football|web\/football-/); await button(page, 'Try again').click(); await expect(page.getByText('Tap to peek while you teach', { exact: false })).toBeVisible(); await expect(page.getByTestId('v6-error')).toHaveCount(0);
});
test('End class moves Today from in progress to completed (V6-ACT-41)', async ({ page }) => {
  await open(page, 8, 'drawing', 'Ananya', 'F');
  await button(page, 'End class').click();
  await expect(page.getByText('Share how it went', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as any).__rpc)).toContain('end_class');
});
for (const width of [320, 430]) test(`nothing runs off a ${width}-wide phone, in any stage`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 });
  await open(page, 7, 'football', 'Rahul', 'M');
  const wide = await page.evaluate(w => [...document.querySelectorAll('[data-testid=v6-today] *')].filter(e => !e.closest('[data-testid=v6-weeks]') && e.children.length === 0 && (e.textContent ?? '').trim() && e.getBoundingClientRect().right > w + 1 && !getComputedStyle(e.closest('[style]') ?? e).overflowX.includes('auto')).map(e => e.textContent), width);
  // The rail is swiped sideways; its cards are the only words that may start beyond the edge.
  expect(wide.filter(t => !/glance|observations|simulator|Marketing|Try this out|4-week|📊|🗓|🚀|🪪|💡|🎯/.test(t ?? ''))).toEqual([]);
});
for (const [size, width] of [['L', 390], ['M', 320], ['M', 360]] as const) test(`${size} text on a ${width}-wide phone: no word is cut or laid over another in the hero and doors`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 });
  await open(page, 7, 'gymnastics', 'Arjun', 'M', size);
  const measured = await measure(page, '[data-testid=v6-today]');
  expect(measured.find(i => i.text === 'Your week')!.size).toBe(13); // one size since V6.5 (V6-R-72), also for a coach who had chosen Large
  const words = measured.filter(i => i.kind === 'text' && /^(Your week|Record Feedback|Explore Class Activities|Try this today|Schedule|Ideas|Growth|Add Students|Add a Batch)$/.test(i.text));
  for (const a of words) {
    expect(a.x + a.w, a.text).toBeLessThanOrEqual(width + 1);
    for (const b of words) if (a !== b) expect(a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1, `${a.text} over ${b.text}`).toBe(false);
  }
});
test('with reduced motion the first week picture stays (V6-R-08)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 7, 'drawing', 'Ananya', 'F');
  const shown = () => page.evaluate(() => [...document.querySelectorAll('[data-testid=v6-weeks] > *')].map(e => getComputedStyle(e).opacity).join());
  await expect(page.locator('[data-testid=v6-weeks] > *')).toHaveCount(4);
  await expect.poll(shown).toBe('1,0,0,0'); // the first picture, and it stays past the 3 seconds a picture is shown
  await page.waitForTimeout(3500); expect(await shown()).toBe('1,0,0,0');
});

test('welcome back: no idea is named while what was said about kit and ages could not be read (review of #842)', async ({ page }) => {
  const idea = page.getByText('A new idea for your next class', { exact: true }), safe = page.getByText('Everything is safe', { exact: true });
  await open(page, 11, 'drawing', 'Meera', 'F'); await expect(idea).toBeVisible();
  await page.addInitScript(() => { (window as any).__failTeaching = true; }); await page.reload(); await expect(safe).toBeVisible(); await page.waitForTimeout(1500); await expect(idea).toHaveCount(0);
});
