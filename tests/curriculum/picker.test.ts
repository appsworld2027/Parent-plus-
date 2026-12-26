// The picker: one pure rule over course content and facts, with the reason. Sport fails safe on age, equipment and supervision; every other missing fact widens the choice.
import { beforeAll, describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, loadPack, pickCoachLine, pickItem, pickLesson, safeCourse, type Activity, type AgeBand, type CoachFacts, type CoachTypeEntry, type ExpertisePack } from '../../src/curriculum';
import { drawing } from '../../src/curriculum/packs/drawing';
import { football } from '../../src/curriculum/packs/football';
import { gymnastics } from '../../src/curriculum/packs/gymnastics';
import { activity, tag } from '../../src/curriculum/packs/build';
import { fitsGate, pickTryThis } from '../../src/teaching';

const me: CoachFacts = { coachId: 'coach-1', date: '2026-12-23' };
const DAYS = Array.from({ length: 40 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10));
// Courses may name kit every class has; these rules are tested without it, and with it where that is the point.
const bare = (p: ExpertisePack): ExpertisePack => ({ ...p, basicKit: undefined });
/** The youngest band a course serves; some sports start at 6. */
const youngest = (p: ExpertisePack): AgeBand => (['3-5', '6-8', '9-12', '13+'] as const).find(b => [...p.sessionTemplates, ...p.activities].some(x => x.ageBands.includes(b)))!;
const a = (id: string, tags = {}, ages: AgeBand[] = ['3-5', '6-8', '9-12', '13+'], minutes = 10) => tag(activity(id, id, minutes, 'Practise.', ['Paper.'], ['Draw.'], 'Less.', 'More.', ages), tags);
const pack = (...activities: Activity[]): ExpertisePack => ({ ...drawing, activities });
const over = (p: ExpertisePack, f: Partial<CoachFacts>) => new Set(DAYS.map(date => pickItem(p, 'activities', { ...me, date, ...f }).item?.id));

describe('choosing', () => {
  it('gives the same answer for the same facts, changes by the day and says why', () => {
    const f = { ...me, ageBand: '6-8' as const }, r = pickItem(drawing, 'activities', f); expect(pickItem(drawing, 'activities', f)).toEqual(r);
    expect(r).toMatchObject({ matched: ['ageBand'], widened: [], missing: [] }); expect(r.reason).toBe('Fits the age group'); expect(over(drawing, {}).size).toBeGreaterThan(5);
  });
  it('never the same idea two days running while another fits as well, and all of them come in turn (QA-DEF-13615)', async () => {
    const twice: string[] = []; for (const code of ALL_PACK_CODES) { const p = await loadPack(code); for (const coachId of ['coach-1', 'coach-2', 'c3']) for (const ageBand of [undefined, '3-5', '6-8', '9-12', '13+'] as const) {
      const ids = DAYS.map(date => pickItem(p, 'activities', { coachId, date, ageBand }).item?.id), n = new Set(ids).size; if (n > 1) ids.forEach((id, i) => { if (i && id === ids[i - 1]) twice.push(`${code} ${coachId} ${ageBand} ${DAYS[i]}`); }); } }
    expect(twice).toEqual([]); const two = pack(a('x'), a('y')), days = DAYS.map(date => pickItem(two, 'activities', { ...me, date }).item!.id); expect(days.every((id, i) => !i || id !== days[i - 1])).toBe(true);
    const five = pack(...'abcde'.split('').map(id => a(id))); expect(new Set(DAYS.slice(0, 5).map(date => pickItem(five, 'activities', { ...me, date }).item!.id)).size).toBe(5);
  });
  it('a saved or useful idea comes more often, not every day, and never two days running (QA-DEF-14999)', async () => {
    for (const code of ['painting', 'football', 'chess'] as const) { const p = await loadPack(code), facts = { ...me, ageBand: '6-8' as const, equipment: undefined }, usual = DAYS.map(date => pickItem(p, 'activities', { ...facts, date }).item!.id), id = usual[0];
      for (const state of ['saved', 'useful']) { const now = DAYS.map(date => pickItem(p, 'activities', { ...facts, date, history: [{ id, state, date: '2026-01-01', ...(state === 'saved' ? { savedOn: '2026-01-01' } : {}) }] }).item!.id);
        expect(now.some((x, i) => i > 0 && x === now[i - 1]), code).toBe(false); expect(new Set(now).size, code).toBe(new Set(usual).size); expect(now.filter(x => x === id).length, code).toBeGreaterThan(usual.filter(x => x === id).length); } }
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
    const saved = DAYS.map(date => pickItem(p, 'activities', { ...me, date, history: [h('x', 'saved')] })), x = saved.filter(r => r.item!.id === 'x'); expect(x[0]).toMatchObject({ liked: true, reason: expect.stringContaining('the coach liked it before') });
    expect(new Set(saved.map(r => r.item!.id)).size, 'the others still come').toBe(3); expect(x.length / DAYS.length, 'and the saved one twice as often').toBeCloseTo(0.5, 1);
    expect(over(p, { history: [h('x', 'not_relevant')] }).has('x')).toBe(false); expect(over(p, { history: [h('x', 'not_relevant', '2026-01-01', { times: 2 })] }).has('x')).toBe(false);
    const once = [h('x', 'not_relevant', '2026-01-01', { times: 1 })]; expect(over(p, { history: once })).toEqual(new Set(['y', 'z'])); expect(pickItem(pack(a('x')), 'activities', { ...me, history: once }).item?.id).toBe('x');
    expect(pickItem(pack(a('x')), 'activities', { ...me, history: [h('x', 'not_relevant')] }).item).toBeNull();
    expect(pickItem(p, 'activities', { ...me, history: [h('x', 'shown', '2026-12-22'), h('y', 'shown', '2026-12-20'), h('z', 'shown', '2026-12-21')] }).item?.id).toBe('y'); // all recent: the one seen longest ago
    expect(pickItem(p, 'activities', me, { skip: ['x', 'y'] }).item?.id).toBe('z');
  });
  it('agrees with the daily idea the app shows today, so there is one rule and not two', async () => {
    for (const code of ALL_PACK_CODES) { const p = await loadPack(code); if (p.physical) continue;
      for (const date of DAYS.slice(0, 14)) for (const ageBand of ['3-5', '6-8', '9-12'] as const) if (p.activities.some(x => x.ageBands.includes(ageBand))) expect(pickItem(p, 'activities', { ...me, date, ageBand }).item?.id, `${code} ${date} ${ageBand}`).toBe(pickTryThis({ pack: p, coachId: me.coachId, date, history: [], ageBand })?.id); }
  });
  it('says plainly when a course has none', () => { expect(pickItem({ ...drawing, tips: undefined }, 'tips', me)).toMatchObject({ item: null }); });
});

describe('sport fails safe', () => {
  let sport: ExpertisePack[]; beforeAll(async () => { sport = (await Promise.all(ALL_PACK_CODES.map(c => loadPack(c)))).filter(p => p.physical).map(bare); });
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
      const item = pickItem(p, list, { ...me, date, ageBand, equipment }).item; if (item) expect(fitsGate(p, { ageBand: ageBand ?? youngest(p), equipment: ageBand && equipment ? [...equipment, 'open floor space'] : ageBand ? equipment : ['open floor space', 'mats', 'soft ball', 'cones'].filter(e => !equipment || e === 'open floor space' || equipment.includes(e)) }, { ...item, equipment: item.equipment.map(e => (/^(yoga )?mats?$/.test(e) ? 'mats' : e)) }), // the planner knows one word for a mat
        `${p.code} ${item.id} ${ageBand} ${equipment}`).toBe(true);
    }
  });
  it('never relaxes age, equipment or place, and never shows what nobody watches', () => {
    const only = (x: Partial<Activity>): ExpertisePack => ({ ...bare(gymnastics), activities: [{ ...gymnastics.activities[0], title: 'Shapes', objective: 'Hold still.', preparation: ['Coach watches.'], steps: ['Stand tall.'], easier: 'Less.', harder: 'More.', ageBands: ['6-8'], equipment: ['mats'], ...x }] });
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

describe('one gate for lesson, idea and month plan (QA Q280C-SAF-14, 16)', () => {
  const sport = async () => (await Promise.all(ALL_PACK_CODES.map(c => loadPack(c)))).filter(p => p.physical);
  it('a class of unknown age or kit never gets a month with a held-back lesson, and every month still has four weeks', async () => {
    for (const p of await sport()) for (const facts of [{}, { ageBand: '3-5' as const }, { ageBand: '6-8' as const }, { equipment: ['mats'] }, { ageBand: '9-12' as const, equipment: ['open floor space'] }]) {
      const c = safeCourse(p, facts), ids = new Set(c.sessionTemplates.map(t => t.id)); if (!ids.size) { expect(c.roadmaps).toEqual([]); continue; }
      expect(c.roadmaps.length, p.code).toBeGreaterThan(0);
      for (const r of c.roadmaps) { expect(r.weeks).toHaveLength(4); for (const w of r.weeks) { expect(w.templateIds.length).toBeGreaterThan(0); for (const id of w.templateIds) expect(ids.has(id), `${p.code} ${id}`).toBe(true); } }
      if (!facts.ageBand) for (const t of c.sessionTemplates) expect(t.ageBands, `${t.id}: made for the youngest`).toContain(youngest(p));
    }
  });
  it('toddlers in gymnastics get no "Safe rolls": the month made for 3 to 5, or the lessons that are left under their own names', () => {
    for (const facts of [{}, { ageBand: '3-5' as const }]) for (const r of safeCourse(gymnastics, facts).roadmaps) expect(r.weeks.map(w => w.theme).join()).not.toMatch(/roll/i);
  });
  it('other subjects keep their month exactly', async () => { for (const c of ALL_PACK_CODES) { const p = await loadPack(c); if (!p.physical) expect(safeCourse(p, {})).toEqual(p); } });
  it('a yoga mat is a mat, so yoga has an idea for every class', async () => {
    const yoga = await loadPack('yoga'); expect(safeCourse(yoga, {}).activities.length).toBeGreaterThan(3); expect(pickItem(yoga, 'activities', me).item).not.toBeNull(); expect(safeCourse(yoga, { ageBand: '6-8', equipment: ['mats', 'open floor space'] }).activities.length).toBeGreaterThan(3);
    // Its lessons ask for a bell or a soft toy: they show as soon as the course calls those basic.
    expect(safeCourse({ ...yoga, basicKit: ['a small bell'] }, {}).sessionTemplates.map(t => t.id)).toContain('yo-calm-focus');
  });
  it('kit every class of a subject has does not hide its first lessons, and still opens no skill before the age is known', () => {
    const p: ExpertisePack = { ...football, basicKit: ['soft ball', 'cones'] }, ids = (f = {}) => safeCourse(p, f).sessionTemplates.map(t => t.id);
    expect(safeCourse(bare(football), {}).sessionTemplates.map(t => t.id)).not.toContain('fb-ball-control'); expect(ids()).toContain('fb-ball-control'); expect(ids()).not.toContain('fb-small-games');
    expect(ids({ equipment: ['open floor space'] })).toContain('fb-ball-control'); expect(safeCourse(bare(football), { ageBand: '6-8', equipment: ['mats'] }).sessionTemplates.map(t => t.id)).toContain('fb-ready-moves'); // naming one thing takes away neither the floor nor the basic kit, and adds nothing
    const risky: ExpertisePack = { ...p, activities: [{ ...p.activities[0], title: 'Diving save', preparation: ['Coach watches.'], equipment: ['soft ball'], ageBands: ['3-5', '6-8', '9-12'] }] }; expect(safeCourse(risky, {}).activities).toEqual([]);
  });
});

describe('an age that is not known (QA Q280D)', () => {
  it('starts with the youngest in every subject and says that the age is missing', async () => {
    for (const code of ALL_PACK_CODES) { const p = await loadPack(code), r = pickLesson(p, me); if (!r.item) continue; const order = ['3-5', '6-8', '9-12', '13+'], bands = [...new Set([...p.sessionTemplates, ...p.activities].flatMap(x => x.ageBands))].sort((a, b) => order.indexOf(a) - order.indexOf(b)); expect(r.missing, code).toContain('ageBand'); expect(r.item.ageBands, code).toContain(bands[0]); }
  });
  it('a lesson for teenagers does not take the lessons for everyone else away', async () => {
    const p = await loadPack('dance'), wider: ExpertisePack = { ...p, sessionTemplates: [...p.sessionTemplates, { ...p.sessionTemplates[0], id: 'da-teens', ageBands: ['13+'] }] }; expect(safeCourse(wider, {}).sessionTemplates.length).toBeGreaterThan(0); expect(safeCourse(wider, {}).sessionTemplates.map(t => t.id)).not.toContain('da-teens');
  });
  it('a week that lost the lesson it is named after takes the name of the one that is left', () => {
    const [young, old] = [drawing.sessionTemplates[0], { ...drawing.sessionTemplates[1], ageBands: ['9-12'] as AgeBand[] }], p: ExpertisePack = { ...drawing, sessionTemplates: [young, old], roadmaps: [{ ...drawing.roadmaps[0], weeks: drawing.roadmaps[0].weeks.map(() => ({ theme: 'Big work', templateIds: [old.id, young.id] })) }] };
    expect(safeCourse(p, { ageBand: '3-5' }).roadmaps[0].weeks[0]).toEqual({ theme: young.title, templateIds: [young.id] }); expect(safeCourse(p, { ageBand: '9-12' }).roadmaps[0].weeks[0].theme).toBe('Big work');
  });
});

describe('the next lesson (P125: never the same first lesson for ever)', () => {
  it('gives a class every lesson that fits before one comes back, and then the one it had longest ago', async () => {
    for (const code of ALL_PACK_CODES) { const p = await loadPack(code), f = { ...me, ageBand: '6-8' as const, equipment: ['open floor space', 'mats', 'soft ball', 'cones'] }, all = safeCourse(p, f).sessionTemplates.length; if (!all) continue;
      const taught: string[] = []; for (let i = 0; i < all * 2; i++) taught.push(pickLesson(p, { ...f, taught }).item!.id);
      expect(new Set(taught.slice(0, all)).size, code).toBe(all); if (all > 1) for (let i = 1; i < taught.length; i++) expect(taught[i], code).not.toBe(taught[i - 1]); expect(taught.slice(all)).toEqual(taught.slice(0, all)); }
  });
  it('counts the basic kit and the floor also when the coach named other kit (found by P289)', () => {
    const p: ExpertisePack = { ...football, basicKit: ['soft ball', 'cones'] }, f = { ...me, ageBand: '6-8' as const, equipment: ['mats'] }, all = safeCourse(p, f).sessionTemplates.length, taught: string[] = [];
    for (let i = 0; i < all; i++) taught.push(pickLesson(p, { ...f, taught }).item!.id); expect(all).toBeGreaterThan(3); expect(new Set(taught).size).toBe(all);
  });
  it('starts at the week of the month plan, and a level is kept before something new', () => {
    const week3 = safeCourse(drawing, me).roadmaps.flatMap(r => r.weeks[2].templateIds); /* any month: with no age the youngest one's */ expect(week3).toContain(pickLesson(drawing, { ...me, week: 3 }).item!.id);
    const p: ExpertisePack = { ...drawing, sessionTemplates: drawing.sessionTemplates.map((t, i) => ({ ...t, levels: i < 2 ? ['beginner'] : ['advanced'] })) }, taught: string[] = []; for (let i = 0; i < 4; i++) taught.push(pickLesson(p, { ...me, level: 'beginner', taught }).item!.id);
    expect(new Set(taught)).toEqual(new Set(p.sessionTemplates.slice(0, 2).map(t => t.id)));
  });
  it('outside sport a class older than the course goes on with its oldest work; a younger one never gets older work', () => {
    const p: ExpertisePack = { ...drawing, sessionTemplates: drawing.sessionTemplates.map(t => ({ ...t, ageBands: ['6-8', '9-12'] })), activities: drawing.activities.map(x => ({ ...x, ageBands: ['6-8', '9-12'] })) };
    expect(pickLesson(p, { ...me, ageBand: '13+' }).item).not.toBeNull(); expect(pickLesson(p, { ...me, ageBand: '3-5' }).item).toBeNull();
  });
});
