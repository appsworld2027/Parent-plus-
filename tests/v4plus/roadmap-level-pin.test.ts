// P147 LOW (via P148): pin chooseVariant's level filter and level score inside one age band (src/teaching/roadmap.ts), the same
// pins as tests/v4plus/curriculum-level-pin.test.ts for resolve.ts. Mutants "const fits = forAge" and "level score = 0" each fail.
import { describe, expect, it } from 'vitest';
import { getPack, type ExpertisePack } from '../../src/curriculum';
import { chooseVariant } from '../../src/teaching';

const drawing = getPack('drawing');
const weeks = drawing.roadmaps[0].weeks;
const at = (roadmaps: ExpertisePack['roadmaps']): ExpertisePack => ({ ...drawing, roadmaps });

describe('chooseVariant level filter and level score inside one age band', () => {
  it('the level filter: a 6-8 beginner roadmap is never chosen for an advanced 6-8 group (the no-levels roadmap is)', () => {
    const p = at([{ id: 'E', title: '6-8 beginners', ageBands: ['6-8'], levels: ['beginner'], weeks }, { id: 'F', title: 'Any level, 6-12', ageBands: ['6-8', '9-12'], weeks }]);
    expect(chooseVariant(p, '6-8', 'advanced')?.id).toBe('F');
    expect(chooseVariant(p, '6-8', 'beginner')?.id).toBe('E');
  });
  it('the level score: a roadmap made for the level beats a single-band roadmap with no level', () => {
    const p = at([{ id: 'G', title: 'Advanced 6-12', ageBands: ['6-8', '9-12'], levels: ['advanced'], weeks }, { id: 'H', title: '6-8 any level', ageBands: ['6-8'], weeks }]);
    expect(chooseVariant(p, '6-8', 'advanced')?.id).toBe('G');
  });
  it('the fallback stays inside the age band', () => {
    const p = at([{ id: 'A', title: 'Older beginners', ageBands: ['6-8', '9-12'], levels: ['beginner'], weeks }, { id: 'B', title: 'Little advanced', ageBands: ['3-5'], levels: ['advanced'], weeks }]);
    expect(chooseVariant(p, '6-8', 'advanced')?.id).toBe('A');
  });
});
