// Regression tests for the independent review of W1 (P124). Each failed before its fix.
import { describe, expect, it } from 'vitest';
import { getPack, type ExpertisePack } from '../../src/curriculum';
import { buildContext, composeFeed, type ContextInput } from '../../src/experience';
import { coachingGlance } from '../../src/insights';
import { derivePersona } from '../../src/persona';
import { addActivityToPlan, buildPlan, buildRoadmap, editRoadmap, editStage, pickTryThis } from '../../src/teaching';
import { ananya, batch, NOW, session, TZ } from './fixtures';

const drawing = getPack('drawing');

describe('#1 glance: a batch whose class length differs by day', () => {
  it('Mon 60 min + Thu 90 min weekly → 2.5 h a week, 130 h a year', () => {
    const sessions = [];
    for (const d of ['2026-12-14', '2026-12-21', '2026-12-28', '2027-01-04']) sessions.push(session('m', d, '16:00', 60));
    for (const d of ['2026-12-17', '2026-12-24', '2026-12-31', '2027-01-07']) sessions.push(session('m', d, '16:00', 90));
    const g = coachingGlance({ batches: [batch('m', 'Mixed')], sessions, now: NOW, timezone: TZ });
    expect([g.weeklySessions, g.weeklyHours, g.annualHours]).toEqual([2, 2.5, 130]);
  });
});

describe('#9/#10 glance: fortnightly batches', () => {
  it('same day every other week → half a class a week, 26 h a year', () => {
    const g = coachingGlance({ batches: [batch('f', 'Fortnightly')], sessions: ['2026-12-19', '2027-01-02'].map(d => session('f', d, '10:00')), now: NOW, timezone: TZ });
    expect([g.weeklySessions, g.annualHours]).toEqual([0.5, 26]);
  });
  it('alternating Sat/Sun → per-day figures add up to the weekly count', () => {
    const g = coachingGlance({ batches: [batch('f', 'Weekend')], sessions: ['2026-12-19', '2026-12-27', '2027-01-02', '2027-01-10'].map(d => session('f', d, '10:00')), now: NOW, timezone: TZ });
    expect(g.perDay.reduce((a, b) => a + b, 0)).toBe(g.weeklySessions);
  });
});

describe('#2 Try This age band is strict', () => {
  it('no idea for that age → nothing, never an older child\'s idea', () => {
    const pack: ExpertisePack = { ...drawing, activities: drawing.activities.map(a => ({ ...a, ageBands: ['9-12'] })) };
    expect(pickTryThis({ pack, coachId: 'c', date: '2026-12-14', ageBand: '3-5', history: [] })).toBeNull();
  });
  it('a physical pack never offers an unsupervised activity (fixture includes one)', () => {
    const gym = getPack('gymnastics');
    const pack: ExpertisePack = { ...gym, activities: [{ ...gym.activities[0], id: 'unsafe', supervised: false }] };
    expect(pickTryThis({ pack, coachId: 'c', date: '2026-12-14', history: [] })).toBeNull();
  });
});

describe('#3 degraded schedule message', () => {
  it('when the next class cannot be read, Today says the schedule will appear, not "add class days"', () => {
    const input: ContextInput = { coachId: 'c', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }), now: NOW, timezone: 'Not/AZone',
      batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 3, behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft' };
    const f = composeFeed(buildContext(input));
    expect(f.hero.status).toBe('Your schedule will appear here shortly');
    expect(f.sections.find(s => s.type === 'nextClass')!.title).toBe('Your schedule will appear here shortly');
  });
});

describe('#4 per-day cap uses the academy date', () => {
  it('three Try This opens just after midnight IST count for that IST day', () => {
    const opened = ['18:59', '19:10', '19:20'].map(t => ({ card: 'tryThis' as const, at: `2026-12-13T${t}:00Z` })); // 00:29–00:50 IST on 14 Dec
    const input: ContextInput = { coachId: 'c', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }), now: NOW, timezone: TZ,
      batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 3, behaviour: { opened, dismissed: [], ideas: [] }, operational: [], page: 'draft' };
    expect(composeFeed(buildContext(input)).sections.map(s => s.type)).not.toContain('tryThis');
  });
  it('row 38 tightened: 00:30 IST is the next academy day', () => {
    const input: ContextInput = { coachId: 'c', persona: derivePersona({ batches: ananya.batches }), now: new Date('2026-12-13T19:00:00Z'), timezone: TZ,
      batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 3, behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft' };
    expect(buildContext(input).today).toBe('2026-12-14');
  });
});

describe('#5–#8 planner edges', () => {
  const plan = buildPlan({ pack: drawing, minutes: 60, templateId: 'dr-shapes-characters' });
  it('#5 a stage edit cannot push the plan past 240 minutes', () => {
    expect(() => editStage(plan, 0, { minutes: 1000 })).toThrow(/240/);
  });
  it('row 09: sales words in an edit are refused', () => {
    expect(() => editStage(plan, 0, { title: 'Marketing hour' })).toThrow(/sales/);
  });
  it('#6 a negative or fractional "another" still picks a template', () => {
    expect(buildPlan({ pack: drawing, minutes: 60, another: -1 }).templateId).toBeTruthy();
    expect(buildPlan({ pack: drawing, minutes: 60, another: 1.5 }).templateId).toBe(buildPlan({ pack: drawing, minutes: 60, another: 1 }).templateId);
  });
  it('#7 add to next class: same pack only, supervised for physical packs, step minutes match the stage', () => {
    expect(() => addActivityToPlan(plan, getPack('phonetics').activities[0], drawing)).toThrow(/pack/);
    const gymPlan = buildPlan({ pack: getPack('gymnastics'), minutes: 45 });
    expect(() => addActivityToPlan(gymPlan, { ...getPack('gymnastics').activities[0], supervised: false }, getPack('gymnastics'))).toThrow(/supervis/);
    const short = buildPlan({ pack: drawing, minutes: 30, templateId: 'dr-shapes-characters' });
    const idea = { ...drawing.activities[0], minutes: 20 };
    const p = addActivityToPlan(short, idea, drawing);
    const explore = p.stages.find(s => s.kind === 'explore')!;
    expect(explore.steps[0]).toBe(`Try this: ${idea.title} (${explore.minutes} min)`);
    expect(p.stages.reduce((n, s) => n + s.minutes, 0)).toBe(30);
  });
  it('#8 an unknown template id is refused, never swapped silently', () => {
    expect(() => buildPlan({ pack: drawing, minutes: 60, templateId: 'nope' })).toThrow(/template/);
  });
  it('row 20: replace with a bad week is refused', () => {
    const r = buildRoadmap({ pack: drawing, batchId: 'a1', sessions: ananya.sessions, now: NOW, timezone: TZ });
    expect(() => editRoadmap(r, { kind: 'replace', week: 0, withWeek: 9 })).toThrow(/week/);
  });
});

describe('second review (57db9c98)', () => {
  it('A: one cancelled class does not halve a weekly slot', () => {
    const sessions = ['2026-12-14', '2026-12-28', '2027-01-04'].map(d => session('w', d, '16:00')); // 21 Dec missing
    const g = coachingGlance({ batches: [batch('w', 'Weekly')], sessions, now: NOW, timezone: TZ });
    expect([g.weeklySessions, g.annualHours]).toEqual([1, 52]);
  });
  it('A: Ananya with one cancelled Wednesday stays 9 a week and keeps the rhythm line for all three batches', async () => {
    const { scheduleObservations } = await import('../../src/insights');
    const sessions = ananya.sessions.map(s => s.batch_id === 'a1' && s.starts_at.startsWith('2026-12-23') ? { ...s, status: 'cancelled' as const } : s);
    const g = coachingGlance({ batches: ananya.batches, sessions, now: NOW, timezone: TZ });
    expect([g.weeklySessions, g.annualHours]).toEqual([9, 468]);
    const r = scheduleObservations({ batches: ananya.batches, sessions, holidays: [], now: NOW, timezone: TZ }).filter(o => o.kind === 'rhythm');
    expect(r[0].batchIds).toEqual(['a1', 'a2', 'a3']);
  });
  it('B and C: a fortnightly Saturday batch reads naturally and monthly counts follow its rate', async () => {
    const { scheduleObservations } = await import('../../src/insights');
    const obs = scheduleObservations({ batches: [batch('f', 'Fortnightly')], sessions: ['2026-12-19', '2027-01-02'].map(d => session('f', d, '10:00')), holidays: [], now: NOW, timezone: TZ });
    expect(obs.find(o => o.kind === 'weekly_load')!.body).toBe('1 class every two weeks (1 hour).');
    const m = obs.find(o => o.kind === 'monthly_variation');
    if (m) expect(m.body).not.toMatch(/5 in January/);
  });
});
