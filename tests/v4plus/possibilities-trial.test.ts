// Requirement 6.05 trial class concept under the safety gate (P12, D-V4P-06; L4 finding on #465): never throws, never falls
// back to a template the coach's age group or kit rules out; when nothing fits it says so honestly. Fictional data only.
import { describe, expect, it } from 'vitest';
import { getPack, type AgeBand } from '../../src/curriculum';
import { freeWindows, NO_SAFE_TRIAL, opportunities, trialConcept } from '../../src/possibilities';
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
    const t = trialConcept(gym, { ageBand: '6-8', equipment: ['open floor space'] });
    expect(t).toEqual({ available: false, reason: NO_SAFE_TRIAL }); // every gymnastics template needs mats
    const withMats = trialConcept(gym, { ageBand: '6-8', equipment: ['open floor space', 'mats'] });
    expect(withMats.available && withMats.templateId).toBe('gy-body-awareness');
  });
  it('every age band × kit combination: an offered trial always fits the coach\'s age and kit', () => {
    const kits = [[], ['open floor space'], ['open floor space', 'mats'], ['open floor space', 'mats', 'cones']];
    for (const ageBand of [undefined, '3-5', '6-8', '9-12', '13+'] as (AgeBand | undefined)[]) for (const equipment of kits) {
      const t = trialConcept(gym, { ageBand, equipment });
      if (!t.available) continue;
      const used = tpl(t.templateId);
      if (ageBand) expect(used.ageBands).toContain(ageBand);
      const kit = ageBand && equipment.length ? equipment : ['open floor space', 'mats'].filter(e => !equipment.length || equipment.includes(e));
      expect(used.equipment.every(e => kit.includes(e)), `${ageBand} ${equipment}`).toBe(true);
    }
  });
  it('gated (age or kit unknown): warm-up and observation only, from a template safe for every age band', () => {
    const t = trialConcept(gym);
    expect(t.available).toBe(true);
    if (t.available) { expect(t.specific).toBe(false); expect(t.stages.map(s => s.kind)).toEqual(['warmup', 'observe']); }
  });
  it('a non-physical pack is unaffected', () => {
    expect(trialConcept(getPack('drawing'), { ageBand: '13+' })).toMatchObject({ available: true, minutes: 30 });
  });
});
