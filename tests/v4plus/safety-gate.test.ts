// G+1 safety gate in the engines (P12, D-V4P-06, 16.12; spec M11 "Safety (P12)"; refines 11.08 and 12.01 for physical packs): a physical pack never falls back to an
// unsafe template or idea when age band or equipment rules it out. Before both are known, only ground-level content made for
// every age band the pack serves. When nothing fits: no plan or idea, a safe alternative and a one-line "Supervise" reason.
// Fictional data only. Lane L4 (P128), branch v4plus/w2-safety-gate.
import { describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import { buildPlan, chooseTemplates, pickTryThis, safePlan, safeTryThis, SAFE_PRE_KIT } from '../../src/teaching';

const gym = getPack('gymnastics');
const drawing = getPack('drawing');
const bands = (ids: string[]) => ids.map(id => gym.sessionTemplates.find(t => t.id === id)!);
const ids = (list: { id: string }[]) => list.map(t => t.id);

describe('planner: age and equipment never fall back on a physical pack', () => {
  it('repro: 6–8 with only open floor space gets no template that needs mats (not "Find your balance")', () => {
    const list = chooseTemplates({ pack: gym, ageBand: '6-8', equipment: ['open floor space'] });
    expect(list).toEqual([]);
    const r = safePlan({ pack: gym, minutes: 45, ageBand: '6-8', equipment: ['open floor space'] });
    expect(r.plan).toBeNull();
    expect(r.gated).toBe(false);
    expect(r.alternative).toBe('Warm-up and observation only');
    expect(r.reason).toMatch(/^Supervise closely: /);
    expect(() => buildPlan({ pack: gym, minutes: 45, ageBand: '6-8', equipment: ['open floor space'] })).toThrow(/^Supervise closely: /);
  });
  it('13+ (an age band the gymnastics pack does not serve) gets no plan, even with full kit', () => {
    const r = safePlan({ pack: gym, minutes: 45, ageBand: '13+', equipment: ['open floor space', 'mats', 'cones'] });
    expect(r.plan).toBeNull();
    expect(r.reason).toMatch(/13\+/);
  });
  it('known age and kit: only templates for that age whose equipment the coach has', () => {
    const list = chooseTemplates({ pack: gym, ageBand: '3-5', equipment: ['open floor space', 'mats'] });
    expect(list.length).toBeGreaterThan(0);
    for (const t of list) { expect(t.ageBands).toContain('3-5'); expect(t.equipment.every(e => ['open floor space', 'mats'].includes(e))).toBe(true); }
    expect(ids(list)).not.toContain('gy-strength');            // 6–12 only
    expect(ids(list)).not.toContain('gy-jumps');               // needs cones
    const r = safePlan({ pack: gym, minutes: 45, ageBand: '3-5', equipment: ['Mats', ' open floor space '] });
    expect(r.plan?.templateId).toBe(list[0].id);               // case and spaces in equipment words do not matter
    expect(r.gated).toBe(false);
    expect(r.reason).toBeUndefined();
  });
  it('before age band and equipment are both known (gated): ground level only; a stated age is honoured; the reason names what is missing', () => {
    expect(SAFE_PRE_KIT).toEqual(['open floor space', 'mats']);
    const cases = [
      { input: {}, bands: ['3-5', '6-8', '9-12'], reason: 'Supervise closely: choose the age group and the equipment you have to see every exercise.' },
      { input: { ageBand: '6-8' as const }, bands: ['6-8'], reason: 'Supervise closely: choose the equipment you have to see every exercise.' },
      { input: { ageBand: '6-8' as const, equipment: [] }, bands: ['6-8'], reason: 'Supervise closely: choose the equipment you have to see every exercise.' },
      { input: { equipment: ['open floor space', 'mats', 'cones'] }, bands: ['3-5', '6-8', '9-12'], reason: 'Supervise closely: choose the age group to see every exercise.' },
    ];
    for (const c of cases) {
      const list = chooseTemplates({ pack: gym, ...c.input });
      expect(list.length).toBeGreaterThan(0);
      for (const t of list) {
        expect(t.equipment.every(e => SAFE_PRE_KIT.includes(e))).toBe(true);
        expect(c.bands.every(b => t.ageBands.includes(b as never))).toBe(true);
      }
      expect(ids(list)).not.toContain('gy-jumps');
      const r = safePlan({ pack: gym, minutes: 45, ...c.input });
      expect(r.gated).toBe(true);
      expect(r.plan).not.toBeNull();
      expect(r.reason).toBe(c.reason);
    }
  });
  it('HIGH A (QA #457): while gated, the kit is the INTERSECTION of the ground-level kit and the stated kit (strictest wins)', () => {
    const floorOnly = chooseTemplates({ pack: gym, equipment: ['open floor space'] });
    expect(floorOnly).toEqual([]);                                         // every gym template also needs mats
    expect(chooseTemplates({ pack: gym, equipment: ['trampoline'] })).toEqual([]);
    expect(pickTryThis({ pack: gym, coachId: 'arjun', date: '2026-12-14', history: [], equipment: ['trampoline'] })?.equipment ?? []).toEqual([]);
    const r = safePlan({ pack: gym, minutes: 45, equipment: ['open floor space'] });
    expect(r).toMatchObject({ plan: null, gated: true, alternative: 'Warm-up and observation only' });
  });
  it('HIGH B (QA #457): an age band the pack does not serve, or an invalid one, gives nothing even while gated', () => {
    for (const ageBand of ['13+', '2-3', 'adult', ''] as never[]) {
      expect(chooseTemplates({ pack: gym, ageBand, equipment: [] })).toEqual([]);
      expect(safePlan({ pack: gym, minutes: 45, ageBand, equipment: [] }).plan).toBeNull();
      expect(pickTryThis({ pack: gym, coachId: 'arjun', date: '2026-12-14', history: [], ageBand })).toBeNull();
    }
    expect(safePlan({ pack: gym, minutes: 45, ageBand: '13+', equipment: ['open floor space', 'mats'] }).reason)
      .toBe('Supervise closely: nothing here is made for ages 13+. Choose another age group.');
  });
  it('the pre-gate never falls back: a physical pack whose every template needs apparatus gives no plan while gated', () => {
    const apparatus = { ...gym, sessionTemplates: bands(['gy-jumps']) };
    expect(chooseTemplates({ pack: apparatus })).toEqual([]);
    expect(safePlan({ pack: apparatus, minutes: 45 }).plan).toBeNull();
  });
  it('"Another idea", recent templates and roadmap order stay inside the safe list', () => {
    const safe = ids(chooseTemplates({ pack: gym, ageBand: '3-5', equipment: ['open floor space', 'mats'] }));
    for (let n = 0; n < 8; n++) expect(safe).toContain(buildPlan({ pack: gym, minutes: 45, ageBand: '3-5', equipment: ['open floor space', 'mats'], another: n }).templateId);
    expect(safe).toContain(buildPlan({ pack: gym, minutes: 45, ageBand: '3-5', equipment: ['open floor space', 'mats'], recentTemplateIds: safe, roadmapWeek: 2 }).templateId);
  });
  it('a forced templateId that the gate rules out is refused, not built', () => {
    expect(() => buildPlan({ pack: gym, minutes: 45, ageBand: '3-5', equipment: ['open floor space', 'mats'], templateId: 'gy-strength' })).toThrow(/^Supervise closely: /);
  });
  it('non-physical packs are unchanged: refinements still never empty the list', () => {
    expect(chooseTemplates({ pack: drawing, equipment: [] }).length).toBe(drawing.sessionTemplates.length);
    expect(safePlan({ pack: drawing, minutes: 60, ageBand: '13+' })).toMatchObject({ gated: false });
    expect(safePlan({ pack: drawing, minutes: 60, ageBand: '13+' }).plan).not.toBeNull();
  });
});

describe('Try This: the same gate', () => {
  const base = { pack: gym, coachId: 'arjun', history: [] };
  const days = Array.from({ length: 20 }, (_, i) => `2026-12-${String(i + 10).padStart(2, '0')}`);
  it('before age and equipment are known: only supervised ground-level ideas for every age band (never plank or crab football)', () => {
    for (const date of days) {
      const idea = pickTryThis({ ...base, date })!;
      expect(idea.supervised).toBe(true);
      expect(idea.equipment.every(e => SAFE_PRE_KIT.includes(e))).toBe(true);
      expect(['3-5', '6-8', '9-12'].every(b => idea.ageBands.includes(b as never))).toBe(true);
    }
    expect(safeTryThis({ ...base, date: days[0] })).toMatchObject({ gated: true, reason: 'Supervise closely: choose the age group and the equipment you have to see every exercise.' });
  });
  it('known age and kit: ideas for that band within that kit only; nothing fits → null with alternative and reason', () => {
    for (const date of days) {
      const idea = pickTryThis({ ...base, date, ageBand: '9-12', equipment: ['open floor space', 'mats'] });
      if (idea) { expect(idea.ageBands).toContain('9-12'); expect(idea.equipment.every(e => ['open floor space', 'mats'].includes(e))).toBe(true); }
    }
    const none = safeTryThis({ ...base, date: days[0], ageBand: '13+', equipment: ['open floor space', 'mats'] });
    expect(none.idea).toBeNull();
    expect(none.alternative).toBe('Warm-up and observation only');
    expect(none.reason).toMatch(/^Supervise closely: .*13\+/);
  });
  it('non-physical packs: equipment does not filter ideas', () => {
    expect(pickTryThis({ pack: drawing, coachId: 'ananya', date: days[0], history: [], equipment: [] })).not.toBeNull();
  });
});

describe('prep reuse copy (4.09): "Adapt twice times" bug', () => {
  it('two batches → "Prepare once. Adapt twice."; three → "Adapt three times."', async () => {
    const { scheduleObservations } = await import('../../src/insights');
    const { batch, weekly, NOW, TZ } = await import('./fixtures');
    const title = (n: number) => {
      const batches = Array.from({ length: n }, (_, i) => batch(`p${i}`, `Batch ${i}`));
      const sessions = batches.flatMap((b, i) => weekly(b.id, [1], `${10 + i}:00`));
      const expertise = Object.fromEntries(batches.map(b => [b.id, 'drawing' as const]));
      return scheduleObservations({ batches, sessions, holidays: [], now: NOW, timezone: TZ, batchExpertise: expertise }).find(o => o.kind === 'prep_reuse')?.title;
    };
    expect(title(2)).toBe('Prepare once. Adapt twice.');
    expect(title(3)).toBe('Prepare once. Adapt three times.');
    expect(title(12)).toBe('Prepare once. Adapt 12 times.');
  });
});

describe('roadmap row → plan passes the coach age group and kit to the gate (13.05 + G+1)', () => {
  it('a row the gate allows with the coach kit opens; without the kit it is refused, never an unsafe plan', async () => {
    const { buildRoadmap, planForRoadmapSession } = await import('../../src/teaching');
    const { arjun, NOW, TZ } = await import('./fixtures');
    const roadmap = buildRoadmap({ pack: gym, batchId: 'g1', sessions: arjun.sessions, now: NOW, timezone: TZ });
    const row = roadmap.weeks.flatMap(w => w.sessions).find(s => s.templateId === 'gy-jumps')!;
    expect(row).toBeTruthy();
    expect(planForRoadmapSession(roadmap, row.sessionId, gym, { ageBand: '6-8', equipment: ['open floor space', 'mats', 'cones'] })!.templateId).toBe('gy-jumps');
    expect(() => planForRoadmapSession(roadmap, row.sessionId, gym)).toThrow(/^Supervise closely: /);
  });
});
