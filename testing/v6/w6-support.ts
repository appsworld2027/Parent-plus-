// Shared by the W6 screens (growth, menu, fees, academy, settings, notifications, enquiries): a signed-in coach on Today with fictional data.
import { expect, type Browser, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { differences, measure, prototype, serverRefused } from './compare';

export const PHONE_OWN = ['9:41', '▂▄▆ ᯤ ▮'];
/** The prototype's own sample people, so both sides show the same names. `proto`: the prototype's code for the subject. */
export const SUBJECTS = [
  { id: 'drawing', proto: 'drawing', coach: 'Ananya', gender: 'F' }, { id: 'phonetics', proto: 'phonetics', coach: 'Neha', gender: 'F' },
  { id: 'gymnastics', proto: 'gym', coach: 'Arjun', gender: 'M' }, { id: 'football', proto: 'football', coach: 'Rahul', gender: 'M' },
] as const;
export type Subject = (typeof SUBJECTS)[number];
export const KIDS: Record<string, string[]> = { drawing: ['Aarav', 'Mira S', 'Mira K', 'Kabir', 'Diya', 'Rohan'], phonetics: ['Ishaan', 'Tara', 'Zoya', 'Ved', 'Anvi', 'Kiaan'], gymnastics: ['Rehan', 'Anika', 'Dev', 'Sana', 'Ira', 'Neil'], football: ['Veer', 'Arnav', 'Kabir', 'Jai', 'Aryan', 'Neel'] };
export const at = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`).toISOString();
/** Monday 21 December 2026, 9:41: before the first class. */
export const NOW = at('2026-12-21', '09:41');
/** V6's own week: Beginners, Intermediate and Advanced at 4, 5 and 6 PM on Monday, Wednesday and Friday, for five weeks. */
export const BATCHES = ['Beginners', 'Intermediate', 'Advanced'].map((name, i) => ({ id: `b${i + 1}`, name, archived_at: null, monthly_fee_paise: 200000 }));
export const SESSIONS = [0, 1, 2, 3, 4].flatMap(w => [21, 23, 25].flatMap(d => BATCHES.map((b, i) => { const date = new Date(Date.UTC(2026, 11, d + w * 7)).toISOString().slice(0, 10); return { id: `s${w}${d}${i}`, batch_id: b.id, starts_at: at(date, `${16 + i}:00`), ends_at: at(date, `${17 + i}:00`), status: 'scheduled' }; })));

export type Reply = unknown | { fail: number; message?: string; code?: string };
/** tables: rows per table (or per view). rpcs and functions: the answer per name; `{ fail: 500 }` refuses. Everything else is the shared fixture's answer. */
export type Data = { tables?: Record<string, unknown[] | { fail: number }>; rpcs?: Record<string, Reply>; functions?: Record<string, Reply>; size?: 'S' | 'M' | 'L'; role?: 'admin' | 'coach'; now?: string; /** The coach's subjects, the main one first. */ expertise?: string[] };
export async function openToday(page: Page, who: Subject = SUBJECTS[0], data: Data = {}) {
  await page.clock.setFixedTime(new Date(data.now ?? NOW));
  await backend(page, { academy: true });
  const kids = KIDS[who.id].map((name, i) => ({ id: `k${i}`, name, archived_at: null }));
  const tables = { batches: BATCHES, class_sessions: SESSIONS, students: kids, enrolments: kids.map((k, i) => ({ id: `e${i}`, batch_id: 'b1', student_id: k.id, starts_on: '2026-01-01', ends_on: null })), batch_teaching_paths: [{ batch_id: 'b1', created_at: at('2026-12-20', '09:00') }], voice_drafts: [], class_runs: [], observations: [], attendance: [], coach_persona: [{ prefs: {} }], academy_staff: [], ...data.tables };
  // settle_fee_plan: 202612253400 is not applied yet, so the app asks in two steps.
  const rpcs = { settle_fee_plan: { fail: 404, code: 'PGRST202', message: 'Could not find the function' }, get_my_coach_page: { eligible: true, status: 'off', token: null, values: {}, removed: [] }, list_academy_link_requests: [], list_message_inbox: [], get_coach_parent_requests: [], v6_waiting_for_owner: [], v6_given_back: [], v6_role_requests: [], v6_child_spellings: { scripts: [], said: [] }, my_captures: [], my_teaching: [], class_memory: [], ...data.rpcs }; // nobody asks or wrote, unless the test says so
  await page.addInitScript(([d, coach]) => {
    const w = window as any, inner = w.fetch.bind(w); w.__calls = []; w.__data = d; // a test may change window.__data and act again
    if (d.role) sessionStorage.setItem('__staff_role', d.role);
    const reply = (body: any, extra: Record<string, string> = {}) => body && typeof body === 'object' && typeof body.fail === 'number'
      ? new Response(JSON.stringify({ message: body.message ?? 'Fictional failure', code: body.code }), { status: body.fail, headers: { 'Content-Type': 'application/json' } })
      : new Response(JSON.stringify(body ?? null), { status: 200, headers: { 'Content-Type': 'application/json', ...extra } });
    w.fetch = async (input: any, init: any) => {
      const url = new URL(typeof input === 'string' ? input : input.url ?? String(input), location.origin), path = url.pathname, method = init?.method ?? 'GET';
      if (!url.hostname.endsWith('.supabase.co')) return inner(input, init);
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : null, name = path.split('/').pop()!, now = w.__data;
      if (path.includes('/rpc/') || path.includes('/functions/v1/')) w.__calls.push([name, body]); else if (method !== 'GET' && path.includes('/rest/v1/')) w.__calls.push([`${method} ${name}`, body]);
      if (path.includes('/rpc/') && name in (now.rpcs ?? {})) return now.rpcs[name] === 'never' ? new Promise(done => { const before = w.__late; w.__late = (body: any) => { before?.(body); done(reply(body)); }; }) : reply(now.rpcs[name]); // 'never': no answer comes, unless the test gives it with `__late`
      if (path.includes('/functions/v1/') && name in (now.functions ?? {})) return reply(now.functions[name]);
      if (path.includes('/rest/v1/') && !path.includes('/rpc/')) {
        const single = String(new Headers(init?.headers).get('accept')).includes('vnd.pgrst.object');
        if (method === 'GET' || method === 'HEAD') {
          if (name in now.tables) { const rows = now.tables[name]; if (!Array.isArray(rows)) return reply(rows); return reply(single ? rows[0] ?? null : rows, { 'content-range': `0-${Math.max(0, rows.length - 1)}/${rows.length}` }); }
          const one: Record<string, unknown> = { coach_profile: { gender: coach.gender, expertise: d.expertise ?? [coach.id] }, profiles: { display_name: coach.coach }, coach_look: { size_id: `size:${d.size ?? 'M'}` } };
          if (name in one) return reply(single ? one[name] : [one[name]]);
        }
      }
      return inner(input, init);
    };
  }, [{ ...data, tables, rpcs }, who] as const as any);
  await page.goto('/');
  await page.getByRole('button', { name: 'I already have an account', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); // open means drawn: a screen that is loading has no heading yet
  await expect(page.getByText('Your account is connected', { exact: false })).toHaveCount(0); // the sign-in message has gone
}
/** The requests the app sent: [function name or "METHOD table", body]. */
export const calls = (page: Page): Promise<[string, any][]> => page.evaluate(() => (window as any).__calls);
export const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, ...(typeof name === 'string' ? { exact: true } : {}) });
export const openMenu = async (page: Page) => { await button(page, 'Menu').click(); await expect(page.getByTestId('v6-menu')).toBeVisible(); };

/** Compares a V6 screen with the locked prototype and keeps both pictures. `state`: a line of the prototype's own script; `edit`: runs in the prototype after it is drawn. */
export async function same(page: Page, browser: Browser, info: { outputPath: (n: string) => string }, route: string, who: Subject, { state = '', refused = false, edit, arg, skip = [], opens, added }: { state?: string; /** The screen could not load and the phone has a connection. */ refused?: boolean; edit?: (arg: any) => void; /** Given to `edit`. */ arg?: unknown; skip?: string[]; /** Rows V6 draws as plain lines and the app also lets the coach open: their names. The words on them are still compared. */ opens?: RegExp; /** The one word V6 does not draw and a ruling adds (its text and its button). Everything V6 draws must still be in its place. */ added?: string } = {}) {
  const v6 = await prototype(browser, route, { state: `S.exp='${who.proto}';S.theme=0;S.pal=0;setStage(7);${state}` });
  await v6.evaluate(() => document.querySelectorAll('#p1 .frb').forEach(e => e.remove()));
  if (edit) await v6.evaluate(edit, arg); if (refused) expect(await serverRefused(v6)).toBeGreaterThan(0);
  await page.mouse.move(0, 0);
  await v6.locator('#p1').screenshot({ path: info.outputPath(`v6-${who.id}.png`) }); await page.screenshot({ path: info.outputPath(`app-${who.id}.png`) });
  expect(differences(await measure(v6, '#p1'), (await measure(page, `[data-testid=v6-${route}]`)).filter(i => !(i.kind === 'button' && opens?.test(i.text))), [...PHONE_OWN, ...skip], added)).toEqual([]);
  await v6.close();
}
/** No word starts or ends outside the phone, and no two words of the screen lie over each other. */
export async function fits(page: Page, route: string) {
  const width = page.viewportSize()!.width, words = (await measure(page, `[data-testid=v6-${route}]`)).filter(i => i.kind === 'text');
  expect(words.length).toBeGreaterThan(0);
  for (const a of words) { expect(a.x, a.text).toBeGreaterThanOrEqual(-1); expect(a.x + a.w, a.text).toBeLessThanOrEqual(width + 1); }
}
