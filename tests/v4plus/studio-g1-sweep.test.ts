// G+1 blocker B1 (P145 sweep on root 9ff478a6): the studios use the engine's ONE gate (fitsGate / isGated, src/teaching)
// and never throw during render. Permanent sweep: gymnastics × every age band (and unknown) × every subset of the pack's
// kit. For each case: the plan, every Try This idea and every roadmap row the studio offers passes fitsGate; nothing throws.
import { describe, expect, it } from 'vitest';
import { getPack, type AgeBand } from '../../src/curriculum';
import { buildRoadmap, fitsGate } from '../../src/teaching';
import { packEquipment, roadmapRowPlan, studioIdea, studioPlan, tryThisPack } from '../../src/space';
import { NOW, TZ, weekly } from './fixtures';

const gym = getPack('gymnastics');
const KIT = packEquipment(gym);
const subsets = (xs: string[]) => xs.reduce<string[][]>((acc, x) => [...acc, ...acc.map(s => [...s, x])], [[]]);
const AGES: (AgeBand | undefined)[] = [undefined, '3-5', '6-8', '9-12', '13+'];
const cases = AGES.flatMap(ageBand => subsets(KIT).map(equipment => ({ ageBand, equipment })));
const tpl = (id: string) => gym.sessionTemplates.find(t => t.id === id)!;

describe('G+1 B1 (a): Try This offers only what the gate allows; gated kit = ground ∩ stated', () => {
  it("P145 repro: age unknown, stated kit ['open floor space'] → no idea needing mats", () => {
    const p = tryThisPack(gym, { equipment: ['open floor space'] });
    expect(p.activities.map(a => a.id)).not.toEqual(expect.arrayContaining(['gy-a-balance']));
    for (const id of ['gy-a-balance', 'gy-a-tuck', 'gy-a-stretch-story']) expect(p.activities.some(a => a.id === id), id).toBe(false);
    expect(p.activities.every(a => a.equipment.every(e => e === 'open floor space'))).toBe(true);
  });
  it(`every offered idea passes fitsGate (${cases.length} cases)`, () => {
    for (const s of cases) for (const a of tryThisPack(gym, s).activities) expect(fitsGate(gym, s, a) && a.supervised, `${s.ageBand} ${s.equipment} ${a.id}`).toBe(true);
  });
  it('studioIdea never throws and never returns an idea outside the gate', () => {
    for (const s of cases) {
      const i = studioIdea({ pack: gym, coachId: 'c', date: '2026-12-14', history: [], ...s });
      if (i) expect(fitsGate(gym, s, i), `${s.ageBand} ${s.equipment}`).toBe(true);
    }
  });
});

describe('G+1 B1 (b): studioPlan never throws; a plan it offers passes the gate, otherwise it gives the reason', () => {
  it("P145 repro: age unknown, stated kit ['open floor space'] → no throw, a Supervise reason", () => {
    const r = studioPlan({ pack: gym, minutes: 45, equipment: ['open floor space'] });
    expect(r.plan).toBeNull();
    expect(r.usable).toBe(false);
    expect(r.blockedReason).toMatch(/^Supervise closely/);
  });
  it(`every case × Another idea 0–3 (${cases.length * 4} plans)`, () => {
    for (const s of cases) for (let n = 0; n < 4; n++) {
      let r!: ReturnType<typeof studioPlan>;
      expect(() => { r = studioPlan({ pack: gym, minutes: 45, another: n, ...s }); }, `${s.ageBand} ${s.equipment}`).not.toThrow();
      if (r.plan) expect(fitsGate(gym, s, tpl(r.plan.templateId)), `${s.ageBand} ${s.equipment} ${r.plan.templateId}`).toBe(true);
      else expect(r.blockedReason, `${s.ageBand} ${s.equipment}`).toBeTruthy();
      if (r.usable) expect(r.plan).not.toBeNull();
    }
  });
});

describe('G+1 B1 (c): roadmapRowPlan never throws; only rows that pass the gate open', () => {
  const months = (['3-5', '6-8', '9-12'] as AgeBand[]).map(ageBand => buildRoadmap({ pack: gym, batchId: 'g1', sessions: weekly('g1', [1, 3, 5], '16:00'), now: NOW, timezone: TZ, ageBand }));
  it(`every case × every row of every month`, () => {
    for (const m of months) for (const s of cases) for (const row of m.weeks.flatMap(w => w.sessions)) {
      let r!: ReturnType<typeof roadmapRowPlan>;
      expect(() => { r = roadmapRowPlan(m, row.sessionId, gym, s); }, `${s.ageBand} ${s.equipment} ${row.templateId}`).not.toThrow();
      if (r.kind === 'plan') expect(fitsGate(gym, s, tpl(r.plan.templateId))).toBe(true);
      else expect(['unsafe', 'removed', 'missing']).toContain(r.kind);
    }
  });
});
