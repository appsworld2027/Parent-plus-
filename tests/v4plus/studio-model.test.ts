// W2.4 studio helpers (src/space/studio.ts): the pure rules behind the plan, Try This, roadmap and insights screens.
// Requirement IDs: 1.07, 11.09, 12.07, 13.05, 13.07, 5.05, 5.06. Fictional data only.
import { describe, expect, it } from 'vitest';
import { getPack, type ExpertisePack } from '../../src/curriculum';
import { coachingGlance } from '../../src/insights';
import { buildRoadmap, editRoadmap } from '../../src/teaching';
import {
  baseEquipment, batchComparison, packEquipment, roadmapRowPlan, studioPlan, studioIdea, tryThisPack, weekdayBars, PLAN_LENGTHS,
} from '../../src/space';
import { ananya, batch, NOW, TZ, weekly } from './fixtures';

const drawing = getPack('drawing');
const gym = getPack('gymnastics');

describe('1.07 optional questions live inside the feature and skipping them keeps it working', () => {
  it('a drawing plan builds with no age, level or equipment and is never gated', () => {
    const r = studioPlan({ pack: drawing, minutes: 60 });
    expect(r.gated).toBe(false);
    expect(r.plan.stages.reduce((n, s) => n + s.minutes, 0)).toBe(60);
  });
  it('a physical plan without age and equipment still builds, gated to the base (ground-level) equipment only', () => {
    const r = studioPlan({ pack: gym, minutes: 45 });
    expect(r.gated).toBe(true);
    const base = new Set(baseEquipment(gym));
    const t = gym.sessionTemplates.find(x => x.id === r.plan.templateId)!;
    expect(t.equipment.every(e => base.has(e))).toBe(true);
    // Every "another idea" while gated stays inside the base equipment.
    for (let n = 0; n < 8; n++) {
      const p = studioPlan({ pack: gym, minutes: 45, another: n }).plan;
      expect(gym.sessionTemplates.find(x => x.id === p.templateId)!.equipment.every(e => base.has(e))).toBe(true);
    }
  });
  it('age alone or equipment alone keeps a physical plan gated; both together lift the gate', () => {
    expect(studioPlan({ pack: gym, minutes: 45, ageBand: '6-8' }).gated).toBe(true);
    expect(studioPlan({ pack: gym, minutes: 45, equipment: ['mats', 'cones', 'open floor space'] }).gated).toBe(true);
    expect(studioPlan({ pack: gym, minutes: 45, equipment: [] , ageBand: '6-8' }).gated).toBe(true);
    const open = studioPlan({ pack: gym, minutes: 45, ageBand: '6-8', equipment: ['open floor space', 'mats', 'cones'] });
    expect(open.gated).toBe(false);
  });
  it('the equipment chips list every item the pack uses, first-use order, no repeats', () => {
    const eq = packEquipment(gym);
    expect(eq).toEqual([...new Set(eq)]);
    expect(eq).toEqual(expect.arrayContaining(['open floor space', 'mats', 'cones']));
    expect(packEquipment(drawing)).toEqual([]);
  });
  it('the class length choices are the prototype ones', () => { expect([...PLAN_LENGTHS]).toEqual([30, 45, 60, 90]); });
});

describe('11.09 Another idea picks the next template deterministically', () => {
  it('same input, same plan; another = 1 gives a different template; it cycles', () => {
    const a = studioPlan({ pack: drawing, minutes: 60 }).plan, b = studioPlan({ pack: drawing, minutes: 60 }).plan;
    expect(a).toEqual(b);
    const c = studioPlan({ pack: drawing, minutes: 60, another: 1 }).plan;
    expect(c.templateId).not.toBe(a.templateId);
  });
});

describe('12.07 Try This respects the safety gate and an idea joins the next plan', () => {
  it('a physical pack without age and equipment offers only ideas that need the base equipment', () => {
    const p = tryThisPack(gym, {});
    const base = new Set(baseEquipment(gym));
    expect(p.activities.length).toBeGreaterThan(0);
    expect(p.activities.every(a => a.supervised && a.equipment.every(e => base.has(e)))).toBe(true);
    expect(p.activities.some(a => a.equipment.includes('cones'))).toBe(false);
  });
  it('with age and equipment the pack offers ideas for that equipment and age', () => {
    const p = tryThisPack(gym, { ageBand: '6-8', equipment: ['open floor space', 'mats', 'cones'] });
    expect(p.activities.some(a => a.equipment.includes('cones'))).toBe(true);
    expect(p.activities.every(a => a.ageBands.includes('6-8'))).toBe(true);
  });
  it('a non-physical pack is returned unchanged', () => { expect(tryThisPack(drawing, {})).toBe(drawing); });
  it('studioIdea picks deterministically for the coach and date and never returns an idea outside the gate', () => {
    const one = studioIdea({ pack: gym, coachId: 'c1', date: '2026-12-14', history: [] });
    expect(one).toEqual(studioIdea({ pack: gym, coachId: 'c1', date: '2026-12-14', history: [] }));
    const base = new Set(baseEquipment(gym));
    expect(one!.equipment.every(e => base.has(e))).toBe(true);
  });
  it('studioPlan with an idea puts it into the explore stage and keeps the class length', () => {
    const idea = drawing.activities[0];
    const r = studioPlan({ pack: drawing, minutes: 60, idea });
    const explore = r.plan.stages.find(s => s.kind === 'explore')!;
    expect(explore.steps[0]).toContain(`Try this: ${idea.title}`);
    expect(r.plan.stages.reduce((n, s) => n + s.minutes, 0)).toBe(60);
    expect(r.ideaError).toBeUndefined();
  });
  it('an idea from another pack is refused with a message, and the plan still shows', () => {
    const r = studioPlan({ pack: drawing, minutes: 60, idea: gym.activities[0] });
    expect(r.ideaError).toBe('This idea belongs to another pack.');
    expect(r.plan.stages.length).toBeGreaterThan(0);
  });
});

describe('13.05 a roadmap row opens its plan, and a removed template never crashes the screen', () => {
  const sessions = weekly('a1', [1, 3, 5], '16:00');
  const roadmap = buildRoadmap({ pack: drawing, batchId: 'a1', sessions, now: NOW, timezone: TZ });
  const first = roadmap.weeks[0].sessions[0];
  it('a real row returns its plan for that session and batch', () => {
    const r = roadmapRowPlan(roadmap, first.sessionId, drawing);
    expect(r.kind).toBe('plan');
    if (r.kind === 'plan') { expect(r.plan.sessionId).toBe(first.sessionId); expect(r.plan.batchId).toBe('a1'); expect(r.plan.templateId).toBe(first.templateId); }
  });
  it('an unknown session id is "missing"', () => { expect(roadmapRowPlan(roadmap, 'nope', drawing)).toEqual({ kind: 'missing' }); });
  it('a template removed from the pack (new curriculum version) is "removed", never a thrown error', () => {
    const smaller: ExpertisePack = { ...drawing, version: drawing.version + 1, sessionTemplates: drawing.sessionTemplates.filter(t => t.id !== first.templateId) };
    expect(() => roadmapRowPlan(roadmap, first.sessionId, smaller)).not.toThrow();
    expect(roadmapRowPlan(roadmap, first.sessionId, smaller)).toEqual({ kind: 'removed', templateId: first.templateId });
  });
  it('13.07 after a reorder the row opens the plan of its new week', () => {
    const moved = editRoadmap(roadmap, { kind: 'reorder', from: 0, to: 1 });
    const r = roadmapRowPlan(moved, first.sessionId, drawing);
    expect(r.kind).toBe('plan');
    if (r.kind === 'plan') expect(roadmap.weeks[1].templateIds).toContain(r.plan.templateId);
  });
});

describe('5.05 weekday bars and 5.06 batch comparison', () => {
  const glance = coachingGlance({ batches: ananya.batches, sessions: ananya.sessions, now: NOW, timezone: TZ });
  it('5.05 bars run Monday to Sunday with the weekly class count per day', () => {
    const bars = weekdayBars(glance);
    expect(bars.map(b => b.short)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    expect(bars.find(b => b.short === 'Mon')!.count).toBe(3);
    expect(bars.find(b => b.short === 'Tue')!.count).toBe(0);
    expect(bars[0].label).toBe('Monday: 3 classes');
    expect(bars[1].label).toBe('Tuesday: no classes');
  });
  it('5.06 one row per active batch with days, time, length and how often', () => {
    const rows = batchComparison(glance);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toEqual({ batchId: 'a1', name: 'Little Strokes 4 PM', detail: 'Monday, Wednesday, Friday · 16:00 · 60 min', often: '3× a week' });
  });
  it('5.06 an archived batch or a batch with no classes does not appear; an empty schedule gives no rows', () => {
    const g = coachingGlance({ batches: [...ananya.batches, batch('x', 'Old', '2026-11-01T00:00:00Z'), batch('y', 'No classes')], sessions: ananya.sessions, now: NOW, timezone: TZ });
    expect(batchComparison(g).map(r => r.batchId)).toEqual(['a1', 'a2', 'a3']);
    const empty = coachingGlance({ batches: [], sessions: [], now: NOW, timezone: TZ });
    expect(batchComparison(empty)).toEqual([]);
    expect(weekdayBars(empty).every(b => b.count === 0)).toBe(true);
  });
  it('5.06 a fortnightly batch reads as a fraction, not rounded up to weekly', () => {
    expect(batchComparison({ ...glance, byBatch: [{ batchId: 'f', name: 'F', perWeek: 0.5, minutes: 45, days: ['Saturday'], time: '10:00' }] })[0].often).toBe('Every other week');
  });
});
