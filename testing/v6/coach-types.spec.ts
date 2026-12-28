// V6-PER-01 to 13: the 13 personas are lenses on one app. Each coach is known by their own facts only (V6-R-36), stands on the stage V6 starts them at, and Today is V6's to the point:
// the only thing that differs from the locked prototype is which of the library's words stand in V6's own places. Fictional data only.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import type { CoachTypeId } from '../../src/curriculum';
import { ENTRIES } from '../../src/library/coachTypes';
import { differences, measure, prototype } from './compare';
import { test as published } from './productionSite'; // where a course or its words are a file of their own

const PHONE_OWN = ['9:41', '▂▄▆ ᯤ ▮'], IST = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`).toISOString();
const LOOKS = { drawing: ['drawing', 'Ananya', 'F'], phonetics: ['phonetics', 'Neha', 'F'], gymnastics: ['gym', 'Arjun', 'M'], football: ['football', 'Rahul', 'M'] } as const;
const KIDS: Record<keyof typeof LOOKS, string[]> = { drawing: ['Aarav', 'Mira S', 'Mira K', 'Kabir', 'Diya', 'Rohan'], phonetics: ['Ishaan', 'Tara', 'Zoya', 'Ved', 'Anvi', 'Kiaan'], gymnastics: ['Rehan', 'Anika', 'Dev', 'Sana', 'Ira', 'Neil'], football: ['Veer', 'Arnav', 'Kabir', 'Jai', 'Aryan', 'Neel'] };
type Session = { id: string; batch_id: string; starts_at: string; ends_at: string; status: string; room: string; attendance_revision: number };
const on = (id: string, date: string, from = '16:00', to = '17:00', batch = 'b1', room = ''): Session => ({ id, batch_id: batch, starts_at: IST(date, from), ends_at: IST(date, to), status: 'scheduled', room, attendance_revision: date < '2026-12-23' ? 1 : 0 /* what took place has its attendance (QA-DEF-13618) */ });
// Wednesday 23 December 2026, as in today.spec.ts. What makes a type stands in the week after, so this week is the one V6 draws.
const WEEK = [on('w1', '2026-11-30'), on('w2', '2026-12-07'), on('w3', '2026-12-14'), on('mon', '2026-12-21'), on('tue', '2026-12-22'), on('wed', '2026-12-23'), on('fri', '2026-12-25'), on('fri2', '2026-12-25', '18:00', '19:00')];
type Who = { subject: keyof typeof LOOKS; stage: number; role?: 'coach' | 'admin'; sessions?: Session[]; batches?: string[]; prefs?: object; members?: string[]; /** The coach's own record cannot be read. */ unread?: boolean };

async function open(page: Page, who: Who) {
  const { stage, subject } = who, [, name, gender] = LOOKS[subject], classes = stage !== 2 && stage !== 4, students = ![2, 3, 6].includes(stage), kids = KIDS[subject].map((n, i) => ({ id: `k${i}`, name: n }));
  const data: Record<string, unknown[]> = {
    batches: classes ? (who.batches ?? ['Beginners']).map((n, i) => ({ id: `b${i + 1}`, name: n, archived_at: null })) : [], class_sessions: classes ? who.sessions ?? WEEK : [], students: students ? kids : [],
    enrolments: classes && students ? kids.map(k => ({ batch_id: 'b1', student_id: k.id, ends_on: null })) : [], batch_teaching_paths: stage >= 6 ? [{ batch_id: 'b1', created_at: IST('2026-12-21', '09:00') }] : [],
    voice_drafts: [], class_runs: [], observations: [], session_plans: [], attendance: stage === 9 ? kids.map(() => ({ session_id: 'wed' })) : [], coach_persona: [{ prefs: { ...(stage === 12 ? { lastSeenAt: IST('2026-11-01', '09:00') } : {}), ...who.prefs } }],
  };
  await page.clock.setFixedTime(new Date(IST('2026-12-23', stage === 9 ? '17:05' : '13:50')));
  await backend(page, { academy: true });
  await page.addInitScript(([data, coach, role, members, unread]) => {
    if (role) sessionStorage.setItem('__staff_role', role);
    const inner = window.fetch.bind(window);
    window.fetch = async (input: any, init?: any) => {
      const url = new URL(typeof input === 'string' ? input : input.url ?? String(input), location.origin), path = url.pathname;
      const reply = (body: unknown, extra: Record<string, string> = {}) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json', ...extra } });
      if (url.hostname.endsWith('.supabase.co')) {
        if (path.endsWith('/rpc/coach_persona_save')) { const body = JSON.parse(String(init?.body ?? '{}')); if ('declaredCoachType' in (body.patch ?? {})) { (window as any).__saved = body; (data.coach_persona[0] as any).prefs.coachType = body.patch.declaredCoachType; } return reply({}); }
        if (path.endsWith('/rpc/v6_academy_members')) return reply(members.map((r, i) => ({ name: `Fictional ${i}`, role: r, subject: '' })));
        if (path.endsWith('/rpc/staff_batch_list')) return reply(data.batches);
        if (/\/rpc\/(list_academy_link_requests|list_message_inbox|get_coach_parent_requests|v6_waiting_for_owner|v6_given_back)$/.test(path)) return reply([]);
        const table = path.split('/rest/v1/')[1];
        if (table === 'coach_persona' && unread) return new Response('{"message":"Injected fixture failure"}', { status: 500 });
        if (table === 'coach_profile') return reply({ gender: coach.gender, expertise: [coach.subject] });
        if (table === 'profiles') return reply({ display_name: coach.name });
        if (table === 'coach_look') return reply({ size_id: 'size:M' });
        if (table && table in data) { const rows = data[table], single = String(new Headers(init?.headers).get('accept')).includes('vnd.pgrst.object'); return reply(single ? rows[0] ?? null : rows, { 'content-range': `0-${Math.max(0, rows.length - 1)}/${rows.length}` }); }
      }
      return inner(input, init);
    };
  }, [data, { name, gender, subject }, who.role ?? '', who.members ?? ['owner'], !!who.unread] as const);
  await signIn(page);
  await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0);
  if (!who.sessions?.some(x => x.id === 'now')) await expect(page.getByText(name).first()).toBeVisible(); /* a running class names no one */ await expect(page.getByText('Your account is connected', { exact: false })).toHaveCount(0); await page.mouse.move(0, 0);
}
async function signIn(page: Page) {
  await page.goto('/'); await page.getByRole('button', { name: 'I already have an account', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}
/** The library's line for this type at this stage: what must be on the screen. */
const line = (type: CoachTypeId, stage: number) => ENTRIES[type].nextActions.find(l => l.tags?.stages?.includes(stage as never))!;
const V6_CARD: Record<number, [string, string]> = { 5: ['Pick a course for these classes', 'A ready-to-review plan that fits your style.'], 6: ['Add your first students', 'Your course is ready for them.'] };

/** Today beside V6 at this stage; `swap` holds the sample words that this coach's own data or library line replaces. */
async function same(page: Page, browser: Browser, who: Who, swap: [string, string][] = []) {
  // V6's theme is a sample; here stands that of the coach's own class. Which one is right is asked in today.spec.ts and tests/v6-theme.test.ts.
  const theme = who.stage === 2 ? null : (await page.getByText(/^Theme: /).textContent({ timeout: 5000 }).catch(() => null))?.replace('Theme: ', '');
  const v6 = await prototype(browser, 'today', { state: `S.exp='${LOOKS[who.subject][0]}';S.theme=0;S.pal=0;S.teach=null;setStage(${who.stage});${theme ? `EXP[S.exp].theme=${JSON.stringify(theme)};` : ''}` });
  await v6.evaluate(list => {
    document.querySelectorAll('#p1 .sim,#p1 .frb').forEach(e => e.remove()); document.querySelectorAll('#p1 .cdn').forEach(e => e.textContent = 'in 2 h 10 m 00 s');
    document.querySelectorAll<HTMLElement>('#p1 .c.road h3').forEach(e => { if (e.querySelector('br')) { e.textContent = 'Week 1 of 4\nis ready'; e.style.setProperty('white-space', 'pre-line', 'important'); } });
    const walk = document.createTreeWalker(document.querySelector('#p1')!, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) for (const [a, b] of list) if (n.textContent!.includes(a)) { n.textContent = n.textContent!.replace(a, b); break; }
  }, [...swap, ['Mon, 21 Dec 2026', 'Wed, 23 Dec 2026'], ['Mon, 4 – 5 PM', 'Wed, 4 – 5 PM'], ['0 students · choose a course', '0 students · course confirmed'], ['Sound adventures awaits', 'Sound adventures await']] as [string, string][]);
  // A card's edge may stand 1 point lower, as everywhere (README, What it allows). Under the soft light behind Record that point has another colour in each row, so here the light is left out on both sides; parts.spec.ts and the other screens compare it.
  await v6.addStyleTag({ content: '.nav .nrec:before{display:none!important}' }); await page.addStyleTag({ content: '[data-v6ring=glow]{display:none!important}' });
  expect(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-today]'), PHONE_OWN)).toEqual([]); await v6.close();
}
const own = (type: CoachTypeId, stage: number): [string, string][] => { const l = line(type, stage), [title, text] = V6_CARD[stage]; return [[title, l.title], [text, l.text]]; };
const says = async (page: Page, type: CoachTypeId, stage: number) => { const l = line(type, stage); await expect(page.getByText(l.title, { exact: true })).toBeVisible(); await expect(page.getByText(l.text, { exact: true })).toBeVisible(); };
/** The same coach at another stage, on a page of their own. */
async function later(browser: Browser, who: Who, look: (page: Page) => Promise<void>) { const page = await browser.newPage({ viewport: { width: 390, height: 812 } }); await open(page, who); await look(page); await page.close(); }
const picture = (page: Page, name: string) => (process.env.V6_TYPES_OUT ? page.screenshot({ path: `${process.env.V6_TYPES_OUT}/${name}.png` }) : undefined);
const NEXT_WEEK = ['2026-12-28', '2026-12-29']; // within seven days of the Wednesday

test('V6-PER-01 independent coach: the week first, in V6’s own words', async ({ page, browser }) => {
  const who: Who = { subject: 'drawing', stage: 2 }; await open(page, who); await picture(page, 'p1'); await same(page, browser, who); await says(page, 'independent', 2);
  await page.getByText('Tell us when you teach.', { exact: true }).click(); await expect(page.getByTestId('v6-today')).toHaveCount(0);
});
test('V6-PER-02 invited coach: classes already there, and nothing that only the academy may do', async ({ page, browser }) => {
  await open(page, { subject: 'phonetics', stage: 5, role: 'coach' }); await picture(page, 'p2'); await says(page, 'invited', 5); await expect(page.getByText('Wed, 4 – 5 PM', { exact: true })).toBeVisible();
  for (const words of ['Pick a course for these classes', 'Add Students', 'Add a Batch', 'Expand your classes']) await expect(page.getByText(words, { exact: true })).toHaveCount(0);
  await page.getByText(line('invited', 5).title, { exact: true }).click(); await expect(page.getByTestId('v6-today')).toHaveCount(0);
  await later(browser, { subject: 'phonetics', stage: 2, role: 'coach' }, async p => { await expect(p.getByText('No class is assigned to you yet. Your academy can add one.', { exact: true })).toBeVisible(); await expect(p.getByText('Tell us when you teach.', { exact: true })).toHaveCount(0); });
});
test('V6-PER-03 existing timetable: a week that came in by photo is matched to a course', async ({ page, browser }) => {
  const who: Who = { subject: 'drawing', stage: 5, prefs: { weekFrom: 'photo' } }; await open(page, who); await picture(page, 'p3'); await same(page, browser, who, own('existing_timetable', 5));
});
test('V6-PER-04 new, no students yet: V6’s Today for a first batch, then the first students', async ({ page, browser }) => {
  const who: Who = { subject: 'gymnastics', stage: 3 }; await open(page, who); await picture(page, 'p4'); await same(page, browser, who);
  await later(browser, { ...who, stage: 6 }, p => says(p, 'new_no_students', 6));
});
test('V6-PER-05 multi-batch coach: one clear next class, V6’s own band', async ({ page, browser }) => {
  const who: Who = { subject: 'drawing', stage: 7, batches: ['Beginners', 'Juniors', 'Seniors', 'Portfolio'], sessions: [...WEEK, ...[2, 3, 4].map(n => on(`x${n}`, NEXT_WEEK[0], `${14 + n}:00`, `${15 + n}:00`, `b${n}`))] };
  await open(page, who); await picture(page, 'p5'); await same(page, browser, who); await later(browser, { ...who, stage: 5 }, p => says(p, 'multi_batch', 5));
});
test('V6-PER-06 home tutor: few cards, a calm next step', async ({ page, browser }) => {
  const who: Who = { subject: 'phonetics', stage: 5, prefs: { teachingMode: 'at_home' } }; await open(page, who); await picture(page, 'p6'); await same(page, browser, who, own('home_tutor', 5));
});
test('V6-PER-07 part-time coach: only the teaching days', async ({ page, browser }) => {
  const who: Who = { subject: 'gymnastics', stage: 6, sessions: [on('s1', '2026-12-26', '10:00', '11:00'), on('s2', '2026-12-27', '10:00', '11:00')] }; await open(page, who); await picture(page, 'p7');
  await same(page, browser, who, [...own('part_time', 6), ['Mon, 4 – 5 PM', 'Sat, 10 – 11 AM'], ['in 2 h 10 m 00 s', 'in 68 h 10 m 00 s']]);
});
test('V6-PER-08 full-time coach: the business board leads what is ready', async ({ page, browser }) => {
  const who: Who = { subject: 'football', stage: 7, sessions: [...WEEK, ...NEXT_WEEK.map((d, i) => on(`f${i}`, d, '08:00', '16:00'))] }; await open(page, who); await picture(page, 'p8'); await same(page, browser, who);
  await later(browser, { ...who, stage: 9 }, p => expect(p.getByText(/^Review /).first()).toBeVisible());
});
test('V6-PER-09 academy owner: others teach here', async ({ page, browser }) => {
  const who: Who = { subject: 'phonetics', stage: 7, members: ['owner', 'coach'] }; await open(page, who); await picture(page, 'p9'); await same(page, browser, who);
  await page.getByText('Your coaching business at a glance', { exact: true }).click(); await expect(page.getByTestId('v6-today')).toHaveCount(0); await later(browser, { ...who, stage: 5 }, p => says(p, 'academy_owner', 5));
});
test('V6-PER-10 academy administrator: the register first, and its button opens the classes', async ({ page }) => {
  await open(page, { subject: 'gymnastics', stage: 9, role: 'admin' }); await picture(page, 'p10'); await says(page, 'academy_admin', 9); await expect(page.getByText('Attendance saved', { exact: true })).toBeVisible();
  await expect(page.getByText('Write feedback →', { exact: true })).toHaveCount(0); await page.getByText('Open →', { exact: true }).click(); await expect(page.getByTestId('v6-classes')).toBeVisible();
});
test('V6-PER-11 employed or assistant: their class and its attendance, and no Today of a coach', async ({ page }) => {
  await backend(page, { academy: false });
  await page.addInitScript(() => { const next = window.fetch.bind(window), soon = (h: number) => new Date(Date.now() + h * 3600_000).toISOString(); window.fetch = async (input, init) => {
    const name = new URL(String(input instanceof Request ? input.url : input), location.origin).pathname.split('/').pop()!, reply = (d: unknown) => new Response(JSON.stringify(d), { status: 200, headers: { 'Content-Type': 'application/json' } });
    if (name === 'assistant_my_access') return reply({ academy_id: 'a1', academy_name: 'Fictional Clay Studio', expires_at: '2099-01-15T00:00:00Z', batches: [{ id: 'b1', name: 'Beginners' }] });
    if (name === 'assistant_classes') return reply([{ id: 's1', batch_id: 'b1', batch_name: 'Beginners', starts_at: soon(1), ends_at: soon(2), room: '', status: 'scheduled', attendance_revision: 0 }]);
    return next(input, init); }; });
  await signIn(page); await expect(page.getByRole('button', { name: /^Open Beginners/ })).toBeVisible(); await picture(page, 'p11'); await expect(page.getByTestId('v6-today')).toHaveCount(0); await expect(page.getByTestId('v6-bottombar')).toHaveCount(0);
});
test('V6-PER-12 multi-location coach: several venues, V6’s own Today', async ({ page, browser }) => {
  const who: Who = { subject: 'football', stage: 7, sessions: [...WEEK.map(s => ({ ...s, room: 'Lake Park' })), on('x', NEXT_WEEK[0], '16:00', '17:00', 'b1', 'School ground')] };
  await open(page, who); await picture(page, 'p12'); await same(page, browser, who); await later(browser, { ...who, stage: 9 }, p => expect(p.getByText(/^Review /).first()).toBeVisible());
});
test('V6-PER-13 returning, inactive: a gentle way back, in V6’s own words', async ({ page, browser }) => {
  const who: Who = { subject: 'phonetics', stage: 12 }; await open(page, who); await picture(page, 'p13'); await same(page, browser, who); await says(page, 'returning', 12);
});
test('the coach’s own answer in Settings stands above what the app would guess', async ({ page }) => {
  await open(page, { subject: 'drawing', stage: 5, prefs: { coachType: 'home_tutor', weekFrom: 'photo' }, members: ['owner', 'coach'] }); await says(page, 'home_tutor', 5);
});
test('the coach’s own record cannot be read: no guess in its place, V6’s own words', async ({ page }) => {
  await open(page, { subject: 'drawing', stage: 5, members: ['owner', 'coach'], unread: true }); await expect(page.getByText(V6_CARD[5][0], { exact: true })).toBeVisible(); await expect(page.getByText(line('academy_owner', 5).title, { exact: true })).toHaveCount(0);
});
published('the words cannot be fetched: Today opens with V6’s own', async ({ page }) => {
  await page.route(/library\/coachTypes|coachTypes-/, r => r.abort()); await open(page, { subject: 'drawing', stage: 5, prefs: { teachingMode: 'at_home' } }); await expect(page.getByText(V6_CARD[5][0], { exact: true })).toBeVisible();
});
test('Settings and Menu name the type Today worked out, and the coach can correct it (V6-R-36)', async ({ page }) => {
  await open(page, { subject: 'gymnastics', stage: 6, sessions: [on('s1', '2026-12-26', '10:00', '11:00'), on('s2', '2026-12-27', '10:00', '11:00')] }); await says(page, 'part_time', 6);
  await page.getByRole('button', { name: 'Menu', exact: true }).click(); await expect(page.getByText('Part-time coach', { exact: true })).toBeVisible(); await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByRole('button', { name: 'Coach type: Part-time coach', exact: true }).click(); await expect(page.getByRole('radio', { name: 'Part-time coach', exact: true })).toBeChecked();
  const sent = page.waitForFunction(() => (window as any).__saved); await page.getByRole('radio', { name: 'Independent coach', exact: true }).click(); expect(await (await sent).jsonValue()).toEqual({ patch: { declaredCoachType: 'independent' } });
  await expect(page.getByRole('button', { name: 'Coach type: Independent coach', exact: true })).toBeVisible();
});
test('choosing the type that is already shown makes it the coach’s own answer (P297 on #830)', async ({ page }) => {
  await open(page, { subject: 'gymnastics', stage: 6, sessions: [on('s1', '2026-12-26', '10:00', '11:00'), on('s2', '2026-12-27', '10:00', '11:00')] });
  await page.getByRole('button', { name: 'Menu', exact: true }).click(); await page.getByRole('button', { name: /Settings/ }).click(); await page.getByRole('button', { name: 'Coach type: Part-time coach', exact: true }).click();
  const sent = page.waitForFunction(() => (window as any).__saved); await page.getByRole('radio', { name: 'Part-time coach', exact: true }).click(); expect(await (await sent).jsonValue()).toEqual({ patch: { declaredCoachType: 'part_time' } });
});
test('an administrator is offered no attendance on Today, and no day to teach on Classes (QA-DEF-13318)', async ({ page }) => {
  await open(page, { subject: 'drawing', stage: 7, role: 'admin', sessions: [...WEEK, on('now', '2026-12-23', '13:30', '14:30')] }); await expect(page.getByText('Quick note', { exact: false })).toBeVisible(); await expect(page.getByText(/Mark attendance/)).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Classes', exact: true }).click(); await page.getByRole('button', { name: /^Sat/ }).first().click();
  await expect(page.getByText('No class on Sat', { exact: false })).toBeVisible(); await expect(page.getByText('The academy’s owner adds the classes.', { exact: true })).toBeVisible(); await expect(page.getByText(/Want to teach/)).toHaveCount(0);
});

// QA-DEF-13415: the same words reach the other places V6 has for them; no card, button or picture is added.
test('Growth: the day’s idea for this type stands under the door it is about; the other doors keep V6’s words', async ({ page }) => {
  await open(page, { subject: 'phonetics', stage: 7, sessions: [on('s1', '2026-12-26', '10:00', '11:00'), on('s2', '2026-12-27', '10:00', '11:00')] }); const screen = page.getByTestId('v6-growth'), growth = async () => { await page.getByRole('button', { name: /^Growth/ }).click(); await expect(screen.getByRole('button', { name: /Marketing kit/ })).toBeVisible(); }; // the doors come once the day's idea is settled
  // The page waits a second for what the coach put aside and then keeps V6's words (the next test). A slow machine needs longer, so the answer (nothing put aside; one that fails is asked for again each time) is there before the visit that is looked at.
  await page.evaluate(() => { const w = window as any, inner = w.fetch; w.fetch = async (i: any, o: any) => { if (!String(i?.url ?? i).includes('coach_saved_items')) return inner(i, o); w.__ideasRead = true; return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } }); }; });
  await growth(); await expect.poll(() => page.evaluate(() => (window as any).__ideasRead === true)).toBe(true); await page.getByTestId('v6-bottombar').getByRole('button', { name: /Home/ }).click(); await expect(page.getByTestId('v6-today')).toBeVisible(); await growth();
  const ideas = ENTRIES.part_time.growthIdeas.map(l => `${l.title}. ${l.text}`), shown = await screen.innerText(), said = ideas.filter(x => shown.includes(x)); expect(said).toHaveLength(1);
  await expect(screen.getByText('Page, card, QR, WhatsApp, brochure, poster', { exact: true })).toBeVisible(); await expect(screen.getByText('Explore what your batches could look like', { exact: false })).toBeVisible();
});
for (const [type, sessions] of [['part_time', [on('s1', '2026-12-26', '10:00', '11:00'), on('s2', '2026-12-27', '10:00', '11:00')]], ['independent', WEEK]] as const) test(`Growth, ${type}: saved ideas that never answer keep no door waiting; V6’s words stand and stay (reviews P267 and P284 on #850)`, async ({ page }) => {
  await open(page, { subject: 'phonetics', stage: 7, sessions: [...sessions] });
  await page.evaluate(() => { const w = window as any, inner = w.fetch; w.fetch = (i: any, o: any) => (String(i?.url ?? i).includes('coach_saved_items') ? new Promise(done => { w.__answer = () => done(new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } })); }) : inner(i, o)); });
  await page.getByRole('button', { name: /^Growth/ }).click(); const screen = page.getByTestId('v6-growth'), words = 'Quick insights from your current schedule', none = async () => { for (const l of ENTRIES[type].growthIdeas) await expect(screen.getByText(`${l.title}. ${l.text}`, { exact: true })).toHaveCount(0); };
  await expect(screen.getByText(words, { exact: false })).toBeVisible({ timeout: 3000 }); await expect(screen.getByRole('button', { name: /Marketing kit/ })).toBeVisible(); await none();
  await page.evaluate(() => (window as any).__answer?.()); await page.waitForTimeout(500); await none(); await expect(screen.getByText(words, { exact: false })).toBeVisible();
});
test('an empty Students screen speaks to a part-time coach; V6’s button stays', async ({ page }) => {
  await open(page, { subject: 'drawing', stage: 6, sessions: [on('s1', '2026-12-26', '10:00', '11:00'), on('s2', '2026-12-27', '10:00', '11:00')] }); await page.getByTestId('v6-bottombar').getByRole('button', { name: /Students/ }).click();
  const l = ENTRIES.part_time.emptyStates.find(x => x.place === 'students')!; await expect(page.getByText(l.title, { exact: true })).toBeVisible(); await expect(page.getByText(l.text, { exact: true })).toBeVisible(); await page.getByRole('button', { name: 'Add students', exact: true }).click(); await expect(page.getByTestId('v6-addstudents')).toBeVisible();
});
