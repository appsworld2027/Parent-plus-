// Which lesson, idea and month one class gets (06-CONTENT-LIBRARY section 9): its own subject, its ages, its kit, and what it already had. The same answer on every screen.
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, loadPack, safeCourse, type ExpertisePack } from '../src/curriculum';
import { classFacts, ideaOf, kitToAsk, noneForAges, planOf } from '../src/v6/classes/picked';
import { fourWeeks } from '../src/v6/classes/month';

const TZ = 'Asia/Kolkata', at = (date: string, time = '16:00') => new Date(`${date}T${time}:00+05:30`).toISOString();
const ses = (id: string, batch_id: string, date: string) => ({ id, batch_id, starts_at: at(date), ends_at: at(date, '17:00') });
const base = { timezone: TZ, batches: [{ id: 'b1', name: 'Beginners' }], students: [] as { id: string; age_years: number | null; archived_at: null }[], enrolments: [] as { student_id: string; batch_id: string; starts_on: string; ends_on: null }[], sessions: [ses('s1', 'b1', '2026-12-21')], kit: [] as { batch_id: string; item: string; have: boolean }[], started: { b1: at('2026-12-20', '09:00') } as Record<string, string> };
const NOW = new Date(at('2026-12-21', '10:00')), aged = (ages: (number | null)[], batch = 'b1') => ({ students: ages.map((age_years, i) => ({ id: `k${i}`, age_years, archived_at: null })), enrolments: ages.map((_, i) => ({ student_id: `k${i}`, batch_id: batch, starts_on: '2026-01-01', ends_on: null })) });
const facts = (rows: object, id = 's1', subjects = ['drawing']) => { const r = { ...base, ...rows }; return classFacts(r, subjects, r.sessions.find(s => s.id === id)!, NOW); };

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
      for (const ageBand of [undefined, '3-5', '6-8', '9-12', '13+'] as const) { const f = { course: code, ageBand, turn: 0, perWeek: 1 }, month = fourWeeks(pack, f), had: string[] = []; if (!month) continue;
        month.weeks.forEach((w, turn) => { const id = planOf(pack, { ...f, turn }, base.sessions[0])!.templateId; if (w.templateIds.some(x => !had.includes(x))) expect(w.templateIds, `${code} ${ageBand} week ${turn + 1}`).toContain(id); had.push(id); }); } }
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
    const pack = await loadPack('skating'), need = pack.sessionTemplates.find(t => t.id === 'sk-glide')!.equipment, sessions = many(['2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25']);
    const all = (have: boolean | null) => sessions.map(s => planOf(pack, facts({ ...aged([10]), sessions, kit: have === null ? [] : need.map(item => ({ batch_id: 'b1', item, have })) }, s.id), s)?.templateId);
    expect(all(true)).toContain('sk-glide'); expect(all(null)).not.toContain('sk-glide'); expect(all(false)).toEqual(all(null));
  });
  it('nothing that may be shown means no lesson, never a risky one', async () => { const pack = { ...(await loadPack('gymnastics')), basicKit: undefined }; expect(planOf(pack, facts(aged([10])), base.sessions[0])).toBeNull(); });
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
  it('never asks for what every class of the subject has, or for the kit of a specialisation this class does not teach', async () => {
    const gym = await loadPack('gymnastics'), f = facts(aged([10]), 's1', ['gymnastics']); expect(kitToAsk(gym, f)).toEqual([]); expect(kitToAsk(await loadPack('skating'), facts(aged([10]), 's1', ['skating']))).toContain('helmet');
  });
  it('is not asked where no lesson waits for kit: another subject, or ages not known', async () => { expect(await asks('drawing', 10)).toEqual([]); expect(await asks('chess', 10)).toEqual([]); expect(await asks('gymnastics', null)).toEqual([]); });
  it('every answer it can ask for opens a lesson, and is a name the database takes', async () => {
    for (const code of ALL_PACK_CODES) { const pack = bare(await loadPack(code)); if (!pack.physical) continue;
      for (const age of [4, 7, 10, 14]) { const have: { item: string; have: boolean }[] = []; for (let n = 0; n < 12; n++) {
        const ask = await asks(code, age, have); if (!ask.length) break; for (const item of ask) expect(item.toLowerCase(), code).toMatch(/^[a-z0-9][a-z0-9 '()-]{0,59}$/);
        const f = (k: typeof have) => ({ ageBand: facts(aged([age]), 's1', [code]).ageBand, equipment: k.map(x => x.item) }), before = safeCourse(pack, f(have)).sessionTemplates.length; ask.forEach(item => have.push({ item, have: true }));
        expect(safeCourse(pack, f(have)).sessionTemplates.length, `${code} ${age} ${ask}`).toBeGreaterThan(before); expect(n, code).toBeLessThan(11); } } }
  });
});
describe('a course without a lesson for the ages of a class', () => {
  it('says so, and only then', async () => {
    const gym = await loadPack('gymnastics'); expect(noneForAges(gym, facts(aged([14])))).toBe(true); expect(noneForAges(gym, facts(aged([10])))).toBe(false); expect(noneForAges(gym, facts(aged([null])))).toBe(false);
    expect(planOf(gym, facts({ ...aged([14]), kit: [{ batch_id: 'b1', item: 'mats', have: true }] }), base.sessions[0])).toBeNull(); expect(noneForAges(await loadPack('drawing'), facts(aged([15])))).toBe(false); // outside movement older children go on with its oldest work
  });
});
