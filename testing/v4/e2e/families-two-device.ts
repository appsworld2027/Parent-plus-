// V3 two-device harness: one shared, in-memory families backend for a coach browser and one or more parent browsers.
// Each browser keeps the existing page fixtures (e2e/support/backend, classMediaBackend, parentBackend) for everything else;
// only the calls that cross devices (invite, claim, approve, updates, links, push) go to this Node-side store through an
// exposed function. The store copies the database rules proven in testing/v4/db/families (S-13, S-14, S-41) and
// supabase/migrations/202612051200 and 202612051201; the push text comes from the real notify-batch payload module.
// Fictional data only; no request leaves the test machine.
import { expect, type Browser, type BrowserContext, type Page, type TestInfo } from '@playwright/test';
import { pushPayload } from '../../../supabase/functions/notify-batch/payload';
import { classMediaBackend } from '../../../e2e/support/classMediaBackend';
import { parentBackend } from '../../../e2e/support/parentBackend';

export const COACH = { id: '00000000-0000-0000-0000-000000000001', email: 'coach@example.test' };
export const PARENT = { id: '00000000-0000-0000-0000-000000000002', email: 'parent@example.test' };
export const OTHER_PARENT = { id: '00000000-0000-0000-0000-000000000003', email: 'other@example.test' };
export const RIA = '00000000-0000-0000-0000-000000000021', KABIR = '00000000-0000-0000-0000-000000000022';
const BATCH = '00000000-0000-0000-0000-000000000031', ACADEMY_NAME = 'Fictional Test Academy';
const DAY = 86_400_000, HELD_DAYS = 30, INVITE_HOURS = 48;

type Account = typeof COACH;
type Child = { id: string; family_id: string; name: string; born_on: string | null };
type Family = { id: string; owner_id: string; parent_name: string };
type Ctx = { user: string; email: string; children?: Child[]; families?: Family[]; students?: { id: string; name: string }[] };
type Req = { endpoint: string; method: string; query: string; body: string; ctx: Ctx; extra?: { note?: string; ids?: string[] } };
type Res = { status: number; body?: unknown; passthrough?: true };
type Request = { id: string; student_id: string; child_id: string; parent_user_id: string; guardian_email: string; parent_name: string; child_name: string; born_on: string | null; status: 'pending' | 'approved' | 'rejected' | 'cancelled'; link_id: string | null; requested_at: string };
type Link = { id: string; student_id: string; child_id: string; parent_user_id: string; active: boolean; academy_id: string; academy_name: string; student_name: string; pushed_at?: number };
type Handoff = { id: string; student_id: string; note: string; state: 'awaiting_parent_link' | 'available_to_parent' | 'cancelled' | 'expired'; reviewed_at: string };
export type Push = { endpoint: string; payload: { title: string; body: string; url: string } };

const err = (code: string, status = 400): Res => ({ status, body: { code, message: 'Fictional refusal' } });
const ok = (body: unknown): Res => ({ status: 200, body });
const uuid = () => crypto.randomUUID();
const hex64 = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), v => v.toString(16).padStart(2, '0')).join('');
const eq = (q: URLSearchParams, k: string) => q.get(k)?.replace(/^eq\./, '');

/** One shared backend for all devices in a test. Read its arrays directly in assertions (pushes, calls, handoffs). */
export function familiesStore(now: () => number = Date.now) {
  const invites = new Map<string, { student: string; email: string; used: boolean; revoked: boolean; expires: number }>();
  const requests: Request[] = [], links: Link[] = [], handoffs: Handoff[] = [], subs = new Map<string, string[]>();
  const pushes: Push[] = [], calls: { device: string; endpoint: string; status: number }[] = [];
  const studentName = (ctx: Ctx, id: string) => ctx.students?.find(s => s.id === id)?.name ?? 'Student';
  const activeLink = (student: string) => links.find(l => l.active && l.student_id === student);
  const held = (h: Handoff) => h.state === 'awaiting_parent_link' && Date.parse(h.reviewed_at) + HELD_DAYS * DAY > now();
  const isCoach = (c: Ctx) => c.user === COACH.id;

  function handle(r: Req): Res {
    const q = new URLSearchParams(r.query), p = r.body ? JSON.parse(r.body) : {}, c = r.ctx;
    switch (r.endpoint) {
      case 'get_coach_families': {
        if (!isCoach(c)) return err('42501', 403);
        return ok((c.students ?? []).map(s => {
          const link = activeLink(s.id), pending = requests.find(x => x.student_id === s.id && x.status === 'pending');
          const waiting = handoffs.filter(h => h.student_id === s.id && held(h)).sort((a, b) => a.reviewed_at.localeCompare(b.reviewed_at));
          const invited = [...invites.values()].some(i => i.student === s.id && !i.used && !i.revoked && i.expires > now());
          return { student_id: s.id, student_name: s.name, status: link ? 'connected' : pending ? 'requested' : invited ? 'invited' : 'not_invited', link_id: link?.id ?? null, request_id: pending?.id ?? null, held_count: link ? 0 : waiting.length, oldest_held_expires_at: !link && waiting[0] ? new Date(Date.parse(waiting[0].reviewed_at) + HELD_DAYS * DAY).toISOString() : null };
        }));
      }
      case 'issue_parent_link_invite': {
        if (!isCoach(c)) return err('42501', 403);
        if (!/^\S+@\S+\.\S+$/.test(String(p.guardian_email ?? ''))) return err('22023');
        for (const i of invites.values()) if (i.student === p.target_student && !i.used) i.revoked = true; // replaces older unused invitations
        const code = hex64(); invites.set(code, { student: p.target_student, email: String(p.guardian_email).trim().toLowerCase(), used: false, revoked: false, expires: now() + INVITE_HOURS * 3600_000 });
        return ok(code);
      }
      case 'preview_parent_link': case 'claim_parent_link': {
        const i = invites.get(String(p.invite_code ?? ''));
        if (!i || i.revoked || i.expires <= now() || i.email !== c.email) return err('22023');
        if (i.used) { const again = requests.find(x => x.parent_user_id === c.user && x.student_id === i.student && x.child_id === p.target_child && x.status === 'pending'); return again && r.endpoint === 'claim_parent_link' ? ok(again.id) : err('22023'); }
        if (r.endpoint === 'preview_parent_link') return ok({ academy_name: ACADEMY_NAME, student_name: studentName(c, i.student) });
        const child = c.children?.find(x => x.id === p.target_child), family = child && c.families?.find(f => f.id === child.family_id && f.owner_id === c.user);
        if (!child || !family) return err('42501', 403); // a child outside the caller's own family is refused
        const req: Request = { id: uuid(), student_id: i.student, child_id: child.id, parent_user_id: c.user, guardian_email: c.email, parent_name: family.parent_name, child_name: child.name, born_on: child.born_on, status: 'pending', link_id: null, requested_at: new Date(now()).toISOString() };
        requests.push(req); i.used = true; return ok(req.id);
      }
      case 'get_coach_parent_requests':
        if (!isCoach(c)) return err('42501', 403);
        return ok(requests.filter(x => x.status === 'pending').map(x => ({ ...x, student_name: studentName(c, x.student_id) })));
      case 'get_parent_connection_requests': return ok(requests.filter(x => x.parent_user_id === c.user));
      case 'cancel_parent_connection_request': { const x = requests.find(y => y.id === p.target_request && y.parent_user_id === c.user); if (!x || x.status !== 'pending') return err('22023'); x.status = 'cancelled'; return ok(null); }
      case 'review_parent_connection_request': {
        if (!isCoach(c)) return err('42501', 403);
        const x = requests.find(y => y.id === p.target_request); if (!x || x.status !== 'pending') return err('22023');
        if (!p.approve) { x.status = 'rejected'; return ok(null); }
        const link: Link = { id: uuid(), student_id: x.student_id, child_id: x.child_id, parent_user_id: x.parent_user_id, active: true, academy_id: 'academy-test', academy_name: ACADEMY_NAME, student_name: studentName(c, x.student_id) };
        links.push(link); x.status = 'approved'; x.link_id = link.id;
        // Held updates: delivered on connect while younger than 30 days, otherwise expired (trigger expire_stale_handoff).
        for (const h of handoffs) if (h.student_id === x.student_id && h.state === 'awaiting_parent_link') h.state = held(h) ? 'available_to_parent' : 'expired';
        return ok(link.id);
      }
      case 'disconnect_parent_link': {
        if (!isCoach(c)) return err('42501', 403);
        const l = links.find(y => y.id === p.target_link && y.active); if (!l) return err('22023');
        l.active = false; for (const h of handoffs) if (h.student_id === l.student_id) h.state = 'cancelled'; // access ends at once; nothing old revives
        return ok(null);
      }
      case 'parent_coach_links':
        return ok(links.filter(l => l.active && (isCoach(c) ? (!eq(q, 'student_id') || l.student_id === eq(q, 'student_id')) : l.parent_user_id === c.user)));
      case 'get_parent_coach_connections': return ok(links.filter(l => l.active && l.parent_user_id === c.user));
      case 'get_parent_media_permissions': return ok(links.filter(l => l.active && l.parent_user_id === c.user).map(l => ({ link_id: l.id, allow_photos: false, allow_videos: false, allow_parent_sharing: false, source: 'parent_account', recorded_at: new Date(now()).toISOString() })));
      case 'parent_feedback_feed':
        return ok(handoffs.filter(h => h.state === 'available_to_parent').flatMap(h => links.filter(l => l.active && l.parent_user_id === c.user && l.student_id === h.student_id)
          .map(l => ({ id: h.id, child_id: l.child_id, reviewed_at: h.reviewed_at, snapshot: { schema_version: 1, note: h.note, academy_name: l.academy_name, student_name: l.student_name, recorded_at: h.reviewed_at, session_id: null, media_ids: [] } }))));
      case 'parent_feedback_handoffs': {
        if (!eq(q, 'student_id')) return { status: 0, passthrough: true };
        if (!isCoach(c)) return ok([]);
        return ok(handoffs.filter(h => h.student_id === eq(q, 'student_id') && h.state === 'available_to_parent').map(h => ({ id: h.id, state: h.state, reviewed_at: h.reviewed_at, snapshot: { note: h.note } })));
      }
      case 'queue_parent_feedback': {
        // The page's own fixture already answered with handoff ids; record one shared update per selected child.
        for (const [n, student] of (p.selected_students as string[]).entries()) {
          const id = r.extra?.ids?.[n] ?? uuid(); if (handoffs.some(h => h.id === id)) continue;
          handoffs.push({ id, student_id: student, note: r.extra?.note ?? '', state: activeLink(student) ? 'available_to_parent' : 'awaiting_parent_link', reviewed_at: new Date(now()).toISOString() });
        }
        return ok(r.extra?.ids ?? []);
      }
      case 'save_push_subscription': subs.set(c.user, [...new Set([...(subs.get(c.user) ?? []), String(p.push_endpoint)])]); return { status: 204 };
      case 'remove_push_subscription': subs.set(c.user, (subs.get(c.user) ?? []).filter(e => e !== p.push_endpoint)); return { status: 204 };
      case 'notify-batch': {
        if (p.action !== 'connected') return { status: 0, passthrough: true };
        const l = links.find(y => y.id === p.link_id && y.active);
        if (!isCoach(c) || !l) return { status: 403, body: { error: 'Not available' } };
        // Migration 1201: only when a delivered update exists, and at most once an hour per link.
        if (!handoffs.some(h => h.student_id === l.student_id && h.state === 'available_to_parent') || (l.pushed_at && now() - l.pushed_at < 3600_000)) return ok({ sent: 0, failed: 0 });
        l.pushed_at = now(); const targets = subs.get(l.parent_user_id) ?? [];
        for (const endpoint of targets) pushes.push({ endpoint, payload: pushPayload() });
        return ok({ sent: targets.length, failed: 0 });
      }
    }
    return { status: 0, passthrough: true };
  }
  return { handle, invites, requests, links, handoffs, subs, pushes, calls };
}
export type FamiliesStore = ReturnType<typeof familiesStore>;

const SHARED = ['get_coach_families', 'issue_parent_link_invite', 'preview_parent_link', 'claim_parent_link', 'get_coach_parent_requests', 'get_parent_connection_requests', 'cancel_parent_connection_request', 'review_parent_connection_request', 'disconnect_parent_link', 'parent_coach_links', 'get_parent_coach_connections', 'get_parent_media_permissions', 'parent_feedback_feed', 'parent_feedback_handoffs', 'queue_parent_feedback', 'save_push_subscription', 'remove_push_subscription', 'notify-batch'];

/** Two students in one batch (Fictional Ria, Fictional Kabir) so "only own child's update" can be checked. Seeded once per tab. */
async function seedRoster(page: Page) {
  await page.addInitScript(({ RIA, KABIR, BATCH }) => {
    if (sessionStorage.getItem('__fictional_roster')) return;
    sessionStorage.setItem('__fictional_roster', JSON.stringify({ students: [{ id: RIA, name: 'Fictional Ria', age_years: 6, archived_at: null }, { id: KABIR, name: 'Fictional Kabir', age_years: 7, archived_at: null }], contacts: [],
      batches: [{ id: BATCH, name: 'Fictional Clay Class', room: 'Room 1', monthly_fee_paise: 250000, archived_at: null }],
      enrolments: [{ id: '00000000-0000-0000-0000-000000000041', student_id: RIA, batch_id: BATCH, starts_on: '2020-01-01', ends_on: null }, { id: '00000000-0000-0000-0000-000000000042', student_id: KABIR, batch_id: BATCH, starts_on: '2020-01-01', ends_on: null }] }));
  }, { RIA, KABIR, BATCH });
}

/** The parent's own family (children Ria and Dev, as in the S-13 fixture). Stays in this parent's browser only. */
async function seedFamily(page: Page, who: Account, children: string[]) {
  await page.addInitScript(({ who, children }) => {
    if (sessionStorage.getItem('__fictional_parent')) return;
    const family = `family-${who.id.slice(-2)}`;
    sessionStorage.setItem('__fictional_parent', JSON.stringify({ requests: [], inviteEmails: {}, families: [{ id: family, owner_id: who.id, name: 'Fictional Family', parent_name: 'Fictional Parent', timezone: 'Asia/Kolkata' }],
      children: children.map((name, n) => ({ id: `${family}-child-${n}`, family_id: family, name, born_on: null, color: n ? 'mint' : 'sun', archived_at: null })), moments: [], todos: [], events: [], links: [], permissions: [], invites: {}, loseMoment: false, missing: false, writes: [] }));
  }, { who, children });
}

/** Fakes Notification / serviceWorker / PushManager (as e2e/web-push.spec.ts) so the real subscribe flow runs. */
async function fakePush(page: Page, endpoint: string) {
  await page.addInitScript(endpoint => {
    let sub: { endpoint: string; toJSON: () => unknown; unsubscribe: () => Promise<boolean> } | null = null, state = 'default';
    const N = function () {} as unknown as { permission: string; requestPermission: () => Promise<string> };
    Object.defineProperty(N, 'permission', { get: () => state }); N.requestPermission = async () => (state = 'granted');
    (window as unknown as { Notification: unknown }).Notification = N; (window as unknown as { PushManager: unknown }).PushManager = function () {};
    const reg = { pushManager: { getSubscription: async () => sub, subscribe: async () => (sub = { endpoint, toJSON: () => ({ endpoint, keys: { p256dh: 'fictional-p256dh-key', auth: 'fictional-auth-secret' } }), unsubscribe: async () => { sub = null; return true; } }) } };
    Object.defineProperty(navigator, 'serviceWorker', { value: { register: async () => reg, getRegistration: async () => reg, ready: Promise.resolve(reg) }, configurable: true });
  }, endpoint);
}

/** Outermost fetch wrapper (registered last): auth for this device's account, and the shared endpoints to the store. */
async function bridge(page: Page, store: FamiliesStore, device: string, who: Account) {
  await page.exposeFunction('__familiesShared', (r: Req) => { const res = store.handle({ ...r, ctx: { ...r.ctx, user: who.id, email: who.email } }); store.calls.push({ device, endpoint: r.endpoint, status: res.status }); return res; });
  await page.addInitScript(({ SHARED, who, device }) => {
    const inner = window.fetch.bind(window);
    const reply = (body: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (raw.startsWith('blob:') || raw.startsWith('data:')) return inner(input, init);
      const url = new URL(raw, location.origin); if (!url.hostname.endsWith('.supabase.co')) return inner(input, init);
      const endpoint = url.pathname.split('/').at(-1) ?? '', method = init?.method ?? (input instanceof Request ? input.method : 'GET'), body = init?.body ? String(init.body) : '';
      if (device !== 'coach' && (endpoint === 'token' || endpoint === 'user')) {
        const exp = Math.floor(Date.now() / 1000) + 3600, part = (v: object) => btoa(JSON.stringify(v)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
        const user = { id: who.id, email: who.email, aud: 'authenticated', role: 'authenticated', email_confirmed_at: '2026-01-01T00:00:00Z', created_at: '2026-01-01T00:00:00Z', app_metadata: {}, user_metadata: {}, identities: [] };
        return reply(endpoint === 'user' ? user : { access_token: `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: who.id, exp })}.fictional_signature`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'fictional-refresh-token', user });
      }
      if (!SHARED.includes(endpoint)) return inner(input, init);
      const w = window as unknown as { __coachFixture?: { roster: { students: { id: string; name: string }[] }; observations: { id: string; note: string }[] }; __parentFixture?: { children: unknown[]; families: unknown[] }; __familiesShared: (r: unknown) => Promise<{ status: number; body?: unknown; passthrough?: true }> };
      const ctx = { students: w.__coachFixture?.roster.students.map(s => ({ id: s.id, name: s.name })), children: w.__parentFixture?.children, families: w.__parentFixture?.families };
      let extra: { note?: string; ids?: string[] } | undefined;
      if (endpoint === 'queue_parent_feedback') { // the page fixture keeps its own review state; the update itself is shared
        const own = await inner(input, init); if (!own.ok) return own;
        const p = JSON.parse(body); extra = { ids: await own.clone().json(), note: w.__coachFixture?.observations.find(o => o.id === p.target_observation)?.note };
      }
      const res = await w.__familiesShared({ endpoint, method, query: url.search, body, ctx, extra });
      return res.passthrough ? inner(input, init) : reply(res.body ?? null, res.status);
    };
  }, { SHARED, who, device });
}

/** The coach's phone: the usual coach fixtures with two students, plus the shared families store. */
export async function coachDevice(context: BrowserContext, store: FamiliesStore): Promise<Page> {
  const page = await context.newPage(); await seedRoster(page); await classMediaBackend(page); await bridge(page, store, 'coach', COACH); return page;
}
/** A parent's phone: own family (children Ria and Dev), browser push faked, the shared families store. */
export async function parentDevice(context: BrowserContext, store: FamiliesStore, who: Account, push: string): Promise<Page> {
  const page = await context.newPage(); await fakePush(page, push); await seedRoster(page); await seedFamily(page, who, ['Ria', 'Dev']); await parentBackend(page); await bridge(page, store, who === PARENT ? 'parent' : 'other-parent', who); return page;
}

// Page steps shared by the two-device spec and the V3 screenshot capture.
export async function contexts(browser: Browser, info: TestInfo, n: number) {
  const { baseURL, viewport, launchOptions: _ } = info.project.use as { baseURL?: string; viewport?: { width: number; height: number }; launchOptions?: unknown };
  return Promise.all(Array.from({ length: n }, () => browser.newContext({ baseURL, viewport: viewport ?? { width: 412, height: 915 } })));
}
export async function signInParent(page: Page, email: string) {
  await page.goto('/parent'); await expect(page.getByText('Welcome to Parent Plus', { exact: true })).toBeVisible();
  await page.getByLabel('Email address', { exact: true }).fill(email); await page.getByLabel('Password', { exact: true }).fill('FictionalParentPassword123');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Choose child Ria', exact: true })).toBeVisible();
}
export async function sendUpdate(coach: Page, child: string, note: string) {
  // A fresh Post screen for each update (the screen keeps the last recorded note open); session and fixtures survive the reload.
  await coach.reload(); await coach.getByRole('tab', { name: 'Collect Feedback', exact: true }).click();
  const batch = coach.getByRole('combobox', { name: 'Feedback batch', exact: true }); await expect(batch).toBeEnabled();
  await batch.selectOption('00000000-0000-0000-0000-000000000031');
  await coach.getByRole('button', { name: 'One child', exact: true }).click(); await coach.getByRole('button', { name: child, exact: true }).click();
  await coach.getByRole('textbox', { name: 'Observation text', exact: true }).fill(note);
  await coach.getByRole('button', { name: 'Save', exact: true }).click();
  await coach.getByRole('button', { name: 'Review and share to Parent', exact: true }).click();
  await coach.getByRole('checkbox', { name: 'I reviewed the feedback, recipients and media for parents', exact: true }).check();
  await coach.getByRole('button', { name: 'Share approved feedback to Parent', exact: true }).click();
}
export async function openFamilies(coach: Page) {
  await coach.getByRole('tab', { name: 'Today', exact: true }).click();
  await coach.getByRole('button', { name: /families connected\. Open Families$/ }).click();
  await expect(coach.getByRole('heading', { name: 'Families connected', exact: true })).toBeVisible();
}
export async function claim(parent: Page, code: string, child: string) {
  await parent.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
  await parent.getByRole('button', { name: 'Connect a coach', exact: true }).click();
  await parent.getByLabel('Coach invitation code', { exact: true }).fill(code);
  await parent.getByRole('combobox', { name: 'Child receiving this feedback', exact: true }).selectOption({ label: child });
  await parent.getByRole('button', { name: 'Review coach invitation', exact: true }).click();
}
export async function invite(coach: Page, previous = ''): Promise<string> {
  await coach.getByLabel('Invitation guardian email', { exact: true }).fill(PARENT.email);
  const checked = coach.getByRole('checkbox', { name: 'I checked the intended guardian email', exact: true });
  if (await checked.getAttribute('aria-checked') !== 'true') await checked.click();
  await expect(checked).toHaveAttribute('aria-checked', 'true');
  await coach.getByRole('button', { name: 'Create Parent invitation', exact: true }).click();
  const code = coach.getByLabel('Parent invitation code', { exact: true }); await expect(code).toHaveText(/^[0-9a-f]{64}$/);
  if (previous) await expect(code).not.toHaveText(previous);
  return (await code.textContent())!.trim();
}
