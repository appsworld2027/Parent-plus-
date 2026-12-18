// V4+ journey fixtures (lane QA-E2E, P141). Fictional coaches from the V4+ prototype README and 03-MODULE-SPECS:
// Ananya (drawing, 3 batches 4/5/6 PM Mon/Wed/Fri, 60 min), Neha (phonetics, 1 batch Mon 4 PM), Arjun (gymnastics,
// 2 batches Tue/Thu). Times are Asia/Kolkata. No hosted service is called: the V4 transport fixture (e2e/support/backend.ts)
// answers the V4 tables, and this file adds a stand-in for the two things it does not know: the coach's profile name and
// the coach_persona row with its single write path coach_persona_save (same wire shape and merge rules as
// supabase/candidates/202612131800_coach_persona.sql). Everything lives in sessionStorage so a reload keeps it.
import type { Page } from '@playwright/test';
import { backend, login } from '../../../../e2e/support/backend';

export type Slot = { weekday: number; start: string }; // weekday 0 = Sunday; start "HH:MM" Asia/Kolkata
export type CoachBatch = { id: string; name: string; slots: Slot[] };
export type Coach = { key: string; displayName: string; batches: CoachBatch[] };

const id = (n: number) => `00000000-0000-0000-0000-0000000003${String(n).padStart(2, '0')}`;
const MWF = (start: string): Slot[] => [1, 3, 5].map(weekday => ({ weekday, start }));
const TT = (start: string): Slot[] => [2, 4].map(weekday => ({ weekday, start }));

export const ANANYA: Coach = { key: 'ananya', displayName: 'Ananya Rao', batches: [
  { id: id(11), name: 'Fictional Watercolour 4 PM', slots: MWF('16:00') },
  { id: id(12), name: 'Fictional Sketching 5 PM', slots: MWF('17:00') },
  { id: id(13), name: 'Fictional Drawing 6 PM', slots: MWF('18:00') },
] };
export const NEHA: Coach = { key: 'neha', displayName: 'Neha Shah', batches: [
  { id: id(21), name: 'Fictional Jolly Phonics', slots: [{ weekday: 1, start: '16:00' }] },
] };
export const ARJUN: Coach = { key: 'arjun', displayName: 'Arjun Mehta', batches: [
  { id: id(31), name: 'Fictional Gymnastics Juniors', slots: TT('17:00') },
  { id: id(32), name: 'Fictional Gymnastics Seniors', slots: TT('18:00') },
] };

// Scheduled classes for the next 21 days on each batch's weekdays (60 minutes). Computed in the browser so "today" is
// the browser's today, as in the V4 fixture.
// `fromDay` 0 also seeds today's classes (used with a fixed clock for the "attendance unmarked" urgent item, 3.14);
// `noClasses` keeps the batches but schedules nothing (3.04 empty state).
export async function seedCoach(page: Page, coach: Coach, opts: { persona?: Record<string, unknown> | null; fromDay?: number; noClasses?: boolean; pageDraft?: boolean } = {}) {
  await page.addInitScript(({ coach, persona, fromDay, noClasses, pageDraft }) => {
    if (!sessionStorage.getItem('__fictional_roster')) {
      const batches = coach.batches.map(b => ({ id: b.id, name: b.name, room: 'Fictional Studio', monthly_fee_paise: 150000, archived_at: null }));
      sessionStorage.setItem('__fictional_roster', JSON.stringify({ students: [], contacts: [], batches, enrolments: [] }));
      const istDate = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
      const classes: unknown[] = [];
      let n = 0;
      for (let d = fromDay; d <= (noClasses ? -1 : 21); d++) {
        const date = istDate(Date.now() + d * 86_400_000);
        const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
        for (const b of coach.batches) for (const s of b.slots) if (s.weekday === weekday) {
          const start = Date.parse(`${date}T${s.start}:00+05:30`);
          n += 1;
          classes.push({ id: `00000000-0000-0000-0000-${String(500000000000 + n)}`, batch_id: b.id, starts_at: new Date(start).toISOString(),
            ends_at: new Date(start + 3_600_000).toISOString(), room: 'Fictional Studio', status: 'scheduled', attendance_revision: 0 });
        }
      }
      sessionStorage.setItem('__fictional_classes', JSON.stringify({ classes, attendance: {} }));
      if (persona !== undefined) sessionStorage.setItem('__coach_persona', JSON.stringify(persona));
      if (pageDraft) sessionStorage.setItem('__page_draft', '1');
    }
  }, { coach, persona: opts.persona, fromDay: opts.fromDay ?? 1, noClasses: !!opts.noClasses, pageDraft: !!opts.pageDraft });
  await backend(page, { academy: true });
  // Registered after backend(), so this wrapper sees requests first and passes everything else through.
  await page.addInitScript(({ name }) => {
    const inner = window.fetch.bind(window);
    const log = (k: string) => { const c = JSON.parse(sessionStorage.getItem('__v4plus_calls') ?? '[]'); c.push(k); sessionStorage.setItem('__v4plus_calls', JSON.stringify(c)); };
    const reply = (data: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
    const PREFS = ['primary', 'declaredCoachType', 'dismissed', 'originalLook', 'celebratedAt', 'lastSeenAt', 'profileSaved', 'languages'];
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, location.origin);
      if (!url.hostname.endsWith('.supabase.co')) return inner(input, init);
      const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
      if (url.pathname.endsWith('/rest/v1/profiles') && method === 'GET' && (url.searchParams.get('select') ?? '').includes('display_name')) {
        log('GET profiles.display_name'); return reply({ display_name: name });
      }
      if (url.pathname.endsWith('/rest/v1/coach_persona') && method === 'GET') {
        log('GET coach_persona');
        if (sessionStorage.getItem('__persona_fail_read')) return reply({ code: 'PGRST000', message: 'network down (fictional)' }, 503); // journey 197-P161-FIRST failure case
        return reply(JSON.parse(sessionStorage.getItem('__coach_persona') ?? 'null'));
      }
      // Optional private page draft (opts.pageDraft): the coach's own page exists, status off, nothing shared (read-only stand-in).
      if (sessionStorage.getItem('__page_draft') && /\/rest\/v1\/rpc\/(get_my_coach_page|ensure_coach_page_draft)$/.test(url.pathname)) {
        log(url.pathname.split('/').pop()!);
        return reply({ eligible: true, status: 'off', token: null, shared_at: null, version: 1, values: { activity: 'Drawing (sketching)', about: 'Fictional drawing classes for children.', age_group: '', area: '', price_note: '' } });
      }
      // Journey 197-P161-FIRST failure case: the network is off for the classes read (sessionStorage.__fail_classes).
      if (sessionStorage.getItem('__fail_classes') && /\/rest\/v1\/(class_sessions|batches)$/.test(url.pathname) && method === 'GET') return reply({ code: 'PGRST000', message: 'network down (fictional)' }, 503);
      // Teaching path share (candidate 202612141860): versioned publish returns the new version number; parents read it elsewhere.
      if (url.pathname.endsWith('/rest/v1/rpc/publish_teaching_path_versioned')) {
        log('publish_teaching_path_versioned');
        const n = Number(sessionStorage.getItem('__path_version') ?? '0') + 1; sessionStorage.setItem('__path_version', String(n));
        return reply(n);
      }
      // Session plans stand-in (candidate 202612141820): save_session_plan upserts one row per class session; reads filter by eq.<column>.
      if (url.pathname.endsWith('/rest/v1/rpc/save_session_plan')) {
        const b = init?.body ? JSON.parse(String(init.body)) : {};
        log('save_session_plan');
        const rows = JSON.parse(sessionStorage.getItem('__session_plans') ?? '[]');
        const old = rows.find((r: { session_id: string }) => r.session_id === b.session);
        const version = old ? old.version + 1 : 1;
        const row = { id: old?.id ?? `00000000-0000-0000-0000-${String(700000000000 + rows.length + 1)}`, session_id: b.session, batch_id: b.batch, status: b.plan_status, version, plan: b.plan, source_plan_id: b.source ?? null, updated_at: new Date().toISOString() };
        sessionStorage.setItem('__session_plans', JSON.stringify([...rows.filter((r: { id: string }) => r.id !== row.id), row]));
        return reply(version);
      }
      if (url.pathname.endsWith('/rest/v1/session_plans') && method === 'GET') {
        log('GET session_plans');
        let rows = JSON.parse(sessionStorage.getItem('__session_plans') ?? '[]') as Record<string, unknown>[];
        for (const [k, v] of url.searchParams) if (v.startsWith('eq.')) rows = rows.filter(r => String(r[k]) === v.slice(3));
        const accept = new Headers(init?.headers).get('accept') ?? '';
        if (accept.includes('vnd.pgrst.object')) return rows.length ? reply(rows[0]) : reply({ code: 'PGRST116', message: 'no rows', details: 'The result contains 0 rows' }, 406);
        return reply(rows.slice(0, Number(url.searchParams.get('limit') ?? 1000)));
      }
      if (url.pathname.endsWith('/rest/v1/rpc/coach_persona_save')) {
        if (sessionStorage.getItem('__persona_refuse_all')) return reply({ code: 'PGRST000', message: 'network down (fictional)' }, 503); // journey 197-P161-CARDS failure case
        const patch = (init?.body ? JSON.parse(String(init.body)) : {}).patch ?? {};
        log(`coach_persona_save ${Object.keys(patch).sort().join(',')}`);
        // 1.09: until candidate 202612160109 is applied the server refuses `language` (journey 197-109 failure case: sessionStorage.__persona_refuse_language).
        if ('language' in patch && sessionStorage.getItem('__persona_refuse_language')) return reply({ code: '22023', message: 'Invalid persona' }, 400);
        const row = JSON.parse(sessionStorage.getItem('__coach_persona') ?? 'null') ?? { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: {} };
        if ('language' in patch) row.language = patch.language ?? 'en';
        if ('displayName' in patch) row.display_name = patch.displayName ?? '';
        if ('avatar' in patch) row.avatar = patch.avatar ?? {};
        if ('themeKey' in patch) row.theme_key = patch.themeKey;
        if ('coachType' in patch) row.coach_type = patch.coachType;
        for (const k of PREFS) if (k in patch) {
          const stored = k === 'declaredCoachType' ? 'coachType' : k;
          delete row.prefs[stored];
          if (patch[k] !== null) row.prefs[stored] = patch[k];
        }
        sessionStorage.setItem('__coach_persona', JSON.stringify(row));
        return reply(null, 204);
      }
      return inner(input, init);
    };
  }, { name: coach.displayName });
}

export async function signIn(page: Page) { await login(page); }
export const v4plusCalls = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('__v4plus_calls') ?? '[]') as string[]);
export const storedPersona = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('__coach_persona') ?? 'null') as
  { prefs: Record<string, unknown> } | null);
