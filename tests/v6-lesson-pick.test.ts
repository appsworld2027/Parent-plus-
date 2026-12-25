// Which lesson, idea and month one class gets (06-CONTENT-LIBRARY section 9): its own subject, its ages, its kit, and what it already had. The same answer on every screen.
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, gateActivity, loadPack, needsOf, planFits, safeCourse, type ExpertisePack } from '../src/curriculum';
import { about, classFacts, ideaOf, kitToAsk, noneForAges, offeredTo, planOf, weeksFit, what, type ClassFacts } from '../src/v6/classes/picked';
import { addActivityToPlan, type SessionPlan } from '../src/teaching';
import { fourWeeks } from '../src/v6/classes/month';

const TZ = 'Asia/Kolkata', at = (date: string, time = '16:00') => new Date(`${date}T${time}:00+05:30`).toISOString();
const ses = (id: string, batch_id: string, date: string) => ({ id, batch_id, starts_at: at(date), ends_at: at(date, '17:00') });
const base = { timezone: TZ, batches: [{ id: 'b1', name: 'Beginners' }], students: [] as { id: string; age_years: number | null; archived_at: null }[], enrolments: [] as { student_id: string; batch_id: string; starts_on: string; ends_on: null }[], sessions: [ses('s1', 'b1', '2026-12-21')], kit: [] as { batch_id: string; item: string; have: boolean }[], started: { b1: at('2026-12-20', '09:00') } as Record<string, string> };
const aged = (ages: (number | null)[], batch = 'b1') => ({ students: ages.map((age_years, i) => ({ id: `k${i}`, age_years, archived_at: null })), enrolments: ages.map((_, i) => ({ student_id: `k${i}`, batch_id: batch, starts_on: '2026-01-01', ends_on: null })) });
const facts = (rows: object, id = 's1', subjects = ['drawing']) => { const r = { ...base, ...rows }; return classFacts(r, subjects, r.sessions.find(s => s.id === id)!); };

describe('the subject of a class', () => {
  it('the class’s name decides, then the coach’s first subject', () => {
    const rows = { batches: [{ id: 'b1', name: 'Chess' }, { id: 'b2', name: 'Beginners' }], sessions: [ses('s1', 'b1', '2026-12-21'), ses('s2', 'b2', '2026-12-21')] };
    expect(facts(rows, 's1', ['drawing', 'chess']).course).toBe('chess'); expect(facts(rows, 's2', ['drawing', 'chess']).course).toBe('drawing');
  });
  it('a chess class of a drawing coach gets a chess lesson', async () => {
    const f = facts({ batches: [{ id: 'b1', name: 'Chess' }] }, 's1', ['drawing', 'chess']), pack = await loadPack(f.course); expect(planOf(pack, f, base.sessions[0])!.pack).toBe('chess');
  });
});
describe('the lesson', () => {
  const many = (dates: string[]) => dates.map((d, i) => ses(`s${i + 1}`, 'b1', d));
  it('is the one of the week parents are shown, for every course and every age; a week that only repeats brings something new instead', async () => {
    for (const code of ALL_PACK_CODES) { const pack = await loadPack(code);
      for (const ageBand of [undefined, '3-5', '6-8', '9-12', '13+'] as const) { const f = { course: code, ageBand, week: 0, slot: 0 }, month = fourWeeks(pack, f), had: string[] = []; if (!month) continue;
        month.weeks.forEach((w, week) => { const id = planOf(pack, { ...f, week }, base.sessions[0])!.templateId; if (w.templateIds.some(x => !had.includes(x)) && w.templateIds.every(x => !needsOf(pack, x, []).length)) /* asked without its dates, a class counts as having had nothing (QA-DEF-14018) */ expect(w.templateIds, `${code} ${ageBand} week ${week + 1}`).toContain(id); had.push(id); }); } }
  });
  it('changes from class to class through the month, and is the same whenever it is asked', async () => {
    const pack = await loadPack('drawing'), sessions = many(['2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11']), ids = sessions.map(s => planOf(pack, facts({ sessions }, s.id), s)!.templateId);
    expect(new Set(ids).size).toBe(4); expect(fourWeeks(pack)!.weeks[0].templateIds).toContain(ids[0]); expect(sessions.map(s => planOf(pack, facts({ sessions }, s.id), s)!.templateId)).toEqual(ids);
  });
  it('two classes in one week have two lessons; a cancelled one keeps its turn, so nothing else moves', async () => {
    const pack = await loadPack('drawing'), sessions = many(['2026-12-21', '2026-12-23']), [a, b] = sessions.map(s => planOf(pack, facts({ sessions }, s.id), s)!.templateId); expect(a).not.toBe(b);
    const off = sessions.map((s, i) => ({ ...s, status: i ? 'scheduled' : 'cancelled' })); expect(planOf(pack, facts({ sessions: off }, 's2'), off[1])!.templateId).toBe(b);
  });
  it('fits the ages: a small class and a teen class do not get the same words', async () => {
    const pack = await loadPack('gymnastics'), kit = [{ batch_id: 'b1', item: 'mats', have: true }], small = facts({ ...aged([4, 5]), kit }), big = facts({ ...aged([10, 11]), kit }), a = planOf(pack, small, base.sessions[0])!, b = planOf(pack, big, base.sessions[0])!, bands = (id: string) => pack.sessionTemplates.find(t => t.id === id)!.ageBands;
    expect(bands(a.templateId)).toContain('3-5'); expect(bands(b.templateId)).toContain('9-12');
  });
  it('kit the coach has named opens its lessons; not named, or named as missing, it stays the careful choice', async () => {
    const pack = await loadPack('skating'), need = [...pack.sessionTemplates.find(t => t.id === 'sk-glide')!.equipment, 'thick mats'], started = { b1: at('2026-12-20') }, sessions = many(['2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25']);
    const all = (have: boolean | null, kit = need) => sessions.map(s => planOf(pack, facts({ ...aged([10]), sessions, started, kit: have === null ? [] : kit.map(item => ({ batch_id: 'b1', item, have })) }, s.id), s)?.templateId);
    expect(all(true)).toContain('sk-glide'); expect(all(null)).not.toContain('sk-glide'); expect(all(false)).not.toContain('sk-glide');
    // Without mats nobody can learn to fall, so nothing on wheels follows (P266 on #823, 24 Dec 2026).
    expect(all(true, need.filter(k => k !== 'thick mats')).map(id => pack.sessionTemplates.find(t => t.id === id)!.equipment).flat()).not.toContain('skates');
  });
  it('nothing that may be shown means no lesson, never a risky one', async () => { const pack = { ...(await loadPack('gymnastics')), basicKit: undefined }, s1 = base.sessions[0], f = facts(aged([10]));
    // Since #823 "Find your balance" names no skill that needs mats, so it may show while no kit is named (mats listed for comfort only). A lesson with such a skill never does, and with nothing else left there is no lesson.
    const needsMats = (t: ExpertisePack['sessionTemplates'][number]) => !gateActivity('gymnastics', JSON.stringify([t.title, t.objective, t.stages]), { specialisation: 'all', youngestAge: 9, equipment: ['open floor space'] }).allowed;
    const risky = pack.sessionTemplates.filter(needsMats); expect(risky.map(t => t.id)).toEqual(expect.arrayContaining(['gy-rolls', 'gy-jumps']));
    expect(risky.map(t => t.id)).not.toContain(planOf(pack, f, s1)!.templateId); expect(planOf({ ...pack, sessionTemplates: risky }, f, s1)).toBeNull(); });
  it('before a course is confirmed there is still a lesson', async () => { const pack = await loadPack('drawing'); expect(planOf(pack, facts({ started: {} }), base.sessions[0])).not.toBeNull(); });
});
describe('the idea of the day and the month', () => {
  it('come from the same class', async () => {
    const pack = await loadPack('gymnastics'), f = facts({ ...aged([4]), kit: [{ batch_id: 'b1', item: 'mats', have: true }] }), idea = ideaOf(pack, f, 'u1', '2026-12-21', [])!; expect(idea.ageBands).toContain('3-5'); expect(fourWeeks(pack, f)!.weeks.flatMap(w => w.templateIds)).not.toContain('gy-rolls');
  });
  it('put aside once it steps back, put aside twice it never returns (V6-R-38)', async () => {
    const pack = await loadPack('drawing'), f = facts({}), usual = ideaOf(pack, f, 'u1', '2026-12-21', [])!, days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 21 + i)).toISOString().slice(0, 10));
    const seen = (times: number) => days.map(d => ideaOf(pack, f, 'u1', d, [{ id: usual.id, state: 'not_relevant', date: '2026-12-01', times }])!.id); expect(seen(1)[0]).not.toBe(usual.id); expect(seen(2)).not.toContain(usual.id);
  });
});
describe('the one question about kit (V6-R-37)', () => {
  /** The course as if it took no kit for granted. */ const bare = (p: ExpertisePack) => ({ ...p, basicKit: undefined });
  const asks = async (code: string, age: number | null, kit: { item: string; have: boolean }[] = [], subject = code) => { const pack = bare(await loadPack(code)), r = { ...aged([age]), kit: kit.map(k => ({ batch_id: 'b1', ...k })) }; return kitToAsk(pack, facts(r, 's1', [subject])); };
  it('names the least that opens another lesson, and moves on when it is there', async () => {
    expect(await asks('gymnastics', 10)).toEqual(['mats']); expect(await asks('gymnastics', 10, [{ item: 'mats', have: true }])).toEqual(['cones']); expect(await asks('gymnastics', 10, [{ item: 'mats', have: true }, { item: 'cones', have: true }])).toEqual([]);
  });
  it('is not asked again about what the class does not have', async () => { expect(await asks('gymnastics', 10, [{ item: 'mats', have: false }])).toEqual([]); });
  it('asks about mats wherever a skill waits for them or a lesson takes them for granted, so "no mats" can always be said (QA-DEF-13538)', async () => {
    for (const code of ['gymnastics', 'yoga', 'martial_arts'] as const) for (const age of [7, 10]) expect(kitToAsk(await loadPack(code), facts(aged([age]), 's1', [code])), `${code} ${age}`).toEqual(['mats']);
    for (const age of [null, 4]) expect(kitToAsk(await loadPack('gymnastics'), facts(aged([age]), 's1', ['gymnastics'])), `ages ${age}`).toEqual(['mats']);
    for (const have of [true, false]) expect(kitToAsk(await loadPack('gymnastics'), facts({ ...aged([4]), kit: [{ batch_id: 'b1', item: 'mats', have }] }, 's1', ['gymnastics']))).not.toContain('mats');
  });
  it('never asks for what every class of the subject has, or for the kit of a specialisation this class does not teach', async () => {
    const gym = await loadPack('gymnastics'), f = facts(aged([10]), 's1', ['gymnastics']); expect(gym.basicKit).toContain('cones'); expect(kitToAsk(gym, f)).toEqual(['mats']); expect(kitToAsk(gym, { ...f, equipment: ['mats'] })).toEqual([]); expect(kitToAsk(await loadPack('skating'), facts(aged([10]), 's1', ['skating']))).toContain('helmet');
  });
  it('is not asked where no lesson waits for kit: another subject, or nothing taken for granted', async () => { expect(await asks('drawing', 10)).toEqual([]); expect(await asks('chess', 10)).toEqual([]); expect(await asks('football', null)).toEqual([]); });
  it('every answer it can ask for opens a lesson (mats may only be what is taken for granted), and is a name the database takes', async () => {
    for (const code of ALL_PACK_CODES) { const pack = bare(await loadPack(code)); if (!pack.physical) continue;
      for (const age of [4, 7, 10, 14]) { const have: { item: string; have: boolean }[] = []; for (let n = 0; n < 12; n++) {
        const ask = await asks(code, age, have); if (!ask.length) break; for (const item of ask) expect(item.toLowerCase(), code).toMatch(/^[a-z0-9][a-z0-9 '()-]{0,59}$/);
        const f = (k: typeof have) => ({ ageBand: facts(aged([age]), 's1', [code]).ageBand, equipment: k.map(x => x.item) }), before = safeCourse(pack, f(have)).sessionTemplates.length; ask.forEach(item => have.push({ item, have: true }));
        if (ask[0] !== 'mats') expect(safeCourse(pack, f(have)).sessionTemplates.length, `${code} ${age} ${ask}`).toBeGreaterThan(before); expect(n, code).toBeLessThan(11); } } }
  });
});
describe('a course without a lesson for the ages of a class', () => {
  it('says so, and only then', async () => {
    const gym = await loadPack('gymnastics'); expect(noneForAges(gym, facts(aged([14])))).toBe(true); expect(noneForAges(gym, facts(aged([10])))).toBe(false); expect(noneForAges(gym, facts(aged([null])))).toBe(false);
    expect(planOf(gym, facts({ ...aged([14]), kit: [{ batch_id: 'b1', item: 'mats', have: true }] }), base.sessions[0])).toBeNull(); expect(noneForAges(await loadPack('drawing'), facts(aged([15])))).toBe(false); // outside movement older children go on with its oldest work
  });
});
describe('"Not yet" is an answer too: what needs that kit is taken away', () => {
  const said = (have: boolean) => ['mats', 'cones'].map(item => ({ batch_id: 'b1', item, have })), sessions = Array.from({ length: 8 }, (_, i) => ses(`s${i}`, 'b1', new Date(Date.UTC(2026, 11, 21 + i * 7)).toISOString().slice(0, 10)));
  it('no mats: no lesson, idea or month of any sport lists a mat, by whatever name, and nothing it takes for granted brings it back', async () => {
    for (const code of ALL_PACK_CODES) { const pack = { ...(await loadPack(code)) }; if (!pack.physical) continue; pack.basicKit = [...(pack.basicKit ?? []), 'mats'];
      for (const age of [null, 4, 7, 10, 14]) { const of = (id: string) => facts({ ...aged([age]), sessions, kit: said(false) }, id, [code]), mat = (e: string[]) => e.some(x => /\bmats?\b/i.test(x));
        for (const s of sessions) { const plan = planOf(pack, of(s.id), s); if (plan) expect(mat(pack.sessionTemplates.find(t => t.id === plan.templateId)!.equipment), `${code} ${age} ${plan.templateId}`).toBe(false); }
        for (let d = 1; d < 29; d++) { const idea = ideaOf(pack, of('s0'), 'u1', `2027-01-${String(d).padStart(2, '0')}`, []); if (idea) expect(mat(idea.equipment), `${code} ${age} ${idea.id}`).toBe(false); }
        for (const id of fourWeeks(pack, of('s0'))?.weeks.flatMap(w => w.templateIds) ?? []) expect(mat(pack.sessionTemplates.find(t => t.id === id)!.equipment), `${code} ${age} month ${id}`).toBe(false); } }
  });
});
describe('a lesson the coach saved', () => {
  const stillFits = (pack: ExpertisePack, f: ClassFacts, plan: SessionPlan) => planFits(pack, plan, about(pack, f)) /* as the screens ask */;
  const gym = () => loadPack('gymnastics'), kit = [{ batch_id: 'b1', item: 'mats', have: true }];
  it('stays while it fits the class, and not after its ages, kit or subject changed', async () => {
    const pack = await gym(), sessions = [ses('s1', 'b1', '2026-12-21'), ses('s2', 'b1', '2026-12-28')], f = facts({ ...aged([10]), kit, sessions }, 's2'), rolls = { ...planOf(pack, f, sessions[1])!, templateId: 'gy-rolls' };
    expect(stillFits(pack, facts({ ...aged([10]), kit, sessions }, 's1'), rolls), 'in the first class: balance comes first (QA-DEF-14018)').toBe(false);
    expect(stillFits(pack, f, rolls)).toBe(true); expect(stillFits(pack, facts({ ...aged([4]), kit }), rolls)).toBe(false); expect(stillFits(pack, facts({ ...aged([10]), kit: [{ batch_id: 'b1', item: 'mats', have: false }] }), rolls)).toBe(false); expect(stillFits(await loadPack('drawing'), f, rolls)).toBe(false);
  });
  it('nor with an added idea that does not', async () => {
    const pack = await gym(), old = facts({ ...aged([10]), kit }), young = facts({ ...aged([4]), kit }), plan = planOf(pack, young, base.sessions[0])!, big = pack.activities.find(a => !a.ageBands.includes('3-5') && a.supervised)!;
    expect(stillFits(pack, young, plan)).toBe(true); expect(stillFits(pack, young, addActivityToPlan(plan, big, pack))).toBe(false); expect(old.ageBand).toBe('9-12');
  });
});
describe('everyone who looks at a class sees the same', () => {
  it('the class’s own coach decides its subject, not the viewer; its name still comes first', () => {
    const rows = { batches: [{ id: 'b1', name: 'Beginners' }, { id: 'b2', name: 'Chess club' }], sessions: [ses('s1', 'b1', '2026-12-21'), ses('s2', 'b2', '2026-12-21')], subjects: { b1: ['phonetics'], b2: ['phonetics'] } };
    for (const viewer of [['drawing'], ['phonetics'], ['football', 'chess']]) { expect(facts(rows, 's1', viewer).course).toBe('phonetics'); expect(facts(rows, 's2', viewer).course).toBe('chess'); }
  });
  it('a child who starts later counts from the first class they are in', () => {
    const r = aged([10, 4]); r.enrolments[1].starts_on = '2026-12-25'; const sessions = [ses('s1', 'b1', '2026-12-21'), ses('s2', 'b1', '2026-12-28')]; expect(facts({ ...r, sessions }, 's1').ageBand).toBe('9-12'); expect(facts({ ...r, sessions }, 's2').ageBand).toBe('3-5');
  });
});
describe('weeks parents were given earlier (QA-DEF-13539)', () => {
  it('no longer fit when what a week is named after is held back now; names the course does not know are left alone', async () => {
    const pack = await loadPack('gymnastics'), mats = (have: boolean) => [{ batch_id: 'b1', item: 'mats', have }], given = fourWeeks(pack, facts({ ...aged([10]), kit: mats(true) }))!.weeks.map(w => w.theme);
    expect(weeksFit(pack, facts({ ...aged([10]), kit: mats(true) }), given)).toBe(true); expect(weeksFit(pack, facts({ ...aged([10]), kit: mats(false) }), given)).toBe(false); expect(weeksFit(pack, facts({ ...aged([4]), kit: mats(true) }), given)).toBe(false);
    expect(weeksFit(pack, facts(aged([4])), ['Our own week', 'Show day'])).toBe(true); expect(weeksFit(await loadPack('drawing'), facts(aged([4])), given)).toBe(true);
  });
  it('a month this class is offered always fits it', async () => { for (const code of ALL_PACK_CODES) { const pack = await loadPack(code); for (const age of [null, 4, 7, 10, 14]) { const f = facts(aged([age]), 's1', [code]), m = fourWeeks(pack, f); if (m) expect(weeksFit(pack, f, m.weeks.map(w => w.theme)), `${code} ${age}`).toBe(true); } } });
});
describe('one class’s dates do not disturb another’s (review P297)', () => {
  const day = (d: number) => new Date(Date.UTC(2026, 11, 21 + d)).toISOString().slice(0, 10), plan = (dates: number[]) => dates.map(d => ses(`d${d}`, 'b1', day(d))), started = { b1: at('2026-12-20', '09:00') };
  const lessons = async (sessions: ReturnType<typeof ses>[], over: object = {}, code = 'drawing') => { const pack = await loadPack(code); return Object.fromEntries(sessions.map(s => [s.id, planOf(pack, facts({ sessions, started, ...over }, s.id, [code]), s)!.templateId])); };
  it('adding a class or moving one to another week leaves every other week, and what came before it, as it was', async () => {
    const usual = plan([0, 2, 7, 9, 14, 16, 21, 23]), before = await lessons(usual);
    const more = await lessons([...usual, ...plan([11])].sort((a, b) => a.starts_at.localeCompare(b.starts_at))); for (const id of Object.keys(before)) expect(more[id], `added: ${id}`).toBe(before[id]);
    const early = await lessons([...usual, ...plan([8])].sort((a, b) => a.starts_at.localeCompare(b.starts_at))); for (const id of Object.keys(before)) if (id !== 'd9') expect(early[id], `added between: ${id}`).toBe(before[id]);
    const moved = usual.map(s => (s.id === 'd9' ? { ...s, starts_at: at(day(17)), ends_at: at(day(17), '17:00') } : s)), after = await lessons(moved); for (const id of Object.keys(before)) if (id !== 'd9') expect(after[id], `moved: ${id}`).toBe(before[id]);
  });
  it('no lesson twice in one week or two classes running, with up to five classes a week, while the course has enough', async () => {
    for (const code of ['drawing', 'phonetics', 'football', 'chess', 'music', 'cricket']) for (const n of [1, 2, 3, 5]) { const pack = await loadPack(code), kids = aged([7]), size = offeredTo(pack, facts(kids, 's1', [code])).sessionTemplates.length; if (size <= n) continue;
      const dates = Array.from({ length: 12 }, (_, w) => Array.from({ length: n }, (_, i) => w * 7 + i)).flat(), all = Object.values(await lessons(plan(dates), kids, code));
      for (let w = 0; w < 12; w++) expect(new Set(all.slice(w * n, w * n + n)).size, `${code} ${n} a week, week ${w + 1}`).toBe(n); all.forEach((x, i) => { if (i) expect(x, `${code} ${n} a week, class ${i + 1}`).not.toBe(all[i - 1]); }); }
  });
  it('a second class in the first weeks stays with the month where it can: no tactics before the pieces are known', async () => {
    const pack = await loadPack('chess'), kids = aged([7]), sessions = plan([0, 2, 7, 9]), month = fourWeeks(pack, facts(kids, 's1', ['chess']))!.weeks.flatMap(w => w.templateIds); const got = await lessons(sessions, kids, 'chess'); expect(month).toContain(got.d2); expect(got.d2).not.toBe(got.d0); expect(Object.values(got)).not.toContain('ch-tactical-patterns');
  });
  it('confirming the course in mid-week starts its first week, keeps what was before, and does not repeat last week’s lesson', async () => {
    for (const code of ['drawing', 'phonetics', 'gymnastics', 'craft']) { const pack = await loadPack(code), kids = aged([7]), sessions = plan([-7, -5, 0, 2, 4, 7, 9]), none = await lessons(sessions, { ...kids, started: {} }, code), now = await lessons(sessions, { ...kids, started: { b1: at(day(1), '20:00') } }, code);
      for (const id of ['d-7', 'd-5', 'd0']) expect(now[id], `${code} ${id}`).toBe(none[id]); expect([now['d-5'], now.d0], code).not.toContain(now.d2); expect(now.d2).not.toBe(now.d4);
      const first = fourWeeks(pack, facts({ ...kids, sessions, started: { b1: at(day(1), '20:00') } }, 'd2', [code]))!.weeks[0].templateIds; if (first.some(id => ![now['d-5'], now.d0].includes(id))) expect(first, code).toContain(now.d2); }
  });
});
describe('after a course is confirmed the lessons keep to the weeks parents were given', () => {
  it('also when a new answer would choose another month, while those weeks are safe', async () => {
    const pack = await loadPack('gymnastics'), kit = (have: boolean) => [{ batch_id: 'b1', item: 'mats', have }], sessions = [0, 7, 14, 21].map(d => ses(`w${d}`, 'b1', new Date(Date.UTC(2026, 11, 21 + d)).toISOString().slice(0, 10))), floor = fourWeeks(pack, facts(aged([10]), 's1', ['gymnastics']))!;
    const later = fourWeeks(pack, facts({ ...aged([10]), kit: kit(true) }, 's1', ['gymnastics']))!; expect(later.id).not.toBe(floor.id);
    const rows = { ...aged([10]), sessions, kit: kit(true), weeks: { b1: floor.weeks.map(w => w.theme) } }; sessions.forEach((s, i) => expect(floor.weeks[i].templateIds, `week ${i + 1}`).toContain(planOf(pack, facts(rows, s.id, ['gymnastics']), s)!.templateId));
  });
  it('weeks that are no longer safe are left, and the coach is told', async () => {
    const pack = await loadPack('gymnastics'), given = fourWeeks(pack, facts({ ...aged([10]), kit: [{ batch_id: 'b1', item: 'mats', have: true }] }, 's1', ['gymnastics']))!.weeks.map(w => w.theme), f = facts({ ...aged([10]), kit: [{ batch_id: 'b1', item: 'mats', have: false }], weeks: { b1: given } }, 's1', ['gymnastics']);
    expect(weeksFit(pack, f, given)).toBe(false); expect(pack.sessionTemplates.find(t => t.id === planOf(pack, f, base.sessions[0])!.templateId)!.equipment.some(e => /mat/.test(e))).toBe(false);
  });
  it('outside sport too: weeks for older children are not kept for a class of small ones', async () => {
    const pack = await loadPack('drawing'), given = fourWeeks(pack, { ageBand: '13+' })!.weeks.map(w => w.theme); expect(weeksFit(pack, facts(aged([15])), given)).toBe(true); expect(weeksFit(pack, facts(aged([4])), given)).toBe(false);
  });
});
