// What Ideas and the roadmap say comes from the course, never from a list in a screen (V6-SCR-19, V6-SCR-20, V6-R-07; QA-DEF-13443, 13444, 13355).
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, loadPack, safeCourse } from '../src/curriculum';
import { ideaOf, moreIdeas, noIdeasForAges, roadCard, roadLine, roadTitle, what, type ClassFacts } from '../src/v6/classes/picked';
import { PICTURES, shipped } from '../src/library';

const DATE = '2026-12-21', BANDS = [undefined, '3-5', '6-8', '9-12', '13+'] as const, facts = (course: string, ageBand?: ClassFacts['ageBand']): ClassFacts => ({ course, ageBand, week: 0, slot: 0 });
describe('the ideas under the idea of the day', () => {
  it('are up to three of this course that this class may be shown, each once, for every course and age', async () => {
    for (const code of ALL_PACK_CODES) { const pack = await loadPack(code);
      for (const band of BANDS) { const f = facts(code, band), day = ideaOf(pack, f, 'c1', DATE, []), more = moreIdeas(pack, f, 'c1', DATE, [], day), may = safeCourse(pack, what(f)).activities.map(a => a.id), ids = more.map(a => a.id);
        expect(ids.filter(id => !may.includes(id)), `${code} ${band}`).toEqual([]); expect(new Set([day?.id, ...ids]).size, `${code} ${band}`).toBe(ids.length + 1); expect(ids.length).toBeLessThanOrEqual(3); if (!pack.physical) expect(ids.length, `${code} ${band}`).toBe(day ? 3 : 0); /* tuition has nothing for 3 to 5 */ } }
  });
  it('leave out what the coach saved or put aside twice, and never repeat to fill the page', async () => {
    const pack = await loadPack('drawing'), f = facts('drawing', '6-8'), day = ideaOf(pack, f, 'c1', DATE, []), first = moreIdeas(pack, f, 'c1', DATE, [], day);
    const history = [{ id: first[0].id, state: 'saved', date: '2026-12-01', savedOn: '2026-12-01' }, { id: first[1].id, state: 'not_relevant', date: '2026-12-01', times: 2 }];
    const now = moreIdeas(pack, f, 'c1', DATE, history, day).map(a => a.id); expect(now).not.toContain(first[0].id); expect(now).not.toContain(first[1].id); expect(now).toHaveLength(3);
    const all = pack.activities.map(a => ({ id: a.id, state: 'saved', date: '2026-12-01', savedOn: '2026-12-01' })); expect(moreIdeas(pack, f, 'c1', DATE, all, day)).toEqual([]);
  });
  it('saving one moves nothing else today: the idea of the day and the other two stay, and one new card comes last (QA-DEF-13574)', async () => {
    for (const code of ['chess', 'gymnastics', 'drawing', 'cricket'] as const) for (const saved of [0, 1, 2]) for (const on of [DATE, '2026-12-22' /* the phone is a day ahead of the clock the choice goes by */]) {
      const pack = await loadPack(code), f = facts(code, '6-8'), day = ideaOf(pack, f, 'c1', DATE, [])!, first = moreIdeas(pack, f, 'c1', DATE, [], day), history = [{ id: first[saved].id, state: 'saved', date: on, savedOn: on }];
      expect(ideaOf(pack, f, 'c1', DATE, history)!.id, `${code} ${saved}`).toBe(day.id); const now = moreIdeas(pack, f, 'c1', DATE, history, day).map(x => x.id);
      expect(now.slice(0, 2), `${code} ${saved}`).toEqual(first.filter((_, i) => i !== saved).map(x => x.id)); expect(now).toHaveLength(3); expect(now).not.toContain(first[saved].id); expect(now).not.toContain(day.id);
    }
  });
  it('offer nothing on skates before kit check, falling and stopping were taught, whatever kit the class has (P266, P297)', async () => {
    const pack = await loadPack('skating'), equipment = [...new Set(pack.activities.flatMap(a => a.equipment))]; expect(pack.activities.some(a => a.equipment.includes('skates'))).toBe(true);
    for (const band of ['6-8', '9-12', '13+'] as const) for (const d of ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25']) { const f = { ...facts('skating', band), equipment }, all = [ideaOf(pack, f, 'c1', d, []), ...moreIdeas(pack, f, 'c1', d, [], ideaOf(pack, f, 'c1', d, []))]; expect(all.filter(x => x?.equipment.includes('skates')).map(x => x!.id), `${band} ${d}`).toEqual([]); }
  });
  it('where there is none, it is known whether the ages are the reason or the kit (QA-DEF-13717)', async () => {
    expect(noIdeasForAges(await loadPack('cricket'), facts('cricket', '3-5'))).toBe(true); expect(noIdeasForAges(await loadPack('gymnastics'), facts('gymnastics', '13+'))).toBe(true);
    for (const f of [facts('cricket', '9-12'), facts('cricket')]) expect(noIdeasForAges(await loadPack('cricket'), f)).toBe(false); // of an age that is not known nothing is said
  });
  it('are the same all day and others on another day', async () => {
    const pack = await loadPack('drawing'), f = facts('drawing', '6-8'), on = (d: string) => moreIdeas(pack, f, 'c1', d, [], null).map(a => a.id); expect(on(DATE)).toEqual(on(DATE));
    expect(new Set(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'].map(d => on(d).join())).size).toBeGreaterThan(1);
  });
});
describe('the roadmap', () => {
  it('has a title and a line of its own for every course; a course nobody has read yet has those of the general lessons it shows', async () => {
    const t = shipped, titles = new Set<string>(), lines = new Set<string>(); let held = 0;
    for (const code of ALL_PACK_CODES) { const shown = (await loadPack(code)).code; if (shown !== code) held++;
      expect(roadTitle(code)).toBe(`roadmap.title-${shown}`); expect(roadLine(code)).toBe(`today.road-line-${shown}`); expect(t(roadTitle(code)), code).toBeTruthy(); expect(t(roadLine(code)), code).toBeTruthy(); titles.add(t(roadTitle(code))); lines.add(t(roadLine(code))); }
    for (const code of ALL_PACK_CODES) { const card = t(roadCard(code)); expect(card, code).not.toMatch(/^A month/); expect(card.length, code).toBeLessThanOrEqual(30); } expect(new Set(ALL_PACK_CODES.map(code => t(roadCard(code)))).size).toBe(ALL_PACK_CODES.length - held); // V6 leaves "A month of" out on Today (review P284)
    expect(titles.size).toBe(ALL_PACK_CODES.length - held); expect(lines.size).toBe(ALL_PACK_CODES.length - held);
  });
});
describe('activity pictures (V6-R-07)', () => {
  it('each stands for one activity of its own subject', async () => {
    const drawn = PICTURES.filter(p => p.id.startsWith('activity/')).map(p => p.id).sort(), used: string[] = [];
    for (const code of ALL_PACK_CODES) for (const a of (await loadPack(code)).activities) if (a.tags?.pictureId) { expect(a.tags.pictureId).toBe(`activity/${code}`); used.push(a.tags.pictureId); }
    expect(used.sort()).toEqual(drawn);
    const beam = (await loadPack('gymnastics')).activities.find(a => a.tags?.pictureId)!; expect(beam.equipment).toContain('low beam'); // the picture shows a raised beam (QA-DEF-13355)
  });
});
