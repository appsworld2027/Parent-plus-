// Requirement 6.05 trial class concept under the safety gate (P12, D-V4P-06; L4 finding on #465): never throws, never falls
// back to a template the coach's age group or kit rules out; when nothing fits it says so honestly. Fictional data only.
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, BAND_MIN_AGE, gateActivity, getPack, loadPack, preGateTemplates, type AgeBand, type ExpertisePack } from '../../src/curriculum';
import { freeWindows, NO_SAFE_TRIAL, opportunities, trialCandidates, trialConcept } from '../../src/possibilities';
import { ananya, NOW, TZ } from './fixtures';

const gym = getPack('gymnastics');
const windows = freeWindows({ batches: ananya.batches, sessions: ananya.sessions, now: NOW, timezone: TZ });
const tpl = (id: string) => gym.sessionTemplates.find(t => t.id === id)!;

describe('6.05 trial concept under the safety gate', () => {
  it('an age group the pack does not serve (13+ gymnastics): no trial idea, a plain reason, no throw', () => {
    expect(() => trialConcept(gym, { ageBand: '13+', equipment: ['open floor space', 'mats'] })).not.toThrow();
    expect(trialConcept(gym, { ageBand: '13+', equipment: ['open floor space', 'mats'] })).toEqual({ available: false, reason: NO_SAFE_TRIAL });
    expect(opportunities(gym, windows, { month: 12, ageBand: '13+', equipment: ['open floor space', 'mats'] }).filter(o => o.kind === 'trial')).toEqual([]);
  });
  it('kit that rules out the first template: picks the first template that fits, never the unsafe one', () => {
    expect(trialConcept(gym, { ageBand: '6-8', equipment: ['open floor space'] })).toEqual({ available: false, reason: NO_SAFE_TRIAL }); // every template needs mats
    const withMats = trialConcept(gym, { ageBand: '6-8', equipment: ['open floor space', 'mats'] });
    expect(withMats.available && withMats.templateId).toBe('gy-body-awareness');
  });
  it('stated kit is trimmed and case-folded before matching (P147 mutation)', () => {
    const t = trialConcept(gym, { ageBand: '6-8', equipment: [' Open Floor Space ', 'MATS'] });
    expect(t.available && t.templateId).toBe('gy-body-awareness');
  });
  it('every age band × kit combination: an offered trial passes the shared curriculum gate (P147 HIGH)', () => {
    const kits = [[], ['open floor space'], ['open floor space', 'mats'], ['open floor space', 'mats', 'cones']];
    const pre = new Set(preGateTemplates(gym).map(t => t.id));
    for (const ageBand of [undefined, '3-5', '6-8', '9-12', '13+'] as (AgeBand | undefined)[]) for (const equipment of kits) {
      const t = trialConcept(gym, { ageBand, equipment });
      if (!t.available) continue;
      const used = tpl(t.templateId);
      if (ageBand) expect(used.ageBands).toContain(ageBand);
      else expect(['3-5', '6-8', '9-12'].every(b => used.ageBands.includes(b as AgeBand)), `all-ages ${equipment}`).toBe(true); // P147: no age = all-ages only
      if (ageBand && equipment.length) {
        const text = [used.title, used.objective, ...used.stages.flatMap(x => [x.title, ...x.steps])].join(' \n ');
        expect(gateActivity('gymnastics', text, { youngestAge: BAND_MIN_AGE[ageBand], equipment }).allowed, `${ageBand} ${equipment}`).toBe(true);
        expect(used.equipment.every(e => equipment.includes(e))).toBe(true);
      } else expect(pre.has(t.templateId), `${ageBand} ${equipment}`).toBe(true);
    }
  });
  it('gated gymnastics never gets a jumping template: only the shared pre-gate template, and only for an age it serves (P147)', () => {
    // 24 Dec 2026 (P280 on #818): body awareness opens with animal walks and no longer with frog jumps, so it may be shown before the mats are named.
    expect(preGateTemplates(gym).map(x => x.id)).toEqual(['gy-body-awareness', 'gy-animal-play']);
    for (const x of preGateTemplates(gym)) expect(JSON.stringify([x.title, x.objective, x.stages])).not.toMatch(/\bjump|\bhop|\broll|\bland/i);
    for (const ageBand of [undefined, '3-5', '6-8', '9-12'] as (AgeBand | undefined)[]) { const t = trialConcept(gym, { ageBand }); expect(t.available && t.templateId, `${ageBand}`).toBe('gy-body-awareness'); }
    expect(trialConcept(gym, { ageBand: '13+' })).toEqual({ available: false, reason: NO_SAFE_TRIAL }); // the course does not serve 13+
  });
  it('yoga (lazy pack): the trial follows the shared gate exactly: the first pre-gate template in roadmap order', async () => {
    const yoga = await loadPack('yoga' as never) as ExpertisePack;
    const pre = new Set(preGateTemplates(yoga).map(x => x.id));
    const order = [...new Set([...yoga.roadmaps[0].weeks.flatMap(w => w.templateIds), ...yoga.sessionTemplates.map(x => x.id)])];
    const bands = [...new Set(yoga.sessionTemplates.flatMap(x => x.ageBands))];
    const allAges = (id: string) => bands.every(b => yoga.sessionTemplates.find(x => x.id === id)!.ageBands.includes(b));
    const expected = order.find(id => pre.has(id) && allAges(id));
    const t = trialConcept(yoga);
    expect(t.available ? t.templateId : undefined).toBe(expected);
    expect(t.available && t.templateId).not.toBe('yo-partner'); // 6-12 only: never offered with no age (P147)
    // once age and kit are known, the shared gate decides for that age (a 3-5 group never gets an OLDER-only template)
    const young = trialConcept(yoga, { ageBand: '3-5', equipment: ['yoga mat'] });
    if (young.available) expect(yoga.sessionTemplates.find(x => x.id === young.templateId)!.ageBands).toContain('3-5');
  });
  it('a template the planner refuses is skipped, never thrown (P147 mutation on catch)', () => {
    const drawing = getPack('drawing');
    const firstId = drawing.roadmaps[0].weeks[0].templateIds[0], first = drawing.sessionTemplates.find(x => x.id === firstId)!;
    expect(trialConcept(drawing).available && (trialConcept(drawing) as { templateId: string }).templateId).toBe(firstId);
    const broken = { ...drawing, sessionTemplates: drawing.sessionTemplates.map(x => x.id === firstId ? { ...x, stages: [] } : x) }; // empty stages make buildPlan throw
    const t = trialConcept(broken);
    expect(t.available && t.templateId).not.toBe(first.id);
    expect(t.available).toBe(true);
  });
  it('gated (kit unknown): warm-up and observation only', () => {
    const t = trialConcept(gym, { ageBand: '3-5' });
    expect(t.available).toBe(true);
    if (t.available) { expect(t.specific).toBe(false); expect(t.stages.map(s => s.kind)).toEqual(['warmup', 'observe']); }
  });
  it('a non-physical pack is unaffected', () => {
    expect(trialConcept(getPack('drawing'), { ageBand: '13+' })).toMatchObject({ available: true, minutes: 30 });
  });
});

describe('W2 gate blocker B2: trialConcept never throws (P145 sweep on 9ff478a6)', () => {
  const FLOOR = ['open floor space'];
  const FULL = ['open floor space', 'mats', 'cones', 'spotter (second adult)', 'low beam', 'trampoline', 'soft ball', 'music player'];
  it('13+ with the full kit, [open floor] only for every band, and unknown age + [open floor] return a result, never an exception', () => {
    const cases: [AgeBand | undefined, string[]][] = [['13+', FULL], ['3-5', FLOOR], ['6-8', FLOOR], ['9-12', FLOOR], ['13+', FLOOR], [undefined, FLOOR]];
    for (const [ageBand, equipment] of cases) {
      const t = trialConcept(gym, { ageBand, equipment });
      expect(t.available === false ? t.reason : t.templateId, `${ageBand} ${equipment}`).toBeTruthy();
      if (!t.available) expect(t.reason).toBe(NO_SAFE_TRIAL);
    }
    expect(trialConcept(gym, { ageBand: '13+', equipment: FULL })).toEqual({ available: false, reason: NO_SAFE_TRIAL });
    expect(trialConcept(gym, { equipment: FLOOR })).toEqual({ available: false, reason: NO_SAFE_TRIAL });
  });
  it('the refusal carries the "Supervise" wording of the shared gate', () => {
    expect(NO_SAFE_TRIAL).toMatch(/^Supervise closely: /);
  });
  it('every pack (bundled and lazy) × every band (and none) × kits: never throws; an offered trial is a known template', async () => {
    const codes = ALL_PACK_CODES as readonly string[];
    expect(codes.length).toBeGreaterThanOrEqual(15);
    const kits = [[], FLOOR, ['open floor space', 'mats'], FULL, ['Yoga Mat'], ['soft ball', 'cones']];
    for (const code of codes) {
      const pack = (await loadPack(code as never).catch(() => getPack(code as never))) as ExpertisePack;
      for (const ageBand of [undefined, '3-5', '6-8', '9-12', '13+'] as (AgeBand | undefined)[]) for (const equipment of kits) {
        let t: ReturnType<typeof trialConcept> | undefined;
        expect(() => { t = trialConcept(pack, { ageBand, equipment }); }, `${code} ${ageBand} ${equipment}`).not.toThrow();
        if (t!.available) expect(pack.sessionTemplates.some(x => x.id === (t as { templateId: string }).templateId)).toBe(true);
      }
    }
  });
});

describe('all-ages rule is pinned before the planner (P147 LOW on #465)', () => {
  it('a synthetic physical pack whose only pre-gate template serves part of the bands: no candidate and no trial with no age', () => {
    const play = gym.sessionTemplates.find(x => x.id === 'gy-animal-play')!;
    const older = { ...gym.sessionTemplates.find(x => x.id === 'gy-jumps')!, id: 'syn-older', ageBands: ['6-8', '9-12'] as AgeBand[] };
    const synthetic = { ...gym, sessionTemplates: [{ ...play, ageBands: ['3-5'] as AgeBand[] }, older] } as ExpertisePack;
    expect(preGateTemplates(synthetic).map(x => x.id)).toEqual(['gy-animal-play']);
    expect(trialCandidates(synthetic)).toEqual([]);                       // removing the all-ages line makes this ['gy-animal-play']
    expect(trialCandidates(synthetic, { ageBand: '3-5' })).toEqual(['gy-animal-play']);
    expect(trialConcept(synthetic)).toEqual({ available: false, reason: NO_SAFE_TRIAL });
  });
});
