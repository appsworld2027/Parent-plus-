// Lane E2: the memory of a fictional coach. The rows are the prototype's own history (HIST() in its script), so both sides show the same classes; a stand-in service answers as src/contracts/classReview.ts says.
import { expect, type Browser, type Page, type TestInfo } from '@playwright/test';
import { libraryActivityKey, ownActivityKey, type ClassMemoryRow, type MyTeachingRow, type NoteSource } from '../../src/contracts/classReview';
import { COACH, KIDS, at, open, same as sameAs, week, type Data, type Open } from './classesFixture';
import { prototype } from './compare';

export { SUBJECTS, SIZES, fits, press, rewrite, at, week } from './classesFixture';
const SOURCES: Record<string, NoteSource> = { said: 'said', wrote0: 'wrote', wrote: 'added', tap: 'tapped', moment: 'moment', idea: 'ai_idea', seen: 'ai_saw', heard: 'ai_heard' };
export const NOW = at('2026-12-21', '17:05'), AFTER = 'setStage(9);';
/** V6 on `route` with a class that is over. `state`: 03-SCREENS, "V6.6 for the builders". */
export const v6With = (browser: Browser, route: string, key: string, state = '') => prototype(browser, route, { state: `S.exp='${key}';S.theme=0;S.pal=0;S.teach=null;${AFTER}${state}` });
export type Kept = { rows: ClassMemoryRow[]; teaching: MyTeachingRow[]; pictures?: number; /** A database without the tables of V6.6. */ missing?: boolean; fails?: boolean; captures?: unknown[] };
type Rec = { id: string; n: number; cls: string; mode: string; secs: number; topic: string; wk: number; aim: string; pace: string; pending?: boolean; here: string[]; away: string[]; notes: { sec: string; k?: string; t: string; src: string; q?: string; sig?: [string, string][]; act?: { name: string; ok: boolean }; an?: string; th?: string; ed?: boolean }[] };
export const sessionOf = (n: number) => (n === 21 ? 'mon1' : `past${n}`), dateOf = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
/** The prototype's history as the database would answer it. */
export async function keptIn(v6: Page, subject: string): Promise<{ kept: Kept; data: Data }> {
  const all: Rec[] = JSON.parse(await v6.evaluate('JSON.stringify(HIST())') as string), names: Record<string, string> = JSON.parse(await v6.evaluate('JSON.stringify(Object.fromEntries(acts().map(a => [a[0].toLowerCase(), a[0]])))') as string), data = week(subject), kids = KIDS[subject]; let id = 0;
  data.batch_teaching_paths = data.batch_teaching_paths.map(p => ({ ...p, created_at: at('2026-12-08', '09:00') })); // the course was confirmed before the first of these classes
  const title = (name: string) => names[name.toLowerCase()] ?? names[name.toLowerCase().replace(/ game$/, '')] ?? name.charAt(0).toUpperCase() + name.slice(1);
  const rows = all.map((r): ClassMemoryRow => ({
    session_id: sessionOf(r.n), batch_id: 'b1', class_name: r.cls, starts_at: at(dateOf(r.n), '16:00'), ends_at: at(dateOf(r.n), '17:00'), cancelled: false, coach_id: COACH, coach_name: null, mine: true, done: [],
    review: r.pending ? null : { id: `rev${r.n}`, revision: 1, mode: r.mode as never, seconds: r.secs, aim: (r.aim || null) as never, pace: (r.pace || null) as never, topic: r.topic, course: subject, course_month: 1, course_week: r.wk + 1, lesson: null, saved_at: at(dateOf(r.n), '17:10') },
    notes: r.notes.filter(x => x.sec !== 'you').map(x => { const activity = x.an ?? x.act?.name; return { id: `note${++id}`, section: x.sec === 'stu' ? 'student' as const : x.sec as 'class' | 'next', student: x.k ? `k${kids.indexOf(x.k)}` : null, student_name: x.k ?? null, activity_key: activity ? ownActivityKey(title(activity)) : null, activity_name: activity ? title(activity) : null, worked: x.act?.ok ?? null, body: x.t, source: SOURCES[x.src], quote: x.q ?? null, at_seconds: null, edited: !!x.ed, safety: null, capture: null, created_at: at(dateOf(r.n), `17:${String(10 + (id % 40)).padStart(2, '0')}`), skills: (x.sig ?? []).map(([skill, value]) => ({ pack: subject, skill, value: value as 'up' | 'work' })) }; }),
    reflections: r.notes.filter(x => x.sec === 'you').map(x => ({ id: `you${++id}`, body: x.t, theme: x.th ?? null, source: SOURCES[x.src], quote: x.q ?? null, at_seconds: null, capture: null, created_at: at(dateOf(r.n), `17:${String(10 + (id % 40)).padStart(2, '0')}`) })),
  }));
  for (const r of all) { if (r.n !== 21) data.class_sessions.unshift({ ...data.class_sessions.find(s => s.id === 'mon1'), id: sessionOf(r.n), starts_at: at(dateOf(r.n), '16:00'), ends_at: at(dateOf(r.n), '17:00') });
    data.attendance.push(...r.here.map(k => ({ session_id: sessionOf(r.n), student_id: `k${kids.indexOf(k)}`, status: 'present' })), ...r.away.map(k => ({ session_id: sessionOf(r.n), student_id: `k${kids.indexOf(k)}`, status: 'absent' }))); }
  return { kept: { rows, teaching: rows.flatMap(r => r.reflections.map(x => ({ ...x, at: r.starts_at, session_id: r.session_id, batch_id: r.batch_id, class_name: r.class_name, reviewed: !!r.review }))) }, data };
}
/** The four parts of a lesson in their order, with the words the app has for them; V6's sample calls them differently in each subject ("Skill", "Game"). */
export const PARTS = [['warmup', 'Warm-up'], ['main', 'Main part'], ['explore', 'Explore'], ['close', 'Close']] as const;
/** The lesson of Monday's class holds the prototype's own activities, so that its names and minutes can be compared. `observe`: what the lesson looks for. */
export async function lessonOf(v6: Page, subject: string, observe: string[] = []) {
  const acts: [string, string, number, string[]][] = JSON.parse(await v6.evaluate('JSON.stringify(acts())') as string);
  return { id: 'plan1', version: 1, source_plan_id: null, batch_id: 'b1', session_id: 'mon1', pack: subject, status: 'approved', plan: { pack: subject, curriculumVersion: 1, templateId: 'own', title: 'Own', objective: '', minutes: 60, stages: acts.map((a, i) => ({ kind: PARTS[i][0], title: a[0], minutes: a[2], steps: [] })), materials: [], observe, batchId: 'b1', sessionId: 'mon1' } };
}
/** Signs in with this memory behind the app and opens a screen. */
export async function openMemory(page: Page, route: string, params: Record<string, string>, { kept, ...rest }: Open & { kept: Kept }) {
  const data = rest.data ?? week(rest.subject); data.student_contacts ??= [];
  await open(page, { now: NOW, ...rest, data });
  // After the sign-in: the fixture under it answers everything it does not know with an error, whoever wrapped fetch before.
  await page.evaluate(kept => {
    const w = window as any, inner = window.fetch.bind(window); w.__memory = kept; w.__asked = [];
    window.fetch = async (input: any, init?: any) => {
      const url = new URL(typeof input === 'string' ? input : input.url ?? String(input), location.origin), rpc = url.pathname.split('/rest/v1/rpc/')[1], M = w.__memory;
      if (!/^(class_memory|student_memory|my_teaching|my_captures|delete_capture|delete_class_review)$/.test(rpc ?? '')) return inner(input, init);
      const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }), a = JSON.parse(init?.body ?? '{}');
      w.__asked.push({ name: rpc, args: a }); if (M.slow) await new Promise(done => { w.__answer = done; });
      if (M.missing) return reply({ code: 'PGRST202', message: 'Could not find the function' }, 404);
      if (M.fails) return reply({ code: '57014', message: 'canceling statement due to statement timeout' }, 500);
      const page_ = (rows: any[], when: (r: any) => string) => rows.filter(r => !a.p_before || Date.parse(when(r)) < Date.parse(a.p_before)).sort((x, y) => Date.parse(when(y)) - Date.parse(when(x))).slice(0, Math.min(200, a.p_limit));
      if (rpc === 'class_memory') return reply(page_(M.rows.filter((r: any) => !a.p_batch || r.batch_id === a.p_batch), r => r.starts_at));
      if (rpc === 'my_teaching') return reply(page_(M.teaching, r => r.at));
      if (rpc === 'delete_class_review') { if (M.refuse) return reply({ code: M.refuse, message: 'refused', hint: M.hint }, 400); const row = M.rows.find((r: any) => r.review?.id === a.p_review); M.rows = M.rows.filter((r: any) => r !== row); M.teaching = M.teaching.filter((t: any) => t.session_id !== row?.session_id); return reply({ id: a.p_review, pictures: M.pictures ?? 0 }); }
      if (rpc === 'delete_capture') { M.captures = (M.captures ?? []).filter((c: any) => c.id !== a.p_capture); return reply({ id: a.p_capture }); }
      return reply(rpc === 'my_captures' ? page_(M.captures ?? [], r => r.created_at) : []);
    };
  }, kept as never);
  await goTo(page, route, params);
}
/** Opens a screen as a button of the app does: through the shell the page itself holds. */
export async function goTo(page: Page, route: string, params: Record<string, string> = {}) {
  await page.evaluate(([route, params]) => {
    const from = document.querySelector('[data-testid^="v6-"]')!, key = Object.keys(from).find(k => k.startsWith('__reactFiber$'))!; let f = (from as any)[key];
    for (; f; f = f.return) { const v = f.memoizedProps?.value; if (typeof v?.go === 'function' && typeof v?.record === 'function') { v.go(route, params); return; } } throw new Error('no shell');
  }, [route, params] as const);
  await expect(page.getByTestId(`v6-${route}`)).toBeVisible(); await page.mouse.move(0, 0);
}
export const ready = async (page: Page) => { await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
export const asked = (page: Page, name: string): Promise<any[]> => page.evaluate(n => (window as any).__asked.filter((c: any) => c.name === n).map((c: any) => c.args), name);
export const libKey = libraryActivityKey;
/** Beside V6. Two kinds of button say more to a screen reader than their signs do, on every screen that has them: a line's source says what a tap shows and how its skills went; a class date is read as a sentence. V6 gets those names; place, size and look stay its own.
 *  V6's sample mark splits a line in two, and the words under a closed source are not on the screen yet: both go. */
export async function same(page: Page, v6: Page, route: string, info: TestInfo) {
  await v6.evaluate(() => {
    document.querySelectorAll('#p1 .sim,#p1 details:not([open]) .rvq').forEach(e => e.remove()); document.querySelectorAll('#p1 .scr>p.m').forEach(e => { e.textContent = e.textContent!.replace(/\s+/g, ' '); });
    const words = (e: Element) => e.textContent!.replace(' ⌄', '').trim();
    document.querySelectorAll('#p1 .rvl2 summary').forEach(e => e.setAttribute('aria-label', `${[words(e.querySelector('.rvs')!), ...[...e.querySelectorAll('.sg')].map(s => `${words(s).slice(2)}, ${s.classList.contains('up') ? 'going well' : 'needs practice'}`)].join(', ')}. Show the exact words`));
    document.querySelectorAll('#p1 [data-a^="rvgo:crec"].rvli').forEach(e => { const b = e.querySelector('b'); if (b) e.setAttribute('aria-label', `${words(b)}. ${words(e.querySelector('.m')!)}`); });
  });
  await sameAs(page, v6, route, info);
}
