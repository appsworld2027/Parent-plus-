// The four weeks of a course are chosen by the class's ages and speak in the course's own words (P280 content check, P288).
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, loadPack } from '../src/curriculum';
import { bandOfBatch, fourWeeks } from '../src/v6/classes/month';
import { monthOffered } from '../src/v6/classes/picked';

describe('which month', () => {
  it('gymnastics: small children get the pre-school month, never rolls, and nor does a class whose ages are not known', async () => {
    const pack = await loadPack('gymnastics');
    const mats = { equipment: ['mats'] }; expect(fourWeeks(pack, { ageBand: '3-5', ...mats })?.id).toBe('gy-month-preschool');
    expect(fourWeeks(pack, { ageBand: '9-12' })?.id).toBe('gy-month-floor'); expect(fourWeeks(pack, { ageBand: '9-12', ...mats })?.id).toBe('gy-month-9-12'); for (const f of [{}, mats]) expect(fourWeeks(pack, f)?.weeks.flatMap(w => w.templateIds) ?? []).not.toContain('gy-rolls');
    expect(fourWeeks({ ...pack, basicKit: undefined }, { ageBand: '9-12' }), 'a course that takes no kit for granted waits for the coach').toBeNull();
  });
  it('QA-DEF-13499: a class whose ages nobody said never gets a month made for older children, in any sport, whatever its kit', async () => {
    for (const code of ALL_PACK_CODES) { const p = await loadPack(code); if (!p.physical) continue; const young = ['3-5', '6-8', '9-12', '13+'].find(b => [...p.sessionTemplates, ...p.activities].some(x => x.ageBands.includes(b as never)))!;
      for (const equipment of [undefined, [...new Set(p.sessionTemplates.flatMap(t => t.equipment))]]) for (const id of fourWeeks(p, { equipment })?.weeks.flatMap(w => w.templateIds) ?? []) expect(p.sessionTemplates.find(t => t.id === id)!.ageBands, `${code} ${id}`).toContain(young); }
    for (const code of ['martial_arts', 'skating'] as const) expect(JSON.stringify(fourWeeks(await loadPack(code)) ?? ''), code).not.toMatch(/kick|breakfall|glid/i);
  });
  it('QA-DEF-13537: before the coach names the mats no month speaks of rolls, landings, kicks or breakfalls, at any age', async () => {
    for (const code of ['gymnastics', 'martial_arts', 'skating', 'yoga'] as const) for (const ageBand of [undefined, '3-5', '6-8', '9-12', '13+'] as const) expect(JSON.stringify(fourWeeks(await loadPack(code), { ageBand })?.weeks.map(w => w.theme) ?? ''), `${code} ${ageBand}`).not.toMatch(/roll|landing|kick|breakfall|glide|sun/i);
  });
  it('QA-DEF-14010: no month ends with the lesson it began with, in any course, at any age, with mats, without, or not asked', async () => {
    for (const code of ALL_PACK_CODES) { const p = await loadPack(code); for (const ageBand of [undefined, '3-5', '6-8', '9-12', '13+'] as const) for (const kit of [{}, { equipment: ['mats'] }, { lacks: ['mats'] }]) { const m = fourWeeks(p, { ageBand, ...kit }); if (m) expect(m.weeks[3].theme, `${code} ${ageBand} ${JSON.stringify(kit)}`).not.toBe(m.weeks[0].theme); } }
  });
  it('QA-DEF-14010: a new gymnastics class of unknown ages: every lesson that is safe for it once, then one of the middle again, never the first', async () => {
    const pack = await loadPack('gymnastics'); expect(fourWeeks(pack)!.weeks.map(w => w.templateIds)).toEqual([['gy-body-awareness'], ['gy-animal-play'], ['gy-tiptoe-paths'], ['gy-animal-play']]);
    for (const perWeek of [1, 2, 3]) { const { weeks } = monthOffered(pack, { course: 'gymnastics', perWeek } as never)!; expect(weeks[3].theme, `${perWeek} a week`).not.toBe(weeks[0].theme); weeks.slice(1).forEach((w, i) => expect(w.theme).not.toBe(weeks[i].theme)); }
  });
  it('none is offered when none fits', async () => {
    const pack = await loadPack('gymnastics'); expect(fourWeeks({ ...pack, sessionTemplates: [] }, { ageBand: '3-5' })).toBeNull();
    for (const code of ALL_PACK_CODES) { const p = await loadPack(code), served = new Set(p.sessionTemplates.flatMap(r => r.ageBands)); if (p.physical && !served.has('13+')) expect(fourWeeks(p, { ageBand: '13+' }), code).toBeNull(); }
  });
  it('one lesson four times over is no month', async () => {
    const whole = await loadPack('football'), pack = { ...whole, sessionTemplates: whole.sessionTemplates.slice(0, 1) }; expect(whole.basicKit).toContain('soft ball'); expect(fourWeeks(whole, { ageBand: '6-8' })).not.toBeNull(); expect(fourWeeks(pack, { ageBand: '6-8' })).toBeNull();
    expect(fourWeeks(await loadPack('calligraphy'), { ageBand: '3-5' })).toBeNull();
  });
  it('every week holds a lesson for that age, and its words are the course’s', async () => {
    for (const code of ALL_PACK_CODES) { const p = await loadPack(code), byId = new Map(p.sessionTemplates.map(t => [t.id, t]));
      for (const band of [undefined, '3-5', '6-8', '9-12', '13+'] as const) { const m = fourWeeks(p, { ageBand: band }); if (!m) continue; const words = new Set([...p.roadmaps.flatMap(r => r.weeks.map(w => w.theme)), ...p.sessionTemplates.map(x => x.title)]);
        for (const w of m.weeks) expect(words, code).toContain(w.theme);
        for (const w of m.weeks) { expect(w.templateIds.length, `${code} ${band}`).toBeGreaterThan(0); if (band && byId.get(w.templateIds[0])!.ageBands.includes(band)) for (const id of w.templateIds) expect(byId.get(id)!.ageBands, `${code} ${id}`).toContain(band); } } }
  });
  it('a month for later learners is not the first one offered', async () => {
    const p = await loadPack('phonetics'), later = { ...p.roadmaps[0], id: 'later', levels: ['intermediate' as const] }; expect(fourWeeks({ ...p, roadmaps: [later, ...p.roadmaps] }, { ageBand: '6-8' })?.id).toBe('ph-month-1');
  });
});
describe('how old a class is', () => {
  const rows = (ages: (number | null)[], name = 'Beginners') => ({ batches: [{ id: 'b1', name }], students: ages.map((age_years, i) => ({ id: `k${i}`, age_years, archived_at: null })), enrolments: ages.map((_, i) => ({ student_id: `k${i}`, batch_id: 'b1', starts_on: '2026-01-01', ends_on: null as string | null })) });
  it('the youngest child decides; one unknown age means unknown; the name counts', () => {
    expect(bandOfBatch(rows([7, 11]), 'b1', '2026-12-23')).toBe('6-8'); expect(bandOfBatch(rows([7, null]), 'b1', '2026-12-23')).toBeUndefined(); expect(bandOfBatch(rows([]), 'b1', '2026-12-23')).toBeUndefined(); expect(bandOfBatch(rows([], 'Toddlers'), 'b1', '2026-12-23')).toBe('3-5');
    const left = rows([4, 10]); left.enrolments[0].ends_on = '2026-12-01'; expect(bandOfBatch(left, 'b1', '2026-12-23')).toBe('9-12');
  });
  it('what the coach said about the class counts only where nothing else says it, and never against a younger child', () => {
    const said = (r: ReturnType<typeof rows>) => bandOfBatch({ ...r, ages: { b1: '9-12' } }, 'b1', '2026-12-23');
    expect(said(rows([]))).toBe('9-12'); expect(said(rows([null, null]))).toBe('9-12'); expect(said(rows([7, null]))).toBe('6-8'); expect(said(rows([15, null]))).toBe('9-12'); expect(said(rows([4, 5]))).toBe('3-5'); expect(said(rows([], 'Teens'))).toBe('13+');
  });
});
