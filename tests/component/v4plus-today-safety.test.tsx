// G+1 safety (P126 finding in #449 root code; P12; 04-EXPERTISE-PACKS safety): the plan title and Try This on Today pass
// the same fail-closed age + equipment check as the studios (L2 src/space/studio.ts: isGated / fitsSafety). Before a
// physical batch's age band AND equipment are known, Today names only ground-level items made for every age band the pack
// serves, within the smallest template kit; no gated exercise (plank, bridge, crab football) is ever named.
import { describe, expect, it } from 'vitest';
import { getPack, type Activity, type AgeBand, type SessionTemplate } from '../../src/curriculum';
import { buildContext, composeFeed, type ContextInput } from '../../src/experience';
import { todaySafePack } from '../../src/experience/context';
import { derivePersona } from '../../src/persona';
import { addDays, batch, NOW, TZ, weekly } from '../v4plus/fixtures';

const gym = getPack('gymnastics');
const BANDS: AgeBand[] = ['3-5', '6-8', '9-12'];
const FLOOR = ['open floor space', 'mats'];
const GATED = ['Plank count', 'Bridge builders', 'Crab football'];
const tots = batch('t1', 'Tumble Tots Gymnastics 3-5');
const football = batch('f1', 'Football skills (no equipment)');
const input = (over: Partial<ContextInput> = {}): ContextInput => {
  const batches = over.batches ?? [tots];
  return {
    coachId: 'coach-arjun', persona: derivePersona({ profileName: 'Arjun Mehta', batches, activityText: 'gymnastics coach' }), now: NOW, timezone: TZ,
    batches, sessions: batches.flatMap(b => weekly(b.id, [1, 3, 5], '16:00', 45)), holidays: [], studentCount: 6,
    behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft', ...over,
  };
};
const safeGated = (x: { ageBands: AgeBand[]; equipment: string[] }) => BANDS.every(b => x.ageBands.includes(b)) && x.equipment.every(e => FLOOR.includes(e));
const byTitle = <T extends { title: string }>(list: T[], title: string | null | undefined) => list.find(x => x.title === title);

describe('gated (age or equipment unknown): only ground-level, all-ages items', () => {
  it('a 3–5 gymnastics batch: over 60 days and 5 coaches Today never names a gated exercise', () => {
    for (let d = 0; d < 60; d++) for (const coach of ['a', 'b', 'c', 'd', 'e']) {
      const ctx = buildContext(input({ coachId: `coach-${coach}`, now: new Date(NOW.getTime() + d * 86_400_000) }));
      const feed = composeFeed(ctx);
      const text = JSON.stringify(feed.sections);
      for (const g of GATED) expect(text, `day ${d} coach ${coach}`).not.toContain(g);
      if (ctx.tryThis) expect(safeGated(byTitle<Activity>(gym.activities, ctx.tryThis.title)!), ctx.tryThis.title).toBe(true);
      const plan = ctx.nextSession?.planTitle;
      if (plan) expect(safeGated(byTitle<SessionTemplate>(gym.sessionTemplates, plan)!), plan).toBe(true);
    }
  });
  it('the age band alone is not enough (equipment unknown): still the ground-level kit only', () => {
    const p = todaySafePack(gym, { ageBand: '6-8' });
    expect(p.activities.every(a => a.equipment.every(e => FLOOR.includes(e)))).toBe(true);
    expect(p.activities.map(a => a.title)).not.toContain('Crab football');
  });
  it('QA #454: a known 6–8 or 9–12 band with unknown equipment still gets ALL-AGES ground-level content only (P12, #452)', () => {
    for (const ageBand of ['6-8', '9-12'] as const) {
      const p = todaySafePack(gym, { ageBand });
      const names = [...p.activities.map(a => a.title), ...p.sessionTemplates.map(t => t.title)];
      for (const g of [...GATED, 'Little strength circuit']) expect(names, `${ageBand}: ${g}`).not.toContain(g);
      expect(p.activities.every(safeGated) && p.sessionTemplates.every(safeGated)).toBe(true);
      for (let d = 0; d < 30; d++) {
        const f = composeFeed(buildContext(input({ batchSafety: { t1: { ageBand } }, now: new Date(NOW.getTime() + d * 86_400_000) })));
        for (const g of [...GATED, 'Little strength circuit']) expect(JSON.stringify(f.sections)).not.toContain(g);
      }
    }
  });
  it('QA #454 r2: a known band the pack does not serve (13+) gets nothing while gated, with or without a kit', () => {
    for (const equipment of [undefined, [], ['open floor space']]) {
      const p = todaySafePack(gym, { ageBand: '13+', equipment });
      expect(p.activities, JSON.stringify(equipment)).toEqual([]);
      expect(p.sessionTemplates, JSON.stringify(equipment)).toEqual([]);
    }
    const f = composeFeed(buildContext(input({ batchSafety: { t1: { ageBand: '13+' } } })));
    expect(buildContext(input({ batchSafety: { t1: { ageBand: '13+' } } })).nextSession?.planTitle).toBeNull();
    expect(f.sections.find(c => c.type === 'nextClass')!.description).not.toMatch(/Peek at your plan: /);
  });
  it('QA #454 r2: a stated kit narrows the gated set (ground level ∩ stated): open floor only → no mat items', () => {
    const p = todaySafePack(gym, { equipment: ['open floor space'] });
    const names = p.activities.map(a => a.title);
    for (const mat of ['Log roll lanes', 'Tuck and stretch', 'Balance explorer']) expect(names).not.toContain(mat);
    expect(p.activities.every(a => a.equipment.every(e => e === 'open floor space'))).toBe(true);
    expect(p.activities.length).toBeGreaterThan(0);
    expect(p.sessionTemplates.every(t => t.equipment.every(e => e === 'open floor space'))).toBe(true);
  });
  it('equipment alone is not enough (age unknown): only items for every age band', () => {
    const p = todaySafePack(gym, { equipment: [...FLOOR, 'soft ball', 'cones'] });
    for (const g of GATED) expect(p.activities.map(a => a.title)).not.toContain(g);
  });
  it('a no-equipment football batch never gets a gated gymnastics item, and a non-physical pack is unchanged', () => {
    for (let d = 0; d < 30; d++) {
      const f = composeFeed(buildContext(input({ batches: [football], now: new Date(NOW.getTime() + d * 86_400_000) })));
      for (const g of GATED) expect(JSON.stringify(f.sections)).not.toContain(g);
    }
    expect(todaySafePack(getPack('drawing'), {})).toBe(getPack('drawing'));
  });
});

describe('known age band and equipment (batch safety given): the studios\' rule', () => {
  it('6–8 with mats, ball and cones may name crab football; 3–5 with everything never names a 6+ item', () => {
    const older = todaySafePack(gym, { ageBand: '6-8', equipment: [...FLOOR, 'soft ball', 'cones'] });
    expect(older.activities.map(a => a.title)).toContain('Crab football');
    const young = todaySafePack(gym, { ageBand: '3-5', equipment: [...FLOOR, 'soft ball', 'cones', 'beanbags', 'floor tape'] });
    for (const g of GATED) expect(young.activities.map(a => a.title)).not.toContain(g);
  });
  it('batch safety reaches the plan title of that batch\'s next class', () => {
    const titles = new Set<string>();
    for (let d = 0; d < 21; d++) {
      const ctx = buildContext(input({ batchSafety: { t1: { ageBand: '3-5', equipment: FLOOR } }, now: new Date(Date.parse(`${addDays('2026-12-14', d)}T03:30:00Z`)) }));
      if (ctx.nextSession?.planTitle) titles.add(ctx.nextSession.planTitle);
    }
    for (const t of titles) expect(byTitle<SessionTemplate>(gym.sessionTemplates, t)!.ageBands).toContain('3-5');
    expect(titles.size).toBeGreaterThan(0);
  });
  it('no safe template → no plan title (never a fallback to an unsafe one); no safe idea → the empty state', () => {
    const none = { ...gym, sessionTemplates: gym.sessionTemplates.map(t => ({ ...t, equipment: ['trampoline'] })), activities: gym.activities.map(a => ({ ...a, equipment: ['trampoline'] })) };
    const p = todaySafePack(none, {});
    expect(p.sessionTemplates).toEqual([]);
    expect(p.activities).toEqual([]);
  });
});
