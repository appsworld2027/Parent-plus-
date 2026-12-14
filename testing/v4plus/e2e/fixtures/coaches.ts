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
export async function seedCoach(page: Page, coach: Coach, opts: { persona?: Record<string, unknown> | null; fromDay?: number; noClasses?: boolean } = {}) {
  await page.addInitScript(({ coach, persona, fromDay, noClasses }) => {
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
    }
  }, { coach, persona: opts.persona, fromDay: opts.fromDay ?? 1, noClasses: !!opts.noClasses });
  await backend(page, { academy: true });
  // Registered after backend(), so this wrapper sees requests first and passes everything else through.
  await page.addInitScript(({ name }) => {
    const inner = window.fetch.bind(window);
    const log = (k: string) => { const c = JSON.parse(sessionStorage.getItem('__v4plus_calls') ?? '[]'); c.push(k); sessionStorage.setItem('__v4plus_calls', JSON.stringify(c)); };
    const reply = (data: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
    const PREFS = ['primary', 'declaredCoachType', 'dismissed', 'originalLook', 'celebratedAt', 'lastSeenAt'];
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, location.origin);
      if (!url.hostname.endsWith('.supabase.co')) return inner(input, init);
      const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
      if (url.pathname.endsWith('/rest/v1/profiles') && method === 'GET' && (url.searchParams.get('select') ?? '').includes('display_name')) {
        log('GET profiles.display_name'); return reply({ display_name: name });
      }
      if (url.pathname.endsWith('/rest/v1/coach_persona') && method === 'GET') {
        log('GET coach_persona'); return reply(JSON.parse(sessionStorage.getItem('__coach_persona') ?? 'null'));
      }
      if (url.pathname.endsWith('/rest/v1/rpc/coach_persona_save')) {
        const patch = (init?.body ? JSON.parse(String(init.body)) : {}).patch ?? {};
        log(`coach_persona_save ${Object.keys(patch).sort().join(',')}`);
        const row = JSON.parse(sessionStorage.getItem('__coach_persona') ?? 'null') ?? { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: {} };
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
