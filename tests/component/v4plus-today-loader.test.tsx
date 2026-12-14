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
