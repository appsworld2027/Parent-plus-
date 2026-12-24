// P289 for P125: before the coach has answered the kit question, every sport course gives each age it serves a lesson and a month of its own,
// from the basic kit alone. What a child's safety depends on is never taken for granted.
import { describe, expect, it } from 'vitest';
import { PACK_LOADERS, safeCourse, type AgeBand } from '../../src/curriculum';

const SPORTS = ['gymnastics', 'football', 'swimming', 'cricket', 'badminton', 'tennis', 'basketball', 'skating', 'martial_arts', 'yoga'] as const;
const PROTECTS = /skates|helmet|guard|pads|gloves|spotter|adult|trampoline|beam|chair|wall|pool|water/i;

describe.each(SPORTS)('%s with the basic kit alone', code => {
  const get = async () => PACK_LOADERS[code]!();
  it('gives every age it serves a lesson, an idea and a month the course wrote', async () => {
    const p = await get(), bands = [...new Set(p.sessionTemplates.flatMap(t => t.ageBands))] as AgeBand[]; expect(bands.length).toBeGreaterThan(2);
    for (const ageBand of bands) {
      const c = safeCourse(p, { ageBand }), ids = new Set(c.sessionTemplates.map(t => t.id));
      expect(ids.size, `${ageBand} lessons`).toBeGreaterThan(0); expect(c.activities.length, `${ageBand} ideas`).toBeGreaterThan(0);
      expect(p.roadmaps.map(r => r.id), `${ageBand} month`).toContain(c.roadmaps[0]?.id); // not the stand-in "safe-month"
      for (const w of c.roadmaps[0].weeks) { expect(w.templateIds.length, `${ageBand} ${w.theme}`).toBeGreaterThan(0); for (const id of w.templateIds) expect(ids.has(id), id).toBe(true); }
    }
  });
  it('takes nothing for granted that keeps a child safe', async () => {
    const p = await get(); for (const k of p.basicKit ?? []) expect(k).not.toMatch(PROTECTS);
    for (const ageBand of ['3-5', '6-8', '9-12', '13+'] as const) { const c = safeCourse(p, { ageBand }); for (const x of [...c.sessionTemplates, ...c.activities]) for (const e of x.equipment) expect(e, x.id).not.toMatch(PROTECTS); }
  });
});

describe('the kit answer still decides', () => {
  it('skating: wheels only with skates and the full kit; then the month on wheels comes first', async () => {
    const p = await PACK_LOADERS.skating!(), kit = [...new Set(p.sessionTemplates.flatMap(t => t.equipment))];
    expect(safeCourse(p, { ageBand: '6-8', equipment: kit }).roadmaps[0].id).toBe('sk-month-1');
    expect(safeCourse(p, { ageBand: '6-8', equipment: kit.filter(e => e !== 'helmet') }).sessionTemplates.some(t => t.equipment.includes('skates'))).toBe(false);
  });
});
