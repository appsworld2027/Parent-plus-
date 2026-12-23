// The picker: one pure rule over course content and facts, with the reason. Sport fails safe on age, equipment and supervision; every other missing fact widens the choice.
import { beforeAll, describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, loadPack, pickCoachLine, pickItem, type Activity, type AgeBand, type CoachFacts, type CoachTypeEntry, type ExpertisePack } from '../../src/curriculum';
import { drawing } from '../../src/curriculum/packs/drawing';
import { football } from '../../src/curriculum/packs/football';
import { gymnastics } from '../../src/curriculum/packs/gymnastics';
import { activity, tag } from '../../src/curriculum/packs/build';
import { fitsGate, pickTryThis } from '../../src/teaching';

const me: CoachFacts = { coachId: 'coach-1', date: '2026-12-23' };
const DAYS = Array.from({ length: 40 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10));
const a = (id: string, tags = {}, ages: AgeBand[] = ['3-5', '6-8', '9-12', '13+'], minutes = 10) => tag(activity(id, id, minutes, 'Practise.', ['Paper.'], ['Draw.'], 'Less.', 'More.', ages), tags);
const pack = (...activities: Activity[]): ExpertisePack => ({ ...drawing, activities });
const over = (p: ExpertisePack, f: Partial<CoachFacts>) => new Set(DAYS.map(date => pickItem(p, 'activities', { ...me, date, ...f }).item?.id));

describe('choosing', () => {
  it('gives the same answer for the same facts, changes by the day and says why', () => {
    const f = { ...me, ageBand: '6-8' as const }, r = pickItem(drawing, 'activities', f); expect(pickItem(drawing, 'activities', f)).toEqual(r);
    expect(r).toMatchObject({ matched: ['ageBand'], widened: [], missing: [] }); expect(r.reason).toBe('Fits the age group'); expect(over(drawing, {}).size).toBeGreaterThan(5);
  });
  it('prefers what was made for this coach, and never offers what was made for another', () => {
    const p = pack(a('any'), a('watercolour', { specialisations: ['watercolour'] }), a('clay', { specialisations: ['clay modelling'] }));
    expect(over(p, { specialisation: 'Watercolour' })).toEqual(new Set(['watercolour'])); expect(over(p, { specialisation: 'sketching' })).toEqual(new Set(['any'])); expect(over(p, {})).toEqual(new Set(['any', 'watercolour', 'clay']));
  });
  it.each([['coachType', 'coachTypes', 'home_tutor', 'full_time'], ['stage', 'stages', 7, 3], ['placeType', 'placeTypes', 'at_home', 'studio']] as const)('%s counts the same way', (fact, tagName, mine, other) => {
    const p = pack(a('any'), a('mine', { [tagName]: [mine] }), a('other', { [tagName]: [other] })); expect(over(p, { [fact]: mine })).toEqual(new Set(['mine'])); expect(over(p, {}).size).toBe(3);
  });
  it('leaves aside only the fact nothing fits, and says so', () => {
    const p = pack(a('long', { specialisations: ['watercolour'] }, ['6-8'], 25)); const r = pickItem(p, 'activities', { ...me, specialisation: 'watercolour', ageBand: '6-8', minutes: 10, stage: 7 });
    expect(r).toMatchObject({ item: { id: 'long' }, matched: ['specialisation', 'ageBand'], widened: ['minutes'] }); expect(r.reason).toContain('nothing fits the class length');
  });
  it('never gives an idea for older children to younger ones, in any subject', () => { expect(pickItem(pack(a('old', {}, ['13+'])), 'activities', { ...me, ageBand: '3-5' })).toMatchObject({ item: null, reason: 'Nothing fits this age group' }); });
  it('learns only from what the coach saved or put aside', () => {
    const p = pack(a('x'), a('y'), a('z')); const h = (id: string, state: string, date = '2026-01-01', more = {}) => ({ id, state, date, ...more });
    expect(over(p, { history: [h('x', 'saved')] })).toEqual(new Set(['x'])); expect(pickItem(p, 'activities', { ...me, history: [h('x', 'saved')] })).toMatchObject({ liked: true, reason: 'Fits everyone; the coach liked it before' });
    expect(over(p, { history: [h('x', 'not_relevant')] }).has('x')).toBe(false); expect(over(p, { history: [h('x', 'not_relevant', '2026-01-01', { times: 2 })] }).has('x')).toBe(false);
    const once = [h('x', 'not_relevant', '2026-01-01', { times: 1 })]; expect(over(p, { history: once })).toEqual(new Set(['y', 'z'])); expect(pickItem(pack(a('x')), 'activities', { ...me, history: once }).item?.id).toBe('x');
    expect(pickItem(pack(a('x')), 'activities', { ...me, history: [h('x', 'not_relevant')] }).item).toBeNull();
    expect(pickItem(p, 'activities', { ...me, history: [h('x', 'shown', '2026-12-22'), h('y', 'shown', '2026-12-20'), h('z', 'shown', '2026-12-21')] }).item?.id).toBe('y'); // all recent: the one seen longest ago
    expect(pickItem(p, 'activities', me, { skip: ['x', 'y'] }).item?.id).toBe('z');
  });
  it('agrees with the daily idea the app shows today, so there is one rule and not two', async () => {
    for (const code of ALL_PACK_CODES) { const p = await loadPack(code); if (p.physical) continue;
      for (const date of DAYS.slice(0, 14)) for (const ageBand of ['3-5', '6-8', '9-12'] as const) expect(pickItem(p, 'activities', { ...me, date, ageBand }).item?.id, `${code} ${date} ${ageBand}`).toBe(pickTryThis({ pack: p, coachId: me.coachId, date, history: [], ageBand })?.id); }
  });
  it('says plainly when a course has none', () => { expect(pickItem({ ...drawing, tips: undefined }, 'tips', me)).toMatchObject({ item: null }); });
});

describe('sport fails safe', () => {
  let sport: ExpertisePack[]; beforeAll(async () => { sport = (await Promise.all(ALL_PACK_CODES.map(c => loadPack(c)))).filter(p => p.physical); });
  const lists = ['activities', 'sessionTemplates'] as const;
  it('without age or equipment only safe content is considered, and the missing facts are named', () => {
    for (const p of sport) for (const list of lists) for (const date of DAYS) {
      const r = pickItem(p, list, { ...me, date }); expect(r.missing).toEqual(['ageBand', 'equipment']);
      if (r.item) for (const e of r.item.equipment) expect(['open floor space', 'mats', 'mat', 'yoga mat', 'yoga mats'], `${p.code} ${r.item.id}`).toContain(e);
    }
  });
  it('is never looser than the gate the planner uses', () => {
    const kits = [undefined, ['open floor space'], ['open floor space', 'mats'], ['open floor space', 'soft ball', 'cones']];
    for (const p of sport) for (const list of lists) for (const ageBand of [undefined, '3-5', '6-8', '9-12', '13+'] as const) for (const equipment of kits) for (const date of DAYS.slice(0, 7)) {
      const item = pickItem(p, list, { ...me, date, ageBand, equipment }).item; if (item) expect(fitsGate(p, { ageBand, equipment }, { ...item, equipment: item.equipment.map(e => (/^(yoga )?mats?$/.test(e) ? 'mats' : e)) }), // the planner knows one word for a mat
        `${p.code} ${item.id} ${ageBand} ${equipment}`).toBe(true);
    }
  });
  it('never relaxes age, equipment or place, and never shows what nobody watches', () => {
    const only = (x: Partial<Activity>): ExpertisePack => ({ ...gymnastics, activities: [{ ...gymnastics.activities[0], title: 'Shapes', objective: 'Hold still.', preparation: ['Coach watches.'], steps: ['Stand tall.'], easier: 'Less.', harder: 'More.', ageBands: ['6-8'], equipment: ['mats'], ...x }] });
    const f: CoachFacts = { ...me, ageBand: '6-8', equipment: ['mats'] }, id = (x: Partial<Activity>, g: Partial<CoachFacts> = {}) => pickItem(only(x), 'activities', { ...f, ...g }).item?.id ?? null;
    expect(id({})).not.toBeNull(); expect(id({}, { ageBand: '3-5' })).toBeNull(); expect(id({}, { equipment: ['cones'] })).toBeNull(); expect(id({ supervised: false })).toBeNull();
    expect(id({ tags: { placeTypes: ['pool'] } }, { placeType: 'at_home' })).toBeNull(); expect(id({ steps: ['Try a handstand.'] })).toBeNull(); expect(id({ steps: ['Try a handstand.'] }, { ageBand: undefined })).toBeNull();
  });
  it('the rules of the coach’s own specialisation apply', () => {
    const p: ExpertisePack = { ...gymnastics, activities: [{ ...gymnastics.activities[0], title: 'Small bounces', preparation: ['Coach watches.'], steps: ['Ten bounces.'], ageBands: ['6-8'], equipment: ['mats'] }] };
    expect(pickItem(p, 'activities', { ...me, ageBand: '6-8', equipment: ['mats'], specialisation: 'trampoline' }).item).toBeNull();
  });
  it('a month plan follows the age', () => { expect(pickItem(football, 'roadmaps', { ...me, ageBand: '6-8' }).item).not.toBeNull(); });
});

describe('coach types', () => {
  const line = (id: string, tags?: object) => ({ id, title: id, text: 'Words.', ...(tags ? { tags } : {}) });
  const entry: CoachTypeEntry = { coachType: 'home_tutor', version: 1, label: 'Home tutor', nextActions: [line('any'), line('stage-7', { stages: [7] }), line('chess', { courses: ['chess'], stages: [7] })], tips: [line('t1'), line('t2'), line('t3')], growthIdeas: [],
    emptyStates: [{ ...line('e1'), place: 'students' }, { ...line('e2'), place: 'classes' }] };
  it('the next action is the one made for this stage, never one about another subject', () => {
    expect(pickCoachLine(entry, 'nextActions', { ...me, stage: 7, subject: 'drawing' }).item?.id).toBe('stage-7'); expect(pickCoachLine(entry, 'nextActions', { ...me, stage: 7, subject: 'chess' }).item?.id).toBe('chess'); expect(pickCoachLine(entry, 'nextActions', { ...me, stage: 3, subject: 'drawing' }).item?.id).toBe('any');
  });
  it('tips change by the day; an empty place gets its own words', () => {
    expect(new Set(DAYS.map(date => pickCoachLine(entry, 'tips', { ...me, date }).item?.id)).size).toBe(3); expect(pickCoachLine(entry, 'emptyStates', me, { place: 'classes' }).item?.id).toBe('e2'); expect(pickCoachLine(entry, 'growthIdeas', me).item).toBeNull();
  });
});
