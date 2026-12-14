// 13.06 (P134 finding, same class as #458 M2 / #484 H1): the age band is a HARD filter when choosing a roadmap variant.
// No roadmap made for the group's age → no roadmap (an honest empty month), never a roadmap made for other ages.
import { describe, expect, it } from 'vitest';
import { getPack, PACKS, type AgeBand } from '../../src/curriculum';
import { buildRoadmap, chooseVariant } from '../../src/teaching';
import { NOW, TZ, weekly } from './fixtures';

const gym = getPack('gymnastics');
const BANDS: AgeBand[] = ['3-5', '6-8', '9-12', '13+'];

describe('13.06 chooseVariant: age band is a hard filter', () => {
  it('a group no roadmap is made for (gymnastics, 13+) gets no variant, not a younger one', () => {
    expect(gym.roadmaps.some(r => r.ageBands.includes('13+'))).toBe(false);
    expect(chooseVariant(gym, '13+')).toBeNull();
  });
  it('for every pack and age band, a chosen variant is always made for that age band', () => {
    for (const pack of Object.values(PACKS)) for (const band of BANDS) {
      const v = chooseVariant(pack, band);
      if (v) expect(v.ageBands, `${pack.code} ${band}`).toContain(band);
      else expect(pack.roadmaps.some(r => r.ageBands.includes(band)), `${pack.code} ${band}`).toBe(false);
    }
  });
  it('no age band given: still a variant (nothing to filter on); level stays a preference, not a filter', () => {
    expect(chooseVariant(gym)).not.toBeNull();
    expect(chooseVariant(gym, '6-8', 'advanced')!.ageBands).toContain('6-8');
  });
});

describe('13.06 buildRoadmap: no fitting roadmap is an honest empty month', () => {
  it('13+ gymnastics: no weeks, marked unavailable for the age group, no crash', () => {
    const r = buildRoadmap({ pack: gym, batchId: 'g1', sessions: weekly('g1', [1, 3, 5], '16:00'), now: NOW, timezone: TZ, ageBand: '13+' });
    expect(r.weeks).toEqual([]);
    expect(r.unavailable).toBe('age');
    expect(r.batchId).toBe('g1');
  });
  it('a fitting age band still builds four weeks and is not marked unavailable', () => {
    const r = buildRoadmap({ pack: gym, batchId: 'g1', sessions: weekly('g1', [1, 3, 5], '16:00'), now: NOW, timezone: TZ, ageBand: '6-8' });
    expect(r.weeks).toHaveLength(4);
    expect(r.unavailable).toBeUndefined();
  });
});

// Same rule in the Course & Curriculum Engine (src/curriculum/resolve.ts variantFor): no roadmap for the age band → empty.
import { resolveCurriculum } from '../../src/curriculum';
describe('13.06 resolveCurriculum: no curriculum sequence from another age group', () => {
  it('gymnastics 13+: empty sequence, objectives and programme, marked unavailable for the age group', () => {
    const r = resolveCurriculum({ discipline: 'gymnastics', ageBand: '13+' });
    expect(r.unavailable).toBe('age');
    expect(r.sequence).toEqual([]);
    expect(r.progression).toEqual([]);
    expect(r.objectives).toEqual([]);
    expect(r.programme).toBe('');
    expect(r.variantId).toBe('');
    expect(r.vocabulary.length).toBeGreaterThan(0); // observation words are not age-specific
  });
  it('for every pack and age band the chosen sequence comes from a roadmap made for that band', () => {
    for (const pack of Object.values(PACKS)) for (const band of BANDS) {
      const r = resolveCurriculum({ discipline: pack.code, ageBand: band });
      const fits = pack.roadmaps.some(x => x.ageBands.includes(band));
      if (!fits) { expect(r.unavailable, `${pack.code} ${band}`).toBe('age'); continue; }
      expect(r.unavailable).toBeUndefined();
      expect(pack.roadmaps.find(x => x.id === r.variantId)!.ageBands, `${pack.code} ${band}`).toContain(band);
    }
  });
});
