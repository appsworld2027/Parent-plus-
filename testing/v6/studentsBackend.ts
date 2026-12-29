// Shared by the seven specs of the students lane: a signed-in coach with a class and six children, on the fictional transport.
// The names are the prototype's own samples, so both sides show the same words.
import { expect, type Browser, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { differences, measure, prototype } from './compare';

/** `topic`: what that Wednesday's plan is about: the class began on 2 December, so it is the first lesson of week 4 of its month. `skills`: what it offers to tap, from that plan and the course; `areas`: how many the course looks for in children whose age is not known. */
export const SUBJECTS = [
  { id: 'drawing', proto: 'drawing', coach: 'Ananya', gender: 'F', kids: ['Aarav', 'Mira S', 'Mira K', 'Kabir', 'Diya', 'Rohan'], mile: 'Drew a character from a circle', topic: 'Confidence and colour use', skills: ['Confidence', 'Colour use', 'Composition', 'Line control', 'Imagination'], areas: 5 },
  { id: 'phonetics', proto: 'phonetics', coach: 'Neha', gender: 'F', kids: ['Ishaan', 'Tara', 'Zoya', 'Ved', 'Anvi', 'Kiaan'], mile: 'Blended five words alone', topic: 'Sound recognition and blending', skills: ['Sound recognition', 'Blending', 'Confidence', 'Listening', 'Participation'], areas: 5 },
  { id: 'gymnastics', proto: 'gym', coach: 'Arjun', gender: 'M', kids: ['Rehan', 'Anika', 'Dev', 'Sana', 'Ira', 'Neil'], mile: 'Walked the beam alone', topic: 'Body control and listening to instructions', skills: ['Body control', 'Listening to instructions', 'Confidence', 'Balance'], areas: 4 },
  { id: 'football', proto: 'football', coach: 'Rahul', gender: 'M', kids: ['Veer', 'Arnav', 'Kabir', 'Jai', 'Aryan', 'Neel'], mile: 'Completed the 3-cone challenge', topic: 'Coordination and focus', skills: ['Coordination', 'Focus', 'Effort', 'Ball control', 'Balance'], areas: 6 },
] as const;
export type Who = (typeof SUBJECTS)[number];
export const at = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`).toISOString();
export const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const [KID, BATCH, SESSION] = [(i: number) => uuid(100 + i), uuid(31), (i: number) => uuid(50 + i)];
const session = (i: number, date: string, status = 'scheduled') => ({ id: SESSION(i), batch_id: BATCH, starts_at: at(date, '16:00'), ends_at: at(date, '17:00'), status, attendance_revision: date <= '2026-12-23' ? 1 : 0 /* what took place has its attendance (QA-DEF-13618) */ });
// Wednesday 23 December 2026, 17:20: Monday and Wednesday taught this week, three earlier weeks, Friday still to come.
export const SESSIONS = [session(1, '2026-12-02'), session(2, '2026-12-09'), session(3, '2026-12-16'), session(4, '2026-12-21'), session(5, '2026-12-23'), session(6, '2026-12-25')];

export type Data = { students?: unknown[]; batches?: unknown[]; enrolments?: unknown[]; class_sessions?: unknown[]; voice_drafts?: unknown[]; feedback_facts?: unknown[]; observations?: unknown[]; families?: unknown[] | null; [table: string]: unknown };
export type Setup = { data?: Data; size?: 'S' | 'M' | 'L'; /** RPC or table names that answer 500. */ fail?: string[]; /** What the voice function answers. */ voice?: unknown; role?: 'coach' | 'admin'; route?: string };
export function people(who: Who, extra: Data = {}): Data {
  const kids = who.kids.map((name, i) => ({ id: KID(i), name, age_years: null, archived_at: null, proficiency_level: 'unassessed' }));
  return { students: kids, batches: [{ id: BATCH, academy_id: 'academy-test', name: 'Beginners', room: '', monthly_fee_paise: 0, archived_at: null, instructor: '' }], student_contacts: [], enrolment_pauses: [],
    enrolments: kids.map((k, i) => ({ id: uuid(200 + i), student_id: k.id, batch_id: BATCH, starts_on: '2026-01-01', ends_on: null })), class_sessions: SESSIONS, batch_teaching_paths: [], voice_drafts: [], class_runs: [], attendance: [], coach_persona: [{ prefs: {} }],
    feedback_facts: [], observations: [], academy_staff: [], parent_feedback_handoffs: [], families: kids.map(k => ({ student_id: k.id, student_name: k.name, status: 'not_invited', link_id: null, request_id: null, held_count: 0, oldest_held_expires_at: null })), ...extra };
}
/** Signs in and opens Today. Every write is recorded in window.__sent as [name, body]. */
export async function signIn(page: Page, who: Who = SUBJECTS[0], { data, size = 'M', fail = [], voice, role }: Setup = {}) {
  await page.clock.setFixedTime(new Date(at('2026-12-23', '17:20')));
  await backend(page, { academy: true });
  if (role) await page.addInitScript(r => sessionStorage.setItem('__staff_role', r), role);
  await page.addInitScript(([tables, coach, textSize, broken, heard]) => {
    const w = window as any, data = tables as Record<string, any[]>; w.__sent = []; w.__data = data; w.__broken = broken;
    const inner = window.fetch.bind(window);
    window.fetch = async (input: any, init?: any) => {
      const url = new URL(typeof input === 'string' ? input : input.url ?? String(input), location.origin), path = url.pathname;
      if (!url.hostname.endsWith('.supabase.co')) return inner(input, init);
      const reply = (body: unknown, status = 200, extra: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...extra } });
      const name = path.split('/rpc/')[1] ?? path.split('/rest/v1/')[1] ?? path.split('/functions/v1/')[1] ?? '', body = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
      if (w.__broken.includes(name)) { w.__sent.push([`failed ${name}`, body]); return reply({ message: 'Fictional failure' }, 500); }
      if (path.includes('/functions/v1/voice-draft')) { w.__sent.push([name, body]); return heard ? reply(heard) : reply({ code: 'SETUP' }, 503); }
      if (path.includes('/functions/v1/scan-roster')) return heard ? reply(heard) : reply({ code: 'SETUP' }, 503);
      if (path.includes('/functions/v1/') && data[`fn ${name}`]) { w.__sent.push([name, body]); const a = data[`fn ${name}`][0]; if (a.wait) await new Promise(() => undefined); return reply(a.body ?? a, a.status ?? 200); } // an answer of an Edge Function a spec gives itself
      if (path.includes('/functions/v1/')) { w.__sent.push([name, body]); return reply({}); }
      if (path.includes('/storage/v1/')) { w.__sent.push(['upload', {}]); return reply({ Key: 'x', Id: 'x' }); }
      if (path.includes('/rpc/')) {
        if (name === 'get_coach_families') return data.families ? reply(data.families) : reply({ message: 'no' }, 403);
        // The database's question about a word (202612251000): refused until the coach's answer has come.
        if (name === 'send_family_message' && data['rpc v6_message_words_to_ask'] && !w.__sent.some((x: any) => x[0] === 'v6_ordinary_words')) return reply({ code: 'P0409', message: "This message names another child, or a word in it may be a child's name. Say whether it is, or use another word." }, 400);
        if (name === 'send_family_message' || name === 'mark_family_thread_read') { w.__sent.push([name, body]); return reply(name === 'send_family_message' ? 'm9' : true); }
        if (/^v6_(waiting_for_owner|given_back)$/.test(name)) return data[name] ? reply(data[name]) : reply({ code: 'PGRST202', message: 'no function' }, 404);
        if (/^v6_(ask_owner|give_back|give_back_seen)$/.test(name)) { w.__sent.push([name, body]); if (!data.marker) return reply({ code: 'PGRST202', message: 'no function' }, 404); for (const l of ['v6_waiting_for_owner', 'v6_given_back']) if (data[l]) data[l] = data[l].filter(n => n.id !== body.target_observation); return reply(null); }
        if (name === 'prepare_moment_picture') { w.__sent.push([name, body]); const c = w.__sent.find((x: any) => x[0] === 'save_capture')?.[1]; return reply(`${c.p_capture.academy}/${c.p_capture.session}/${body.p_media}.jpg`); }
        if (data[`rpc ${name}`]) { w.__sent.push([name, body]); const a = data[`rpc ${name}`][0]; return a?.refuse ? reply(a.refuse, 403) : reply(a); } // an answer a spec gives itself, as `rpc <name>`: [answer]; `refuse`: the database's no
        if (/^(class_memory|class_media_agreements|my_captures|my_teaching|student_memory)$/.test(name)) return reply({ code: 'PGRST202', message: 'no function' }, 404); // a server without the tables of V6.6
        if (name === 'v6_rename_student') { w.__sent.push([name, body]); const kid = data.students.find(k => k.id === body.target_student); if (kid.name !== body.was) return reply({ code: 'P0409', message: 'changed' }, 409); kid.name = body.new_name; return reply(null); }
        if (name === 'get_coach_parent_requests') return reply(data.requests ?? []);
        if (/^(save_student_profile|add_batch_students|save_observation|queue_parent_feedback|finish_voice_draft|assign_voice_draft_item|v6_save_feedback_facts|create_voice_note|discard_voice_note|issue_parent_link_invite|review_parent_connection_request|v6_ordinary_words)$/.test(name)) {
          w.__sent.push([name, body]);
          if (name === 'save_student_profile') { data.students.push({ id: body.target_student, name: body.student_name, age_years: null, archived_at: null }); for (const b of body.batch_ids) data.enrolments.push({ id: body.target_student, student_id: body.target_student, batch_id: b, starts_on: '2026-12-23', ends_on: null }); return reply(body.target_student); }
          if (name === 'add_batch_students') { for (const s of body.student_ids) data.enrolments.push({ id: s, student_id: s, batch_id: body.target_batch, starts_on: '2026-12-23', ends_on: null }); return reply(1); }
          if (name === 'save_observation') { const row = { id: body.target_observation, batch_id: body.target_batch, note: body.note_text, status: 'recorded', revision: 1, recorded_at: new Date().toISOString() }; data.observations.push(row); return reply(row); }
          if (name === 'review_parent_connection_request') { const r = (data.requests ?? []).find((x: any) => x.id === body.target_request); data.requests = (data.requests ?? []).filter((x: any) => x !== r); const f = (data.families ?? []).find((x: any) => x.student_id === r?.student_id); if (f && body.approve) Object.assign(f, { status: 'connected', link_id: 'l-new', request_id: null }); return reply(body.approve ? 'l-new' : null); } // as the database: answered once, and the family is connected
          if (name === 'queue_parent_feedback') return reply(body.selected_students);
          if (name === 'finish_voice_draft') { data.voice_drafts = data.voice_drafts.filter(d => d.id !== body.target_draft); return reply(null); }
          if (name === 'create_voice_note') return reply('00000000-0000-4000-8000-000000000901');
          if (name === 'issue_parent_link_invite') return reply('ab'.repeat(32));
          return reply(null);
        }
      }
      const table = path.split('/rest/v1/')[1];
      if (table === 'coach_profile') return reply([{ gender: (coach as any).gender, expertise: [(coach as any).id], call_name: (coach as any).coach.split(' ')[0] }]);
      if (table === 'profiles') return reply([{ display_name: (coach as any).coach }]);
      if (table === 'coach_look') return reply({ size_id: `size:${textSize}` });
      if (table && Array.isArray(data[table]) && (init?.method ?? 'GET') === 'GET') {
        let rows = data[table]; const one = url.searchParams.get('id'), child = url.searchParams.get('student_id'), from = Number(url.searchParams.get('offset') ?? 0);
        if (one?.startsWith('eq.')) rows = rows.filter(r => r.id === one.slice(3));
        if (child?.startsWith('eq.')) rows = rows.filter(r => r.student_id === child.slice(3));
        const link = url.searchParams.get('link_id'); if (link?.startsWith('eq.')) rows = rows.filter(r => r.link_id === link.slice(3));
        rows = rows.slice(from);
        return reply(String(new Headers(init?.headers).get('accept')).includes('vnd.pgrst.object') ? rows[0] ?? null : rows, 200, { 'content-range': `0-${Math.max(0, rows.length - 1)}/${rows.length}` });
      }
      return inner(input, init);
    };
  }, [data ?? people(who), who, size, fail, voice ?? null] as const);
  await page.goto('/');
  await button(page, 'I already have an account').click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await button(page, 'Sign in').click();
  await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0);
  await expect(page.getByText('Your account is connected', { exact: false })).toHaveCount(0);
}
export const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
/** Feedback opens on After class (V6.6-CHG-50); the message to parents, which most specs are about, is its other part. */
export const toParents = async (page: Page) => { await page.getByTestId('v6-feedback').getByRole('button', { name: 'To parents', exact: true }).click(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
export const afterClass = async (page: Page) => { await page.getByTestId('v6-bottombar').getByRole('button', { name: 'Feedback' }).click(); await expect(page.getByTestId('v6-feedback')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
export const tab = async (page: Page, name: 'Home' | 'Students' | 'Feedback') => { await page.getByTestId('v6-bottombar').getByRole('button', { name }).click(); await expect(page.getByTestId(name === 'Home' ? 'v6-today' : `v6-${name.toLowerCase()}`)).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); if (name === 'Feedback') await toParents(page); };
export const sent = (page: Page, name?: string): Promise<[string, any][]> => page.evaluate(n => (window as any).__sent.filter((x: [string, unknown]) => !n || x[0] === n), name);

/** The prototype on `route` with its class, six children and course; only its sample date and review tags change. */
export async function v6On(browser: Browser, who: Who, route: string, state = '', /** Fields the coach took or wrote. */ took: ('fbtopic' | 'fbnext')[] = []) {
  const lists = route === 'students' || route === 'feedback'; // the app lists children by name; V6's sample list is not in any order
  const v6 = await prototype(browser, route, { ms: 3600, state: `S.exp='${who.proto}';S.f.b=S.f.s=S.f.c=true;S.sessions=parseWeek(E().sample);S.kids=E().kids.slice()${lists ? '.sort()' : ''};${route === 'feedback' ? "S.fbpane='msg';" : ''}${route === 'feedback' || route === 'review' ? `EXP[S.exp].chips=${JSON.stringify(who.skills)};` : ''}${state}` }); // V6's skills are samples too: the app offers those of the class's own course and lesson
  if (route === 'feedback') await v6.evaluate((took: string[]) => { for (const id of ['fbtopic', 'fbnext']) { const f = document.querySelector<HTMLInputElement>(`#p1 #${id}`); if (f && !took.includes(id)) { f.placeholder = f.value; f.value = ''; } } }, took); // V6.6-CHG-52 (corrected by P340): a topic and a next step nobody took are offered in grey, as V6 offers a milestone
  await v6.evaluate(() => { document.querySelectorAll('#p1 .sim,#p1 .frb,#p1 .cf').forEach(e => e.remove());
    for (const b of document.querySelectorAll('#p1 button')) if (b.textContent === 'Mira S' && b.nextElementSibling?.textContent === 'Mira K') { b.nextElementSibling.textContent = 'Mira S'; b.textContent = 'Mira K'; } // "Which Mira?" by name too
    document.querySelectorAll('#p1 label + input').forEach(e => e.setAttribute('aria-label', e.previousElementSibling!.textContent!)); // V6's four fields have a label beside them, not tied to them
    swapWords([['Mon, 21 Dec 2026', 'Wed, 23 Dec 2026']]);
    function swapWords(list: string[][]) { const walk = document.createTreeWalker(document.querySelector('#p1')!, NodeFilter.SHOW_TEXT); for (let n = walk.nextNode(); n; n = walk.nextNode()) for (const [a, b] of list) if (n.textContent!.includes(a)) n.textContent = n.textContent!.replace(a, b); } });
  return v6;
}
/** Differences between the prototype and the app's screen. `edit` last touches the measured app list by name, never by dropping a difference. */
export async function same(page: Page, v6: Page, route: string, out: (name: string) => string, extra: RegExp[] = [], /** The exact words of each control a recorded decision added: also left out of the picture, where it stands. */ added: string[] = []) {
  await page.mouse.move(0, 0); await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); return document.fonts.ready; });
  await v6.locator('#p1').screenshot({ path: out('v6.png') }); await page.screenshot({ path: out('app.png') });
  const got = (await measure(page, `[data-testid=v6-${route}]`)).filter(i => added.includes(i.text) || !extra.some(r => r.test(i.text)));
  return differences(await measure(v6, '#p1'), got, ['9:41', '▂▄▆ ᯤ ▮'], added);
}
/** Words that leave the phone on either side, or lie over each other. */
export async function cutOff(page: Page, route: string, width: number) {
  const dock = page.getByTestId('v6-dock'), low = await dock.count() ? Math.min(700, (await dock.boundingBox())!.y) : 700; // what has scrolled behind the fixed bar is not over it; a bar that is there is measured however busy the machine is
  const words = (await measure(page, `[data-testid=v6-${route}]`)).filter(i => i.kind === 'text'), bad = words.filter(w => w.x < -1 || w.x + w.w > width + 1).map(w => w.text);
  for (const a of words) for (const b of words) if (a !== b && a.y > 80 && b.y > 80 && a.x < b.x + b.w - 2 && b.x < a.x + a.w - 2 && a.y < b.y + b.h - 4 && b.y < a.y + a.h - 4 && a.y < low && b.y < low) bad.push(`${a.text} over ${b.text}`);
  return bad;
}
/** One text size since V6.5 (V6-R-72): the widths. The phone's own 200 percent is asked of every screen in access.big-text.spec.ts and v65-bars.spec.ts. */
export const SIZES = [['M', 320], ['M', 360], ['M', 390], ['M', 430]] as const;
/** Writes a group message and approves it, as a coach does. Every family is connected unless the data says otherwise. */
export async function sendOne(page: Page, who: Who = SUBJECTS[0], setup: Setup = {}, connected = true) {
  const data = setup.data ?? people(who); if (connected) (data.families as { status: string }[]).forEach(f => { f.status = 'connected'; });
  await signIn(page, who, { ...setup, data }); await tab(page, 'Feedback'); await button(page, 'Steady').click(); await button(page, 'Preview message').click(); await button(page, 'Approve and send').click();
  await expect(page.getByTestId('v6-sent')).toBeVisible(); await expect(page.getByTestId('v6-sent-room')).toHaveCount(0); await expect(page.getByText(/^That’s feedback from/)).toBeVisible();
}
