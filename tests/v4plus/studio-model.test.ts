// W2.4 studio helpers (src/space/studio.ts): the pure rules behind the plan, Try This, roadmap and insights screens.
// Requirement IDs: 1.07, 11.09, 12.07, 13.05, 13.07, 5.05, 5.06. Fictional data only.
import { describe, expect, it } from 'vitest';
import { getPack, type ExpertisePack } from '../../src/curriculum';
import { coachingGlance } from '../../src/insights';
import { buildPlan, buildRoadmap, editRoadmap } from '../../src/teaching';
import {
  baseEquipment, batchComparison, packEquipment, reuseTargets, roadmapRowPlan, studioPlan, studioIdea, tryThisPack, weekdayBars, PLAN_LENGTHS,
} from '../../src/space';
import { ananya, batch, NOW, TZ, weekly } from './fixtures';

const drawing = getPack('drawing');
const gym = getPack('gymnastics');

describe('1.07 optional questions live inside the feature and skipping them keeps it working', () => {
  it('a drawing plan builds with no age, level or equipment and is never gated', () => {
    const r = studioPlan({ pack: drawing, minutes: 60 });
    expect(r.gated).toBe(false);
    expect(r.plan!.stages.reduce((n, s) => n + s.minutes, 0)).toBe(60);
  });
  it('a physical plan without age and equipment still builds, gated to the base (ground-level) equipment only', () => {
    const r = studioPlan({ pack: gym, minutes: 45 });
    expect(r.gated).toBe(true);
    const base = new Set(baseEquipment(gym));
    const t = gym.sessionTemplates.find(x => x.id === r.plan!.templateId)!;
    expect(t.equipment.every(e => base.has(e))).toBe(true);
    // Every "another idea" while gated stays inside the base equipment.
    for (let n = 0; n < 8; n++) {
      const p = studioPlan({ pack: gym, minutes: 45, another: n }).plan!;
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
    const a = studioPlan({ pack: drawing, minutes: 60 }).plan!, b = studioPlan({ pack: drawing, minutes: 60 }).plan;
    expect(a).toEqual(b);
    const c = studioPlan({ pack: drawing, minutes: 60, another: 1 }).plan!;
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
    const explore = r.plan!.stages.find(s => s.kind === 'explore')!;
    expect(explore.steps[0]).toContain(`Try this: ${idea.title}`);
    expect(r.plan!.stages.reduce((n, s) => n + s.minutes, 0)).toBe(60);
    expect(r.ideaError).toBeUndefined();
  });
  it('an idea from another pack is refused with a message, and the plan still shows', () => {
    const r = studioPlan({ pack: drawing, minutes: 60, idea: gym.activities[0] });
    expect(r.ideaError).toBe('This idea belongs to another pack.');
    expect(r.plan!.stages.length).toBeGreaterThan(0);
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

// QA P126 on #452 (14 Dec): the studio fails closed on age and equipment even when the W1 engine's refine() falls back
// to the full template list (planner.ts:20, owned by L4). Every plan and idea the studio offers is re-checked here.
describe('QA-452 HIGH 1: the studio never offers a physical plan that fails age or equipment', () => {
  const fits = (pack: ExpertisePack, id: string, ageBand: string | undefined, have: string[]) => {
    const t = pack.sessionTemplates.find(x => x.id === id)!;
    return t.equipment.every(e => have.includes(e)) && (ageBand ? t.ageBands.includes(ageBand as never) : true);
  };
  it("exact repro: 6-8 with only 'open floor space' never gives 'Find your balance' (needs mats) or an enabled plan", () => {
    for (let n = 0; n < 6; n++) {
      const r = studioPlan({ pack: gym, minutes: 45, ageBand: '6-8', equipment: ['open floor space'], another: n });
      expect(r.plan).toBeNull(); // every gymnastics template needs mats: nothing is offered
      expect(r.usable).toBe(false);
      expect(r.blockedReason).toBe('Supervise closely: nothing here fits ages 6-8 with open floor space. Add the equipment you have or choose another age group.'); // the engine's one gate wording (G+1 B1)
    }
  });
  it('13+ (no template made for it) is blocked, never a fallback to a younger plan', () => {
    const r = studioPlan({ pack: gym, minutes: 45, ageBand: '13+', equipment: packEquipment(gym) });
    expect(r.usable).toBe(false);
  });
  it('when a safe template exists it is the one offered, for every Another idea', () => {
    for (let n = 0; n < 8; n++) {
      const r = studioPlan({ pack: gym, minutes: 45, ageBand: '3-5', equipment: ['open floor space', 'mats'], another: n });
      expect(r.usable).toBe(true);
      expect(fits(gym, r.plan!.templateId, '3-5', ['open floor space', 'mats'])).toBe(true);
    }
  });
  it('MEDIUM: before age and equipment are known only templates for every age band are offered (no 6+ strength circuit)', () => {
    for (let n = 0; n < 8; n++) {
      const t = gym.sessionTemplates.find(x => x.id === studioPlan({ pack: gym, minutes: 45, another: n }).plan!.templateId)!;
      expect(t.id).not.toBe('gy-strength');
      expect(['3-5', '6-8', '9-12'].every(a => t.ageBands.includes(a as never))).toBe(true);
    }
    expect(tryThisPack(gym, {}).activities.some(a => a.id === 'gy-a-plank')).toBe(false);
  });
  // Engine level (L4, #457): the planner no longer falls back on age and equipment; nothing fits → it refuses.
  it('engine (L4): buildPlan never falls back to a template that needs missing equipment; it refuses with "Supervise"', async () => {
    const { buildPlan } = await import('../../src/teaching');
    expect(() => buildPlan({ pack: gym, minutes: 45, ageBand: '6-8', equipment: ['open floor space'] })).toThrow(/Supervise/);
  });
});

describe('QA-452 HIGH 2 (12.07): an added idea is re-checked against age and equipment', () => {
  const all = packEquipment(gym);
  const idea = (id: string) => gym.activities.find(a => a.id === id)!;
  it('a 6–12 idea (plank) is refused for a 3–5 group', () => {
    const r = studioPlan({ pack: gym, minutes: 45, ageBand: '3-5', equipment: all, idea: idea('gy-a-plank') });
    expect(r.ideaError).toBe('This idea does not fit this age group or equipment, so it is not in the plan.');
    expect(JSON.stringify(r.plan)).not.toContain('Plank count');
  });
  it('crab football is refused without its ball and cones', () => {
    const r = studioPlan({ pack: gym, minutes: 45, ageBand: '6-8', equipment: ['open floor space', 'mats'], idea: idea('gy-a-crab-football') });
    expect(r.ideaError).toBeDefined();
    expect(JSON.stringify(r.plan)).not.toContain('Crab football');
  });
  it('an idea accepted for 6–8 is dropped when the age changes to 3–5', () => {
    const ok = studioPlan({ pack: gym, minutes: 45, ageBand: '6-8', equipment: all, idea: idea('gy-a-plank') });
    expect(ok.ideaError).toBeUndefined();
    expect(JSON.stringify(ok.plan)).toContain('Plank count');
    const after = studioPlan({ pack: gym, minutes: 45, ageBand: '3-5', equipment: all, idea: idea('gy-a-plank') });
    expect(JSON.stringify(after.plan)).not.toContain('Plank count');
  });
});

// QA P126 round 2 on #452 (c0ba0cbf): every plan-producing path in src/space goes through the same fail-closed re-check.
describe('QA-452 round 2: roadmap rows, reuse and materials are re-checked for physical packs', () => {
  // Gymnastics v2 (W5, lane L7) no longer puts the 6+ strength circuit in the 3-5 month, so the fixture uses the 6+ month and asks
  // for its strength row on behalf of a 3-5 batch: the row must still be refused as unsafe.
  const gymRoadmap = buildRoadmap({ pack: gym, batchId: 'g1', sessions: weekly('g1', [1, 3, 5], '16:00'), now: NOW, timezone: TZ, ageBand: '6-8' });
  const rows = gymRoadmap.weeks.flatMap(w => w.sessions);
  const strengthRow = rows.find(r => r.templateId === 'gy-strength')!;
  it('a roadmap built for 3–5 never schedules the 6+ strength circuit (W5 packs; P137 on the QA-452 fixture change)', () => {
    const young = buildRoadmap({ pack: gym, batchId: 'g1', sessions: weekly('g1', [1, 3, 5], '16:00'), now: NOW, timezone: TZ, ageBand: '3-5' });
    expect(young.weeks.flatMap(w => w.sessions).some(r => r.templateId === 'gy-strength')).toBe(false);
  });
  it('HIGH repro: a 3–5 roadmap row whose plan is the 6+ strength circuit does not open it', () => {
    expect(strengthRow).toBeDefined();
    expect(roadmapRowPlan(gymRoadmap, strengthRow.sessionId, gym, { ageBand: '3-5', equipment: ['open floor space', 'mats'] })).toMatchObject({ kind: 'unsafe', templateId: 'gy-strength' });
  });
  it('with no age or equipment given a roadmap row opens only ground-level plans for every age band', () => {
    expect(roadmapRowPlan(gymRoadmap, strengthRow.sessionId, gym).kind).toBe('unsafe');
    const ok = rows.find(r => r.templateId === 'gy-body-awareness')!;
    expect(roadmapRowPlan(gymRoadmap, ok.sessionId, gym).kind).toBe('plan');
  });
  it('P145 pin (studio.ts roadmapRowPlan): a 6–8 class with open floor space, mats and cones opens the gy-jumps row as a plan', () => {
    // Fails if roadmapRowPlan stops passing { ageBand, equipment } to planForRoadmapSession: the planner then sees an unknown
    // class and refuses gy-jumps (needs cones) with "Supervise closely…".
    const jumps = rows.find(r => r.templateId === 'gy-jumps')!;
    expect(jumps).toBeDefined();
    const r = roadmapRowPlan(gymRoadmap, jumps.sessionId, gym, { ageBand: '6-8', equipment: ['open floor space', 'mats', 'cones'] });
    expect(r.kind).toBe('plan');
    expect(r.kind === 'plan' && r.plan.templateId).toBe('gy-jumps');
  });
  it('a drawing roadmap row is never blocked by the safety check', () => {
    const r = buildRoadmap({ pack: drawing, batchId: 'a1', sessions: weekly('a1', [1], '16:00'), now: NOW, timezone: TZ });
    expect(roadmapRowPlan(r, r.weeks[0].sessions[0].sessionId, drawing, { ageBand: '3-5' }).kind).toBe('plan');
  });
  it('reuse: a 6–8 strength plan goes only to the 6–8 batch; 3–5 and unknown-age batches are excluded (QA-452 M)', () => {
    // Built explicitly: gy-strength is for 6–12 only, so a reuseTargets that skipped the re-check would wrongly add 'young' and 'none'.
    const plan = buildPlan({ pack: gym, minutes: 45, templateId: 'gy-strength', batchId: 'src', ageBand: '6-8', equipment: ['open floor space', 'mats'] });
    const targets = reuseTargets(plan, gym, [
      { id: 'young', ageBand: '3-5', equipment: packEquipment(gym) },
      { id: 'none' },
      { id: 'same', ageBand: '6-8', equipment: packEquipment(gym) },
      { id: 'nomats', ageBand: '6-8', equipment: ['open floor space', 'cones'] }, // right age, but no mats: excluded
    ]);
    expect(targets).toEqual(['same']);
  });
  it('LOW: a gated plan does not list equipment the coach has not confirmed under Have these ready', () => {
    const r = studioPlan({ pack: gym, minutes: 45 });
    expect(r.gated).toBe(true);
    expect(r.plan!.materials).not.toContain('mats');
    expect(r.plan!.materials).not.toContain('cones');
    const open = studioPlan({ pack: gym, minutes: 45, ageBand: '6-8', equipment: ['open floor space', 'mats'] });
    for (const m of open.plan!.materials) expect(!packEquipment(gym).includes(m) || ['open floor space', 'mats'].includes(m)).toBe(true);
  });
});

// QA-452 (from L1): before the gate the kit is the fixed ground-level list, never the smallest template's kit.
describe('QA-452: pre-gate kit is fixed to open floor space and mats (fail closed)', () => {
  const apparatus: ExpertisePack = {
    ...gym,
    sessionTemplates: gym.sessionTemplates.map(t => ({ ...t, equipment: [...t.equipment, 'trampoline'] })),
    activities: gym.activities.map(a => ({ ...a, equipment: [...a.equipment, 'trampoline'] })),
  };
  it('the base kit is exactly open floor space and mats for any physical pack', () => {
    expect(baseEquipment(gym)).toEqual(['open floor space', 'mats']);
    expect(baseEquipment(apparatus)).toEqual(['open floor space', 'mats']);
  });
  it('a pack whose smallest kit is apparatus offers no plan and no idea before the gate', () => {
    const r = studioPlan({ pack: apparatus, minutes: 45 });
    expect(r.plan).toBeNull();
    expect(r.usable).toBe(false);
    expect(tryThisPack(apparatus, {}).activities).toEqual([]);
  });
});
