// P145 LOW (via P148): pin the level fallback in variantFor (src/curriculum/resolve.ts). When no roadmap for the age band fits
// the level, the fallback stays among roadmaps for that age band (forAge), never the whole pack. Mutating
// "fits.length ? fits : forAge" to "... : pack.roadmaps" makes this test fail. Fictional pack data only.
import { describe, expect, it } from 'vitest';
import { getPack, type ExpertisePack } from '../../src/curriculum';
import { resolveFrom } from '../../src/curriculum/resolve';

const drawing = getPack('drawing');
const weeks = drawing.roadmaps[0].weeks;
// A: ages 6-8 and 9-12, beginners. B: ages 3-5 only, advanced (scores higher on level and on a single band if it were allowed).
const pack: ExpertisePack = { ...drawing, sessionTemplates: drawing.sessionTemplates.map(t => ({ ...t, ageBands: ['3-5', '6-8', '9-12', '13+'] })),
  roadmaps: [{ id: 'A', title: 'Older beginners', ageBands: ['6-8', '9-12'], levels: ['beginner'], weeks }, { id: 'B', title: 'Little advanced', ageBands: ['3-5'], levels: ['advanced'], weeks }] };

describe('variantFor level fallback stays inside the age band', () => {
  it('ages 6-8 at a level no 6-8 roadmap offers: the 6-8 roadmap, never the 3-5 one', () => {
    expect(resolveFrom(pack, { discipline: 'drawing', ageBand: '6-8', level: 'advanced' }).variantId).toBe('A');
  });
  it('the level still wins inside the age band when it fits', () => {
    expect(resolveFrom(pack, { discipline: 'drawing', ageBand: '3-5', level: 'advanced' }).variantId).toBe('B');
    expect(resolveFrom(pack, { discipline: 'drawing', ageBand: '9-12', level: 'beginner' }).variantId).toBe('A');
  });
});

// P147 MEDIUM on #505: pin the LEVEL inside one age band (two roadmaps for the same band, different levels), so the mutants
// "const fits = forAge" (level filter removed) and "level score = 0" are both caught.
describe('variantFor level filter and level score inside one age band', () => {
  const at = (roadmaps: ExpertisePack['roadmaps']): ExpertisePack => ({ ...pack, roadmaps });
  it('the level filter: a 6-8 beginner roadmap is never offered to an advanced 6-8 group (no-levels roadmap wins)', () => {
    const p = at([{ id: 'E', title: '6-8 beginners', ageBands: ['6-8'], levels: ['beginner'], weeks }, { id: 'F', title: 'Any level, 6-12', ageBands: ['6-8', '9-12'], weeks }]);
    expect(resolveFrom(p, { discipline: 'drawing', ageBand: '6-8', level: 'advanced' }).variantId).toBe('F');
    expect(resolveFrom(p, { discipline: 'drawing', ageBand: '6-8', level: 'beginner' }).variantId).toBe('E');
  });
  it('the level score: a roadmap made for the level beats a single-band roadmap with no level', () => {
    const p = at([{ id: 'G', title: 'Advanced 6-12', ageBands: ['6-8', '9-12'], levels: ['advanced'], weeks }, { id: 'H', title: '6-8 any level', ageBands: ['6-8'], weeks }]);
    expect(resolveFrom(p, { discipline: 'drawing', ageBand: '6-8', level: 'advanced' }).variantId).toBe('G');
  });
});

