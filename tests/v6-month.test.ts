// The four weeks of a course are chosen by the class's ages and speak in the course's own words (P280 content check, P288).
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, loadPack } from '../src/curriculum';
import { bandOfBatch, fourWeeks } from '../src/v6/classes/month';

describe('which month', () => {
  it('gymnastics: small children, and a class whose ages are not known, get the pre-school month, never rolls', async () => {
    const pack = await loadPack('gymnastics');
    expect(fourWeeks(pack, '3-5')?.id).toBe('gy-month-preschool'); expect(fourWeeks(pack)?.id).toBe('gy-month-preschool'); expect(fourWeeks(pack, '9-12')?.id).toBe('gy-month-1');
    expect(fourWeeks(pack)!.weeks.flatMap(w => w.templateIds)).not.toContain('gy-rolls');
  });
  it('none is offered when none fits', async () => {
    const pack = await loadPack('gymnastics'); expect(fourWeeks({ ...pack, roadmaps: pack.roadmaps.slice(0, 1) }, '3-5')).toBeNull(); expect(fourWeeks({ ...pack, roadmaps: [] })).toBeNull();
    for (const code of ALL_PACK_CODES) { const p = await loadPack(code), served = new Set(p.roadmaps.flatMap(r => r.ageBands)); if (!served.has('13+')) expect(fourWeeks(p, '13+'), code).toBeNull(); }
  });
  it('every week holds a lesson for that age, and its words are the course’s', async () => {
    for (const code of ALL_PACK_CODES) { const p = await loadPack(code), byId = new Map(p.sessionTemplates.map(t => [t.id, t]));
      for (const band of [undefined, '3-5', '6-8', '9-12', '13+'] as const) { const m = fourWeeks(p, band); if (!m) continue; const road = p.roadmaps.find(r => r.id === m.id)!;
        expect(m.weeks.map(w => w.theme)).toEqual(road.weeks.slice(0, 4).map(w => w.theme));
        for (const w of m.weeks) { expect(w.templateIds.length, `${code} ${band}`).toBeGreaterThan(0); if (band) for (const id of w.templateIds) expect(byId.get(id)!.ageBands, `${code} ${id}`).toContain(band); } } }
  });
  it('a month for later learners is not the first one offered', async () => {
    const p = await loadPack('phonetics'), later = { ...p.roadmaps[0], id: 'later', levels: ['intermediate' as const] }; expect(fourWeeks({ ...p, roadmaps: [later, ...p.roadmaps] }, '6-8')?.id).toBe('ph-month-1');
  });
});
describe('how old a class is', () => {
  const rows = (ages: (number | null)[], name = 'Beginners') => ({ batches: [{ id: 'b1', name }], students: ages.map((age_years, i) => ({ id: `k${i}`, age_years, archived_at: null })), enrolments: ages.map((_, i) => ({ student_id: `k${i}`, batch_id: 'b1', starts_on: '2026-01-01', ends_on: null as string | null })) });
  it('the youngest child decides; one unknown age means unknown; the name counts', () => {
    expect(bandOfBatch(rows([7, 11]), 'b1', '2026-12-23')).toBe('6-8'); expect(bandOfBatch(rows([7, null]), 'b1', '2026-12-23')).toBeUndefined(); expect(bandOfBatch(rows([]), 'b1', '2026-12-23')).toBeUndefined(); expect(bandOfBatch(rows([], 'Toddlers'), 'b1', '2026-12-23')).toBe('3-5');
    const left = rows([4, 10]); left.enrolments[0].ends_on = '2026-12-01'; expect(bandOfBatch(left, 'b1', '2026-12-23')).toBe('9-12');
  });
});
