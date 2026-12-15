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
