// Lane W4: a fictional coach on Monday 21 December 2026 with V6's own week (three classes on Mon, Wed and Fri), and the prototype beside it.
// The lessons come from the course packs, as on Today, so only V6's sample lesson words are rewritten before measuring; places, sizes and colours are compared as they are.
import { expect, type Browser, type Page, type TestInfo } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { DRAFT_NOTICE_EN, safeCourse } from '../../src/curriculum';
import { shownIn } from './picks';
import { klass, line } from './memoryRows';
import { differences, measure, prototype, type Item } from './compare';

export const SUBJECTS = [['drawing', 'drawing', 'Ananya', 'F'], ['phonetics', 'phonetics', 'Neha', 'F'], ['gymnastics', 'gym', 'Arjun', 'M'], ['football', 'football', 'Rahul', 'M']] as const;
export const KIDS: Record<string, string[]> = { drawing: ['Aarav', 'Mira S', 'Mira K', 'Kabir', 'Diya', 'Rohan'], phonetics: ['Ishaan', 'Tara', 'Zoya', 'Ved', 'Anvi', 'Kiaan'], gymnastics: ['Rehan', 'Anika', 'Dev', 'Sana', 'Ira', 'Neil'], football: ['Veer', 'Arnav', 'Kabir', 'Jai', 'Aryan', 'Neel'] };
const PLACE: Record<string, string> = { drawing: 'Indiranagar, Bengaluru', phonetics: 'Neha’s home studio, Pune', gymnastics: 'Sports hall, Koramangala', football: 'Navi Mumbai · Indoor and outdoor' };
export const PHONE_OWN = ['9:41', '▂▄▆ ᯤ ▮'];
export const COACH = '00000000-0000-0000-0000-000000000001', DAY = '2026-12-21';
export const at = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`).toISOString();
export type Data = Record<string, any[]>;
const NAMES = ['Beginners', 'Intermediate', 'Advanced'];
/** Session ids read as day and class: mon1 is Monday, Beginners. */
export function week(subject = 'drawing'): Data {
  const kids = KIDS[subject].map((name, i) => ({ id: `k${i}`, name, age_years: 6, archived_at: null }));
  const days = [['mon', '2026-12-21'], ['wed', '2026-12-23'], ['fri', '2026-12-25']] as const;
  return {
    batches: NAMES.map((name, i) => ({ id: `b${i + 1}`, name, room: '', monthly_fee_paise: 0, archived_at: null })),
    class_sessions: days.flatMap(([d, date]) => NAMES.map((_, i) => ({ id: `${d}${i + 1}`, batch_id: `b${i + 1}`, starts_at: at(date, `${16 + i}:00`), ends_at: at(date, `${17 + i}:00`), room: PLACE[subject], status: 'scheduled', attendance_revision: 0, cancel_reason: null, notice_state: 'none' }))),
    students: kids, enrolments: NAMES.flatMap((_, b) => kids.map((k, i) => ({ id: `e${b}${i}`, batch_id: `b${b + 1}`, student_id: k.id, starts_on: '2026-01-01', ends_on: null }))),
    enrolment_pauses: [], academy_staff: [], class_runs: [], batch_teaching_paths: NAMES.map((_, i) => ({ batch_id: `b${i + 1}`, created_at: at('2026-12-20', '09:00') })), coach_persona: [{ prefs: {} }], voice_drafts: [], observations: [], attendance: [], session_plans: [], student_safety_notes: [], coach_saved_items: [],
    class_kit: [], // the kit every class of a subject has is the course's own to say
  };
}
export type Open = { subject?: string; size?: string; data?: Data; now?: string; /** Names of functions the database refuses, with the code. */ refuse?: Record<string, string>; role?: string };
export type Call = { name: string; args: any };
export async function open(page: Page, { subject = 'drawing', size = 'M', data = week(subject), now = at(DAY, '13:50'), refuse = {}, role }: Open = {}) {
  const [, , name, gender] = SUBJECTS.find(s => s[0] === subject) ?? SUBJECTS[0];
  await page.clock.setFixedTime(new Date(now));
  if (role) await page.addInitScript(r => sessionStorage.setItem('__staff_role', r), role);
  await backend(page, { academy: true });
  await page.addInitScript(([data, coach, textSize, refuse]) => {
    const w = window as any; w.__rpc = []; w.__data = data; w.__refuse = refuse;
    const inner = window.fetch.bind(window);
    window.fetch = async (input: any, init?: any) => {
      const url = new URL(typeof input === 'string' ? input : input.url ?? String(input), location.origin), path = url.pathname;
      const reply = (body: unknown, status = 200, extra: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...extra } });
      if (!url.hostname.endsWith('.supabase.co')) return inner(input, init);
      const rpc = path.split('/rest/v1/rpc/')[1], args = init?.body && typeof init.body === 'string' ? JSON.parse(init.body) : {}, D = w.__data, row = (id: string) => D.class_sessions.find((s: any) => s.id === id);
      if (rpc && /^(cancel_class|move_class|mark_class_notice_sent|send_batch_announcement|tell_class_families|start_class|end_class|save_class_attendance_checked|correct_class_attendance|coach_saved_item_mark|save_course_style|publish_teaching_path_versioned|save_class_session|coach_persona_save|staff_batch_list|save_class_kit_checked|save_class_ages_checked|student_safety_flags|save_student_profile|v6_child_spellings|v6_ordinary_words|v6_words_to_ask)$/.test(rpc)) {
        // One step for a message about a class and its mark (202612251800). Written down as the two it stands for, so a test reads what families got and what was marked. `__twoSteps`: a database without it.
        if (rpc === 'tell_class_families') { if (w.__twoSteps) return reply({ code: 'PGRST202', message: 'Could not find the function' }, 404); const c = row(args.target_session), said = w.__said ??= [], duplicate = said.some((m: any) => m.key === args.key_in), recipients = w.__connected ?? 6, same = c.status === args.became && Date.parse(c.starts_at) === Date.parse(args.begins), told = same && recipients > 0, no = w.__refuse.send_batch_announcement;
          if (same && !duplicate && c.notice_state === 'sent') return reply([{ duplicate: true, recipients: null, told: true }]); // another message has told them
          w.__rpc.push({ name: 'send_batch_announcement', args: { target_batch: c.batch_id, message: args.message, key_in: args.key_in } }); if (no) return reply({ code: no.split(' ')[0], message: no.split(' ').slice(1).join(' ') || 'refused' }, 400); if (!same && !duplicate) return reply({ code: 'P0409', message: 'This class changed meanwhile' }, 400);
          if (!duplicate) said.push({ key: args.key_in, message: args.message }); if (told) { w.__rpc.push({ name: 'mark_class_notice_sent', args: { target_session: c.id } }); if (c.notice_state === 'not_sent') c.notice_state = 'sent'; } return reply([{ duplicate, recipients: w.__blind ? null : recipients, told }]); } // `__blind`: how many have it is not known
        if (rpc === 'v6_child_spellings') { if (w.__spelt === 'fails') return reply({ code: '57014', message: 'canceling statement due to statement timeout' }, 500); if (w.__spelt === 'slow') await new Promise(done => { w.__answer = () => { w.__spelt = { scripts: ['devanagari'], said: [] }; done(null); }; }); return reply(w.__spelt ?? { scripts: [], said: [] }); } // `__spelt`: what the coach has said; 'slow': no answer until `__answer()`
        w.__rpc.push({ name: rpc, args });
        if (w.__refuse[rpc]) return reply({ code: w.__refuse[rpc].split(' ')[0], message: w.__refuse[rpc].split(' ').slice(1).join(' ') || 'refused' }, 400);
        if (rpc === 'v6_ordinary_words') { for (const k of Object.keys(w.__refuse)) if (/may be a child's name/.test(w.__refuse[k])) delete w.__refuse[k]; return reply(null); }
        if (rpc === 'v6_words_to_ask') return reply(w.__words === undefined ? ['devoted'] : w.__words);
        const s = row(args.target_session);
        if (rpc === 'cancel_class' && s.status === 'cancelled') return reply({ code: '22023', message: 'This class is already cancelled' }, 400);
        if (rpc === 'cancel_class') Object.assign(s, { status: 'cancelled', cancel_reason: args.reason, notice_state: 'not_sent' });
        if (rpc === 'move_class') Object.assign(s, { starts_at: args.begins_at, ends_at: args.finishes_at, notice_state: 'not_sent' });
        if (rpc === 'mark_class_notice_sent') s.notice_state = 'sent';
        if (rpc === 'save_class_session') { if (s) Object.assign(s, { status: args.class_status, notice_state: s.status === 'cancelled' && s.notice_state === 'sent' ? 'not_sent' : 'none' }); /* told that it was cancelled: 202612251600 */ else D.class_sessions.push({ id: args.target_session, batch_id: args.target_batch, starts_at: args.begins_at, ends_at: args.finishes_at, room: args.class_room, status: args.class_status, attendance_revision: 0, notice_state: 'none' }); }
        if (rpc === 'start_class') D.class_runs.push({ session_id: args.target_session, started_at: new Date().toISOString(), ended_at: null });
        // As strict as the database: a stale revision, a saved mark changed without a reason and a correction that changes nothing are refused.
        const has = (id: string) => D.attendance.find((m: any) => m.session_id === args.target_session && m.student_id === id)?.status, no = (code: string) => reply({ code, message: 'refused' }, 400);
        if (/attendance/.test(rpc) && args.expected_revision !== s.attendance_revision) return no('40001');
        if (rpc === 'save_class_attendance_checked' && s.attendance_revision && (args.marks.every((m: any) => has(m.student_id) === m.status) || args.marks.some((m: any) => has(m.student_id) && has(m.student_id) !== m.status))) return no('22023');
        if (rpc === 'correct_class_attendance' && (!args.changes.length || args.changes.some((c: any) => !has(c.student_id) || has(c.student_id) === c.status))) return no('22023');
        if (rpc === 'save_class_attendance_checked') { D.attendance = [...D.attendance.filter((m: any) => m.session_id !== args.target_session), ...args.marks.map((m: any) => ({ ...m, session_id: args.target_session }))]; return reply(++s.attendance_revision); }
        if (rpc === 'correct_class_attendance') { for (const c of args.changes) D.attendance.find((m: any) => m.session_id === args.target_session && m.student_id === c.student_id).status = c.status; return reply(++s.attendance_revision); }
        if (rpc === 'save_course_style') D.coach_persona[0].prefs.courseStyle = args.style;
        if (rpc === 'publish_teaching_path_versioned') { D.batch_teaching_paths.push({ batch_id: args.target_batch, created_at: new Date().toISOString(), version: 1 + Math.max(0, ...D.batch_teaching_paths.filter((p: any) => p.batch_id === args.target_batch).map((p: any) => p.version ?? 0)), stages: args.new_stages }); return reply(1); }
        if (rpc === 'save_class_kit_checked' && args.items.some((x: string) => { const now = D.class_kit.find((k: any) => k.batch_id === args.target_batch && k.item === x.toLowerCase())?.have ?? null; return now !== args.seen_in && now !== args.have_in; })) return no('P0409');
        if (rpc === 'save_class_kit_checked') for (const item of args.items.map((x: string) => x.toLowerCase())) D.class_kit = [...D.class_kit.filter((k: any) => k.batch_id !== args.target_batch || k.item !== item), { batch_id: args.target_batch, item, have: args.have_in }];
        if (rpc === 'save_class_ages_checked') { const now = (D.class_ages ?? []).find((a: any) => a.batch_id === args.target_batch)?.band ?? null; if (now !== args.seen_band && now !== args.new_band) return no('P0409'); }
        if (rpc === 'save_class_ages_checked') D.class_ages = [...(D.class_ages ?? []).filter((a: any) => a.batch_id !== args.target_batch), { batch_id: args.target_batch, band: args.new_band }];
        if (rpc === 'coach_saved_item_mark') { const was = D.coach_saved_items.find((x: any) => x.item_id === args.item); D.coach_saved_items = [...D.coach_saved_items.filter((x: any) => x !== was), { item_id: args.item, state: args.new_state, state_on: args.on_date, saved_on: args.new_state === 'saved' ? args.on_date : null, times_aside: args.new_state === 'saved' ? 0 : (was?.times_aside ?? 0) + (args.new_state === 'not_relevant' && !(was?.state === 'not_relevant' && was.state_on === args.on_date) ? 1 : 0) /* once a day, as the database counts */ }]; }
        if (rpc === 'staff_batch_list') return reply(D.batches);
        if (rpc === 'student_safety_flags') return reply([]);
        // One message for one key, as in the database: `__said` is what families have.
        if (rpc === 'send_batch_announcement') { const said = w.__said ??= [], duplicate = said.some((m: any) => m.key === args.key_in); if (!duplicate) said.push({ key: args.key_in, message: args.message }); return reply([{ announcement_id: 'a', duplicate, recipients: w.__connected ?? 6 }]); } // __connected: how many of the six children have a parent in the app
        return reply(null);
      }
      // What was kept of a class (V6.6). `__memory`: 'missing' is a server without its tables, 'fails' one that breaks, 'slow' one that does not answer until `__remember()`.
      if (rpc === 'class_memory') { if (w.__memory === 'missing') return reply({ code: 'PGRST202', message: 'Could not find the function' }, 404); if (w.__memory === 'fails') return reply({ code: '57014', message: 'canceling statement due to statement timeout' }, 500); if (w.__memory === 'slow') await new Promise(done => { w.__remember = () => { w.__memory = ''; done(null); }; });
        return reply((D.class_memory ?? []).filter((r: any) => (!args.p_batch || r.batch_id === args.p_batch) && (!args.p_before || r.starts_at < args.p_before)).sort((a: any, z: any) => z.starts_at.localeCompare(a.starts_at))); }
      if (rpc === 'class_teaching' && (window as any).__failTeaching) return reply({ code: '57014', message: 'canceling statement due to statement timeout' }, 500);
      if (rpc === 'class_teaching') return reply(D.batches.map((b: any) => { const own = D.batch_teaching_paths.filter((p: any) => p.batch_id === b.id), newest = [...own].sort((a, z) => (z.version ?? 0) - (a.version ?? 0))[0]; return { batch_id: b.id, started_at: own.map((p: any) => p.created_at).sort()[0] ?? null, weeks: newest?.stages?.map((s: any) => s.name) ?? null, kit: (D.class_kit ?? []).filter((k: any) => k.batch_id === b.id && k.have).map((k: any) => k.item), no_kit: (D.class_kit ?? []).filter((k: any) => k.batch_id === b.id && !k.have).map((k: any) => k.item), subjects: [], ages: (D.class_ages ?? []).find((a: any) => a.batch_id === b.id)?.band ?? null }; }));
      if (rpc === 'class_lessons') return reply(D.batches.map((b: any) => ({ batch_id: b.id, first_class: D.class_sessions.filter((s: any) => s.batch_id === b.id).map((s: any) => s.starts_at).sort()[0] ?? null, course_from: null,
        months: D.batch_teaching_paths.filter((p: any) => p.batch_id === b.id).sort((a: any, z: any) => (a.version ?? 0) - (z.version ?? 0)).map((p: any) => ({ at: p.created_at, weeks: (p.stages ?? []).map((s: any) => ({ name: s.name, lessons: s.acts ?? [] })) })),
        taught: Object.fromEntries(D.session_plans.filter((p: any) => D.class_sessions.some((s: any) => s.id === p.session_id && s.batch_id === b.id)).map((p: any) => [p.session_id, { pack: p.plan.pack, lesson: p.plan.templateId ?? '', ...(p.updated_at ? { at: p.updated_at } : {}) }])) })));
      const table = path.split('/rest/v1/')[1];
      if (table === 'coach_profile') return reply({ gender: coach.gender, expertise: [coach.subject] });
      if (table === 'profiles') return reply({ display_name: coach.name });
      if (table === 'coach_look') return reply({ size_id: `size:${textSize}` });
      // The coach's own save (Prepare, an added idea) names its source plan, the app's own keeping does not. It is written down under one name, whether the first or a later one.
      if (table === 'session_plans' && /^(POST|PATCH)$/.test(init?.method ?? '') && 'source_plan_id' in args) { const session = args.session_id ?? url.searchParams.get('session_id')!.slice(3);
        w.__rpc.push({ name: 'save_session_plan', args: { batch: args.batch_id, session, pack: args.pack, plan: args.plan } }); if (w.__refuse.save_session_plan) return reply({ code: w.__refuse.save_session_plan, message: 'refused' }, 400); }
      if (table === 'session_plans' && (init?.method ?? 'GET') === 'POST') { w.__rpc.push({ name: 'insert_session_plan', args }); if (D.session_plans.some((p: any) => p.session_id === args.session_id)) return reply({ code: '23505', message: 'duplicate key' }, 409); D.session_plans.push({ id: 'p', version: 1, source_plan_id: null, ...args }); return reply(null, 201); }
      if (table === 'session_plans' && init?.method === 'PATCH') { w.__rpc.push({ name: 'update_session_plan', args }); const eq = [...url.searchParams].filter(([, v]) => v.startsWith('eq.')), hit = D.session_plans.filter((p: any) => eq.every(([k, v]) => String(p[k]) === v.slice(3))); hit.forEach((p: any) => Object.assign(p, args, { updated_at: new Date().toISOString() })); return reply(hit.map((p: any) => ({ id: p.id }))); }
      if (table === 'session_plans' && w.__slowPlans) await new Promise(done => setTimeout(done, w.__slowPlans));
      if (table === 'batches' && (init?.method ?? 'GET') === 'POST') { D.batches.push({ archived_at: null, ...args }); return reply(null, 201); }
      if (table && table in D) {
        if ((w.__failTables ?? []).includes(table)) return reply({ message: 'Injected fixture failure' }, 500);
        const want = [...url.searchParams].filter(([k, v]) => v.startsWith('eq.') && k !== 'academy_id' && k !== 'user_id');
        const rows = D[table].filter((r: any) => want.every(([k, v]) => !(k in r) || String(r[k]) === v.slice(3))), single = String(new Headers(init?.headers).get('accept')).includes('vnd.pgrst.object');
        if (single && !rows.length) return reply({ code: 'PGRST116', details: 'The result contains 0 rows', message: '' }, 406);
        return reply(single ? rows[0] : rows, 200, { 'content-range': `0-${Math.max(0, rows.length - 1)}/${rows.length}` });
      }
      return inner(input, init);
    };
  }, [data, { name, gender, subject }, size, refuse] as const);
  await page.goto('/');
  await page.getByRole('button', { name: 'I already have an account', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByTestId('v6-today')).toBeVisible();
  await expect(page.getByText('Your account is connected', { exact: false })).toHaveCount(0);
}
export const calls = (page: Page): Promise<Call[]> => page.evaluate(() => (window as any).__rpc);
export const sent = async (page: Page, name: string) => (await calls(page)).filter(c => c.name === name).map(c => c.args);
const settled = async (page: Page, route: string) => { await expect(page.getByTestId(`v6-${route}`)).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); await page.mouse.move(0, 0); };
export async function toClasses(page: Page) { await page.getByRole('button', { name: /^Classes/ }).or(page.getByRole('tab', { name: /^Classes/ })).last().click(); await settled(page, 'classes'); }
/** The class's own screen, through its arrow (OD-6). */
export async function toClass(page: Page, name = 'Beginners') { await toClasses(page); await page.getByRole('button', { name: `Open ${name}`, exact: true }).click(); await settled(page, 'class'); }
export async function press(page: Page, name: string | RegExp, route?: string) { await page.getByRole('button', { name }).first().click(); if (route) await settled(page, route); }

/** V6 on `route` with that same week. */
export const v6At = (browser: Browser, route: string, key: string, more = '') => prototype(browser, route, { state: `S.exp='${key}';S.theme=0;S.pal=0;S.teach=null;setStage(7);S.hist=false;${more}` });
/** What a coach kept of Beginners a week ago: an idea, one more line for next time, and a child who needs practice; the same in V6, whose days count from the first of the month. */
export function kept(subject: string, data: Data = week(subject)): { data: Data; v6: string } {
  const [a, b] = KIDS[subject], notes = [line({ section: 'next', body: 'Start with a shorter explanation', source: 'ai_idea' }), line({ section: 'next', body: 'Bring the big box from the shelf', source: 'said' }), line({ section: 'student', student: 'k1', student_name: b, body: 'Needs practice, enjoys it', skills: [{ pack: subject, skill: 'Colour mixing', value: 'work' }] }), line({ section: 'student', student: 'k0', student_name: a, body: 'Going well', skills: [{ pack: subject, skill: 'Colour mixing', value: 'up' }] })];
  const row = klass({ id: 'before1', batch_id: 'b1', starts_at: at('2026-12-14', '16:00'), ends_at: at('2026-12-14', '17:00') }, { notes }), v6 = [{ id: 'x|14', n: 14, cls: 'Beginners', wk: 0, here: [], away: [], aim: 'yes', notes: [{ sec: 'next', t: notes[0].body, src: 'idea' }, { sec: 'next', t: notes[1].body, src: 'said' }, { sec: 'stu', k: b, t: notes[2].body, src: 'said', sig: [['Colour mixing', 'work']] }, { sec: 'stu', k: a, t: notes[3].body, src: 'said', sig: [['Colour mixing', 'up']] }] }];
  row.review!.course = subject; return { data: { ...data, class_memory: [row] }, v6: `S.recs=${JSON.stringify(v6)}.map(r=>({...r,cls:nextS().name}));` };
}
/** Rewrites V6's sample words: [selector inside the phone, its place among the matches, the new words]. */
export async function rewrite(v6: Page, list: [string, number, string][]) {
  await v6.evaluate(l => { for (const [sel, n, text] of l) { const e = document.querySelectorAll(`#p1 ${sel}`)[n]; if (!e) throw new Error(`V6 has no ${sel} ${n}`); e.textContent = text; } }, list);
}
/** What the app teaches for this subject in Monday's first class, by the picker's own rules. */
export async function lesson(subject: string, data = week(subject), id = 'mon1') {
  const session = data.class_sessions.find(s => s.id === id), started = Object.fromEntries(data.batch_teaching_paths.map(p => [p.batch_id, p.created_at]));
  const got = await shownIn({ timezone: 'Asia/Kolkata', batches: data.batches as never, students: data.students as never, enrolments: data.enrolments as never, sessions: data.class_sessions as never, kit: data.class_kit as never, started }, subject, session, COACH, new Date(at(DAY, '13:50')));
  const whole = got.pack, plan = got.plan!, idea = got.idea!;
  const bands = whole.sessionTemplates.find(t => t.id === plan.templateId)!.ageBands, ages = bands.flatMap(b => b.replace('+', '').split('-').map(Number));
  return { whole, more: got.more, after: got.after, /** What this class may be shown of it. */ offered: safeCourse(whole, got.facts), plan, idea, ages: bands.includes('13+') ? `${Math.min(...ages)}+` : `${Math.min(...ages)}–${Math.max(...ages)}` };
}
/** The founder's notice of 16 Dec stands wherever sport content does. V6 has no such line, so it is put into V6 in its own banner, straight after `after`; a safety promise of V6 gives way to it. */
export async function draftNotice(v6: Page, subject: string, after: string) {
  await v6.evaluate(([after, words]) => {
    document.querySelectorAll('#p1 .banner').forEach(e => { if (e.textContent!.includes('🛡')) e.remove(); }); if (!words) return;
    const all = document.querySelectorAll(`#p1 ${after}`); if (!all.length) throw new Error(`V6 has no ${after}`); all[all.length - 1].insertAdjacentHTML('afterend', `<div class="banner">${words}</div>`);
  }, [after, ['gymnastics', 'football'].includes(subject) ? DRAFT_NOTICE_EN : ''] as const);
}
const bare = (s: string) => s.replace(/[\s,›]/g, '');
/** Buttons are compared by their words without spaces and arrows, because the app gives a card one readable name. `ruled`: buttons a decision added (OD-6: the arrow opens). */
export async function same(page: Page, v6: Page, route: string, info: TestInfo, ruled?: RegExp) {
  // The screen gets shorter here, so the app may decide again how close its cards stand. It does so only while it opens or just after the coach did something: a key says so, however long the test took to come here.
  await page.getByTestId('v6-body').last().evaluate(e => e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', bubbles: true })));
  await page.evaluate(() => document.querySelectorAll('[data-testid=v6-kit],[data-testid=v6-ages],[data-testid=v6-aside],[data-testid=v6-ways]').forEach(e => { (e as HTMLElement).style.display = 'none'; })); // hidden, not removed: React puts a main button back beside them // the questions about a class (V6-R-37) and the easier and harder ways (QA-DEF-13419) are not in V6; they are the last thing on their page
  await page.waitForTimeout(150); // drawn
  await v6.evaluate(() => document.querySelectorAll('#p1 .sim,#p1 .frb').forEach(e => e.remove()));
  await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
  const tidy = (i: Item): Item => (i.kind === 'button' ? { ...i, text: bare(i.text.replace(/^(\w{3}) (\d+), .*$/, '$1$2')) } : i);
  const got = (await measure(page, `[data-testid=v6-${route}]`)).filter(i => !(i.kind === 'button' && ruled?.test(i.text)));
  expect(differences((await measure(v6, '#p1')).map(tidy), got.map(tidy), PHONE_OWN)).toEqual([]);
}
/** No word leaves the phone or lies on another. */
export async function fits(page: Page, route: string, width: number) {
  const words = (await measure(page, `[data-testid=v6-${route}]`)).filter(i => i.kind === 'text');
  expect(words.filter(i => i.x < -1 || i.x + i.w > width + 1).map(i => i.text)).toEqual([]);
  const low = await page.getByTestId('v6-dock').boundingBox({ timeout: 300 }).then(b => b!.y, () => 736); // what has scrolled behind the fixed bar is not over it
  const over: string[] = []; words.forEach((a, n) => words.slice(n + 1).forEach(b => { if (a.x < b.x + b.w - 2 && b.x < a.x + a.w - 2 && a.y < b.y + b.h - 4 && b.y < a.y + a.h - 4 && b.y < low - b.h && a.y < low - a.h) over.push(`${a.text} / ${b.text}`); }));
  expect(over).toEqual([]);
}
/** One text size since V6.5 (V6-R-72): the widths. The phone's own 200 percent is asked of every screen in access.big-text.spec.ts and v65-bars.spec.ts. */
export const SIZES = [['M', 320], ['M', 360], ['M', 390], ['M', 430]] as const;
