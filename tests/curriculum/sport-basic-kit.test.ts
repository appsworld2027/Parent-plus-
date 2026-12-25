// P289 for P125: before the coach has answered the kit question, every sport course gives each age it serves a lesson and a month of its own,
// from the basic kit alone. What a child's safety depends on is never taken for granted.
import { describe, expect, it } from 'vitest';
import { gateActivity, safeCourse, type AgeBand } from '../../src/curriculum';
import { COURSE_FILES as PACK_LOADERS } from '../support/courses'; // held courses too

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
  it('also when the age is not known, and for every specialisation: a lesson, and a month that is not one lesson four times over', async () => {
    const p = await get(), bands = [...new Set(p.sessionTemplates.flatMap(t => t.ageBands))] as AgeBand[];
    for (const specialisation of [undefined, ...Object.keys(p.specialisations)]) for (const ageBand of [undefined, ...bands]) {
      const c = safeCourse(p, { ageBand, specialisation }), at = `${specialisation} ${ageBand}`;
      expect(c.sessionTemplates.length, at).toBeGreaterThan(0); expect(new Set(c.roadmaps[0]?.weeks.flatMap(w => w.templateIds)).size, at).toBeGreaterThan(1);
    }
  });
  it('takes nothing for granted that keeps a child safe', async () => {
    const p = await get(); for (const k of p.basicKit ?? []) expect(k).not.toMatch(PROTECTS);
    for (const ageBand of ['3-5', '6-8', '9-12', '13+'] as const) { const c = safeCourse(p, { ageBand }); for (const x of [...c.sessionTemplates, ...c.activities]) for (const e of x.equipment) expect(e, x.id).not.toMatch(PROTECTS); }
  });
});

const YOUNGEST: Record<AgeBand, number> = { '3-5': 3, '6-8': 6, '9-12': 9, '13+': 13 };
const words = (x: object) => Object.entries(x).filter(([k]) => ['title', 'objective', 'stages', 'preparation', 'steps', 'easier', 'harder'].includes(k)).map(([, v]) => JSON.stringify(v)).join(' ');
describe('the kit answer still decides', () => {
  it.each(SPORTS)('%s: nothing is shown whose skill needs kit that is neither named nor basic', async code => {
    const p = await PACK_LOADERS[code]!();
    for (const equipment of [undefined, ['cones']]) for (const ageBand of ['3-5', '6-8', '9-12', '13+'] as const) {
      const c = safeCourse(p, { ageBand, equipment }), has = [...(p.basicKit ?? []), ...(equipment ?? [])];
      for (const x of [...c.sessionTemplates, ...c.activities]) expect(gateActivity(code, words(x), { youngestAge: YOUNGEST[ageBand], equipment: has }), `${x.id} ${ageBand} ${equipment}`).toMatchObject({ allowed: true });
    }
  });
  it.each([['gymnastics', ['gy-rolls', 'gy-jumps', 'gy-bring-together'], 'gy-month-1'], ['martial_arts', ['mr-kicks', 'mr-punch-block', 'mr-breakfall'], 'mr-month-1']] as const)('%s: rolls, landings, kicks and breakfalls wait for mats; naming mats opens them and the first month', async (code, ids, month) => {
    const p = await PACK_LOADERS[code]!(), shown = (equipment?: string[]) => safeCourse(p, { ageBand: '6-8', equipment }), mats = code === 'martial_arts' ? 'thick mats' : 'mats'; // breakfalls ask for thick ones by name
    for (const id of ids) { expect(shown().sessionTemplates.map(t => t.id)).not.toContain(id); expect(shown(['cones']).sessionTemplates.map(t => t.id)).not.toContain(id); expect(shown([mats]).sessionTemplates.map(t => t.id)).toContain(id); }
    expect(shown([mats]).roadmaps[0].id).toBe(month);
  });
  it('skating: wheels only with skates and the full kit; then the month on wheels comes first', async () => {
    const p = await PACK_LOADERS.skating!(), kit = [...new Set(p.sessionTemplates.flatMap(t => t.equipment))];
    expect(safeCourse(p, { ageBand: '6-8', equipment: kit }).roadmaps[0].id).toBe('sk-month-1');
    expect(safeCourse(p, { ageBand: '6-8', equipment: kit.filter(e => e !== 'helmet') }).sessionTemplates.some(t => t.equipment.includes('skates'))).toBe(false);
  });
});
