// W2.3 follow-up (P126 QA M1, M3; role fail closed): the personalised Today loader. Fictional data; every source is injected.
// M1: stored persona, declared coach type and behaviour (celebrated, last seen, dismissals) reach the context, and the first
// class taught (older than the ±30-day schedule window) makes "established" reachable. M3: unmarked attendance and held
// updates reach the urgent strip, not only overdue fees. Role: a missing role is treated as Coach (same rule as appRole).
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { buildContext, composeFeed } from '../../src/experience';
import { derivePersona } from '../../src/persona';
import { loadPersonalInput, type PersonalDeps } from '../../src/today/TodayTop';
import { addDays, ananya, NOW, session } from '../v4plus/fixtures';

const academy = { id: 'academy-fictional', timezone: 'Asia/Kolkata', role: 'owner' as const };
// Ananya's Monday classes (16:00, 17:00, 18:00) have ended; now is 19:30 IST and attendance was never saved (revision 0).
const EVENING = new Date('2026-12-14T14:00:00Z');
const deps = (over: Partial<PersonalDeps> = {}): PersonalDeps => ({
  roster: async () => ({ batches: ananya.batches, students: [{ archived_at: null }, { archived_at: '2026-01-01' }] }),
  sessions: async () => ananya.sessions,
  ...over,
});
const load = (over: Partial<PersonalDeps> = {}, extra: Partial<Parameters<typeof loadPersonalInput>[0]> = {}) =>
  loadPersonalInput({ academy, coachName: 'Ananya Rao', now: EVENING, heldUpdates: 0, overdueFees: 0, ...extra }, deps(over));

describe('M3: urgent class work from real sources', () => {
  it('a class that ended without attendance → "Mark attendance" above the hero', async () => {
    const f = composeFeed(buildContext(await load()));
    expect(f.urgent.map(u => u.kind)).toContain('attendance_unmarked');
    expect(f.urgent[0].title).toBe('Mark attendance for 3 classes');
  });
  it('saved attendance, cancelled and future classes are not counted', async () => {
    const marked = ananya.sessions.map(s => ({ ...s, attendance_revision: 1 }));
    expect((await load({ sessions: async () => marked })).operational.find(o => o.kind === 'attendance_unmarked')!.count).toBe(0);
    const cancelled = ananya.sessions.map(s => ({ ...s, status: 'cancelled' as const }));
    expect((await load({ sessions: async () => cancelled })).operational.find(o => o.kind === 'attendance_unmarked')!.count).toBe(0);
    expect((await load({}, { now: NOW })).operational.find(o => o.kind === 'attendance_unmarked')!.count).toBe(0);
  });
  it('held updates and overdue fees from the app reach the strip, in the fixed order', async () => {
    const f = composeFeed(buildContext(await load({}, { heldUpdates: 2, overdueFees: 1 })));
    expect(f.urgent.map(u => u.title)).toEqual(['Mark attendance for 3 classes', '2 updates are waiting for you', '1 fee is overdue']);
  });
  it('active students only are counted', async () => {
    expect((await load()).studentCount).toBe(1);
  });
});

describe('role: consistent with appRole, fail closed', () => {
  it('a missing or unknown role is an academy coach (least privilege), never an owner', async () => {
    for (const role of [undefined, 'superuser'] as const) {
      const i = await load({}, { academy: { id: 'a', timezone: 'Asia/Kolkata', role: role as never } });
      expect(i.persona.coachType).toBe('academy_employed');
    }
    expect((await load({}, { academy: { ...academy, role: 'owner' } })).persona.coachType).toBe('independent');
    expect((await load({}, { academy: { ...academy, role: 'admin' } })).persona.coachType).toBe('academy_employed');
  });
});

describe('M1: stored persona, declared coach type and behaviour', () => {
  const stored = derivePersona({ profileName: 'Ananya Rao', batches: ananya.batches, overrides: { avatar: { style: 'female', prop: 'palette' }, themeKey: 'rose' } });
  it('the stored look and the declared coach type reach the context (home tutor gets the travel card)', async () => {
    const i = await load({ persona: async () => ({ persona: stored, declaredCoachType: 'home_tutor', prefs: {} }) });
    expect(i.persona.avatar).toEqual({ style: 'female', prop: 'palette' });
    expect(i.declaredCoachType).toBe('home_tutor');
    expect(composeFeed(buildContext(i)).sections.map(c => c.type)).toContain('travel');
  });
  it('a failed persona read falls back to the derived persona (Today still renders)', async () => {
    const i = await load({ persona: async () => { throw new Error('offline'); } });
    expect(i.persona.displayName).toBe('Ananya');
    expect(i.declaredCoachType).toBeUndefined();
  });
  it('a stored celebration is not shown again; last seen 20 days ago → welcome back', async () => {
    const i = await load({
      persona: async () => ({ persona: stored, declaredCoachType: null, prefs: { celebratedAt: '2026-12-01T10:00:00Z', lastSeenAt: '2026-11-24T10:00:00Z' } }),
      behaviour: prefs => ({ celebratedAt: prefs.celebratedAt as string, lastSeenAt: prefs.lastSeenAt as string, dismissed: [] }),
    });
    const f = composeFeed(buildContext({ ...i, now: NOW }));
    expect(f.sections.map(c => c.type)).not.toContain('celebration');
    expect(f.stage.kind).toBe('welcomeBack');
  });
  it('a first class taught 70 days ago (outside the schedule window) makes the coach established', async () => {
    const i = await load({ firstTaughtAt: async () => `${addDays('2026-12-14', -70)}T11:30:00.000Z` }, { now: NOW });
    expect(buildContext(i).lifecycle).toBe('established');
    const none = await load({ firstTaughtAt: async () => null }, { now: NOW });
    expect(buildContext(none).lifecycle).toBe('new');
  });
  it('a failing optional source never fails the load', async () => {
    const i = await load({ behaviour: () => { throw new Error('bad prefs'); }, firstTaughtAt: async () => { throw new Error('down'); },
      persona: async () => ({ persona: stored, declaredCoachType: null, prefs: {} }) }, { now: NOW });
    expect(i.behaviour).toEqual({ opened: [], dismissed: [], ideas: [] });
    expect(buildContext(i).lifecycle).toBe('new');
  });
  it('the roster or schedule failing fails the load (the caller shows the error card with Try again)', async () => {
    await expect(load({ roster: async () => { throw new Error('down'); } })).rejects.toThrow();
  });
  it('declared coach types other than the five are ignored', async () => {
    const i = await load({ persona: async () => ({ persona: stored, declaredCoachType: 'robot', prefs: {} }) });
    expect(buildContext(i).coachVariant).toBe('independent');
  });
  it('taught-before date from the context: lifecycle rule unchanged at the edges', () => {
    const at = (days: number) => `${addDays('2026-12-14', -days)}T03:30:00.000Z`;
    const base = { coachId: 'c', persona: stored, now: NOW, timezone: 'Asia/Kolkata', batches: ananya.batches, sessions: [session('a1', '2026-12-21', '16:00')], holidays: [],
      studentCount: 1, behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'none' as const };
    expect(buildContext({ ...base, firstTaughtAt: at(55) }).lifecycle).toBe('active');
    expect(buildContext({ ...base, firstTaughtAt: at(56) }).lifecycle).toBe('established');
  });
});

// After #447: the real L3 functions behind the injected sources (fake client; fictional rows only).
import { personalDepsFor, personalPersistFor } from '../../src/today/TodayTop';
const fakeClient = (opts: { rpcError?: boolean; personaError?: boolean } = {}) => {
  const calls: { name: string; args: unknown }[] = [];
  const chain = (result: unknown) => { const b: Record<string, unknown> = {}; for (const m of ['select', 'eq', 'neq', 'lte', 'order']) b[m] = () => b;
    b.maybeSingle = async () => result; b.limit = async () => result; return b; };
  return { calls, client: {
    from: (t: string) => t === 'coach_persona'
      ? chain(opts.personaError ? { data: null, error: { message: 'x' } } : { data: { display_name: 'Ananya', avatar: { style: 'female', prop: 'brush' }, theme_key: 'rose', coach_type: null,
          prefs: { coachType: 'home_tutor', celebratedAt: '2026-12-01T10:00:00.000Z', lastSeenAt: '2026-11-20T10:00:00.000Z', dismissed: [] } }, error: null })
      : chain({ data: [{ ends_at: '2026-09-01T10:00:00.000Z' }], error: null }),
    rpc: async (name: string, args?: Record<string, unknown>) => { calls.push({ name, args }); return { data: null, error: opts.rpcError ? { message: 'x' } : null }; },
  } };
};

describe('wired to L3 (persona, behaviour, first class taught, saves)', () => {
  it('stored look, declared home tutor, last seen and first class taught reach the context', async () => {
    const { client } = fakeClient();
    const i = await loadPersonalInput({ academy, coachName: 'Ananya Rao', now: NOW, heldUpdates: 0, overdueFees: 0 }, { ...deps(), ...personalDepsFor(client as never, 'user-1') });
    expect(i.persona.themeKey).toBe('rose');
    expect(i.persona.avatar).toEqual({ style: 'female', prop: 'brush' });
    expect(i.declaredCoachType).toBe('home_tutor');
    expect(i.behaviour).toMatchObject({ celebratedAt: '2026-12-01T10:00:00.000Z', lastSeenAt: '2026-11-20T10:00:00.000Z' });
    expect(i.firstTaughtAt).toBe('2026-09-01T10:00:00.000Z');
    const ctx = buildContext(i);
    expect(ctx.coachVariant).toBe('home_tutor');
    expect(ctx.lifecycle).toBe('returning');
  });
  it('a failed persona read keeps the derived persona; nothing declared', async () => {
    const { client } = fakeClient({ personaError: true });
    const i = await loadPersonalInput({ academy, coachName: 'Ananya Rao', now: NOW, heldUpdates: 0, overdueFees: 0 }, { ...deps(), ...personalDepsFor(client as never, 'user-1') });
    expect(i.persona.themeKey).toBe('peach');
    expect(i.declaredCoachType).toBeUndefined();
  });
  it('seen, celebrated and "Not now" save through coach_persona_save; a failed save reports false', async () => {
    const { client, calls } = fakeClient();
    const p = personalPersistFor(client as never);
    await p.seen!(NOW);
    expect(await p.celebrated!(NOW)).toBe(true);
    expect(await p.dismiss!('tryThis', NOW, { opened: [], dismissed: [{ card: 'roadmap', until: '2026-12-20T00:00:00.000Z' }], ideas: [] })).toBe(true);
    expect(calls.map(c => c.name)).toEqual(['coach_persona_save', 'coach_persona_save', 'coach_persona_save']);
    expect(calls[0].args).toEqual({ patch: { lastSeenAt: NOW.toISOString() } });
    expect(calls[1].args).toEqual({ patch: { celebratedAt: NOW.toISOString() } });
    expect((calls[2].args as { patch: { dismissed: { card: string }[] } }).patch.dismissed.map(d => d.card)).toEqual(['roadmap', 'tryThis']);
    const bad = personalPersistFor(fakeClient({ rpcError: true }).client as never);
    expect(await bad.celebrated!(NOW)).toBe(false);
    expect(await bad.dismiss!('tryThis', NOW, { opened: [], dismissed: [], ideas: [] })).toBe(false);
  });
});

describe('QA round 2 (#454): fail closed on a persona read error; no academy-wide history for an academy coach', () => {
  it('a persona read error (or a throw) never brings back the celebration', async () => {
    for (const persona of [async () => ({ persona: null, declaredCoachType: null, prefs: {}, error: 'Could not load your look.' }), async () => { throw new Error('500'); }]) {
      const i = await load({ persona: persona as never }, { now: NOW });
      expect(composeFeed(buildContext(i)).sections.map(c => c.type)).not.toContain('celebration');
    }
    const { client } = fakeClient({ personaError: true });
    const wired = await loadPersonalInput({ academy, coachName: 'Ananya Rao', now: NOW, heldUpdates: 0, overdueFees: 0 }, { ...deps(), ...personalDepsFor(client as never, 'user-1') });
    expect(composeFeed(buildContext(wired)).sections.map(c => c.type)).not.toContain('celebration');
  });
  it('no persona source at all (tests, signed out) keeps the first-batch celebration', async () => {
    expect(composeFeed(buildContext(await load({}, { now: NOW }))).sections[0].type).toBe('celebration');
  });
  it('an academy coach never becomes established from colleagues\' history (first class taught is not read)', async () => {
    const first = vi.fn(async () => '2026-06-01T10:00:00.000Z');
    const i = await load({ firstTaughtAt: first }, { now: NOW, academy: { id: 'a', timezone: 'Asia/Kolkata', role: 'coach' } });
    expect(first).not.toHaveBeenCalled();
    expect(buildContext(i).lifecycle).toBe('new');
  });
});

// 1.05 (P162): an owner with staff is an academy owner; the loader must ask, not assume "independent".
describe('1.05 coach type: owner with staff', () => {
  it('owner + staff → academy_owner', async () => {
    expect((await load({ hasStaff: async () => true })).persona.coachType).toBe('academy_owner');
  });
  it('owner without staff, or staff lookup failing/absent → independent (fail safe)', async () => {
    expect((await load({ hasStaff: async () => false })).persona.coachType).toBe('independent');
    expect((await load({ hasStaff: async () => { throw new Error('x'); } })).persona.coachType).toBe('independent');
    expect((await load()).persona.coachType).toBe('independent');
  });
  it('a coach or admin never asks (academy_employed, lookup not called)', async () => {
    const hasStaff = vi.fn(async () => true);
    const i = await load({ hasStaff }, { academy: { id: 'a', timezone: 'Asia/Kolkata', role: 'coach' } });
    expect(i.persona.coachType).toBe('academy_employed'); expect(hasStaff).not.toHaveBeenCalled();
  });
  it('the real source counts active staff from list_staff and fails closed to false', async () => {
    const ok = personalDepsFor({ rpc: async () => ({ data: [{ id: '1', email: 'a@b.co', role: 'coach', granted_at: 'x', batches: [] }], error: null }), from: () => ({}) } as never, 'u');
    expect(await ok.hasStaff!('a')).toBe(true);
    const bad = personalDepsFor({ rpc: async () => ({ data: null, error: { message: 'no' } }), from: () => ({}) } as never, 'u');
    expect(await bad.hasStaff!('a')).toBe(false);
  });
});

// 16.02 (P162, QA P137 M5): a coach of a later subject (not in the first bundle) gets that subject's pack on Today, not "general".
describe('16.02 later packs reach Today', () => {
  it('a dance coach: the dance pack is loaded by the time the context is built', async () => {
    const { getPack } = await import('../../src/curriculum');
    const dance = { ...ananya.batches[0], id: 'b-dance', name: 'Fictional Bharatanatyam Dance 5 PM' };
    const i = await load({ roster: async () => ({ batches: [dance], students: [] }), sessions: async () => [] });
    expect(i.persona.primary).toBe('dance');
    expect(getPack('dance').code).toBe('dance');
    expect(buildContext(i).profession).toContain('dance');
  });
  it('a pack that fails to load never blocks Today', async () => {
    const dance = { ...ananya.batches[0], id: 'b-dance2', name: 'Fictional Football Juniors' };
    await expect(load({ roster: async () => ({ batches: [dance], students: [] }), sessions: async () => [] })).resolves.toBeDefined();
  });
});
