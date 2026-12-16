// VIS-04 #4 (G1 visual comparison): the first-batch card belongs to the "first batch created" moment only and is retired once the
// first class is under way or taught (MODULE-CONTRACTS section 6: celebration is stage 3, never in rows 8-13). Fictional data only.
import { describe, expect, it } from 'vitest';
import type { ClassSession } from '../../src/classes/model';
import { buildContext, composeFeed, type ContextInput } from '../../src/experience';
import { derivePersona } from '../../src/persona';
import { addDays, ananya, NOW, session, TZ } from './fixtures';

const taughtDaysAgo = (days: number): ClassSession => session('a1', addDays('2026-12-14', -days), '16:00', 60, 'completed');
const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }), now: NOW, timezone: TZ,
  batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 0, behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft', ...over,
});
const feed = (over: Partial<ContextInput> = {}) => composeFeed(buildContext(input(over)));
const has = (f: ReturnType<typeof feed>) => f.sections.some(c => c.type === 'celebration');
const MONDAY_AFTER_CLASS = new Date('2026-12-14T14:00:00Z'); // Little Strokes ran 16:00-17:00 IST on Monday 14 Dec
const MONDAY_IN_CLASS = new Date('2026-12-14T10:45:00Z');

describe('first-batch card lifecycle (VIS-04 #4)', () => {
  it('shows first, once, right after the first batch is created (lifecycle new, nothing taught yet)', () => {
    const f = feed();
    expect(f.sections[0]).toMatchObject({ type: 'celebration', title: "Look what you've set up." });
    expect(has(feed({ behaviour: { opened: [], dismissed: [], ideas: [], celebratedAt: '2026-12-13T10:00:00Z' } }))).toBe(false);
  });
  it('is retired when the class has finished today and attendance is waiting ("after" stage)', () => {
    const f = feed({ sessions: [taughtDaysAgo(0), ...ananya.sessions], now: MONDAY_AFTER_CLASS, operational: [{ kind: 'attendance_unmarked', count: 1 }] });
    expect(f.stage.kind).toBe('classComplete');
    expect(has(f)).toBe(false);
    expect(f.urgent[0].kind).toBe('attendance_unmarked');
  });
  it('is retired while a class is in progress', () => {
    const f = feed({ sessions: [taughtDaysAgo(0), ...ananya.sessions], now: MONDAY_IN_CLASS });
    expect(has(f)).toBe(false);
  });
  it('is retired once the coach has taught a class even if it was never stored as shown, and for a returning coach', () => {
    expect(has(feed({ sessions: [taughtDaysAgo(7), ...ananya.sessions] }))).toBe(false);
    expect(has(feed({ sessions: [taughtDaysAgo(70), ...ananya.sessions], behaviour: { opened: [], dismissed: [], ideas: [], lastSeenAt: '2026-11-20T10:00:00Z' } }))).toBe(false);
  });
  it('is never shown before a batch exists (starter cards only)', () => {
    const f = feed({ batches: [], sessions: [], persona: derivePersona({ profileName: ananya.name, batches: [] }) });
    expect(has(f)).toBe(false);
  });
  it('keeps ordering: it stays above next class, and the part-time cap does not count it', () => {
    const f = feed();
    expect(f.sections.map(c => c.type).slice(0, 2)).toEqual(['celebration', 'nextClass']);
    const pt = feed({ declaredCoachType: 'part_time' });
    expect(pt.sections[0].type).toBe('celebration');
    expect(pt.sections.length).toBe(6);
  });
  it('error state: when the schedule could not load it makes no class promise and says what still works', () => {
    const f = composeFeed({ ...buildContext(input()), nextSession: null, degraded: ['nextSession'] });
    const c = f.sections.find(x => x.type === 'celebration');
    expect(f.degraded).toContain('nextSession');
    expect(c?.description).toBe('Your batch is saved. Your schedule will appear here shortly.');
  });
  it('carries no child data', () => {
    expect(JSON.stringify(feed().sections.find(c => c.type === 'celebration'))).not.toMatch(/student|child|parent name|phone|@/i);
  });
});
