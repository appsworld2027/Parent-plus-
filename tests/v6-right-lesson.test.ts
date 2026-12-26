// The right lesson for every class, week after week (P299; reviews of P297 and P296). One made-up term of twelve weeks for every course: classes are moved, added and called off, the course is confirmed on any day,
// ages and kit are said early, late or never. Fictional data only.
import { beforeAll, describe, expect, it } from 'vitest';
import { agesOfClass, ALL_PACK_CODES, BUILDS_ON, FIRST_LESSONS, loadPack, needsOf, subjectOfClass, type AgeBand, type ExpertisePack } from '../src/curriculum';
import { batchFacts, classFacts, ideaOf, kitToAsk, offeredTo, planOf, type FactRows } from '../src/v6/classes/picked';
import { courseOf, monthOffered } from '../src/v6/classes/course';
import { bandFor, fourWeeks } from '../src/v6/classes/month';
import { stableId } from '../src/v6/week/save';

const TZ = 'Asia/Kolkata', ACADEMY = 'a1', DAY = 86_400_000, MONDAY = Date.UTC(2026, 11, 7) / DAY, DAYS = [[0], [0, 2], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4]];
const date = (d: number) => new Date((MONDAY + d) * DAY).toISOString().slice(0, 10), at = (d: number, time = '16:00') => new Date(`${date(d)}T${time}:00+05:30`).toISOString();
type S = { id: string; batch_id: string; starts_at: string; ends_at: string; status?: string };
const weekly = (d: number, batch = 'b1'): S => ({ id: stableId(ACADEMY, 'class', batch, date(d), '16:00'), batch_id: batch, starts_at: at(d), ends_at: at(d, '17:00') });
const extra = (d: number, batch = 'b1'): S => ({ id: `extra-${d}`, batch_id: batch, starts_at: at(d, '18:00'), ends_at: at(d, '19:00') });
const move = (all: S[], from: number, to: number) => all.map(s => (s.id === weekly(from).id ? { ...s, starts_at: at(to, '10:00'), ends_at: at(to, '11:00') } : s));
const term = (perWeek: number, weeks = 12, from = 0) => Array.from({ length: weeks }, (_, w) => DAYS[perWeek - 1].map(d => w * 7 + d)).flat().filter(d => d >= from).map(d => weekly(d));
const rowsOf = (sessions: S[], over: Partial<FactRows> = {}): FactRows => ({ timezone: TZ, academy: ACADEMY, batches: [{ id: 'b1', name: 'Beginners' }], students: [], enrolments: [], sessions, ...over });
const byTime = (all: S[]) => [...all].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
const lessons = (pack: ExpertisePack, rows: FactRows) => new Map(byTime(rows.sessions as S[]).map(s => [s.id, planOf(pack, classFacts(rows, [pack.code], s), s)?.templateId ?? null]));
/** What approving the course on day `d` gives parents, as the database keeps it. */
const approve = (pack: ExpertisePack, rows: FactRows, d: number, time = '20:00') => {
  const f = batchFacts(rows, [pack.code], 'b1', new Date(at(d, time))), month = monthOffered(pack, f), title = (id: string) => pack.sessionTemplates.find(t => t.id === id)!.title;
  return month && { at: at(d, time), weeks: month.weeks.map(w => ({ name: w.theme, lessons: w.templateIds.map(title) })), ids: month.weeks.map(w => w.templateIds) };
};
const taughtIn = (rows: FactRows) => byTime(rows.sessions as S[]).filter(s => s.status !== 'cancelled');
const running = (rows: FactRows, got: Map<string, string | null>) => taughtIn(rows).flatMap((s, i, all) => (i && got.get(s.id) === got.get(all[i - 1].id) ? [`${s.starts_at.slice(0, 10)} ${got.get(s.id)}`] : []));
const packs: Record<string, ExpertisePack> = {};
beforeAll(async () => { for (const code of ALL_PACK_CODES) packs[code] = await loadPack(code); });
/** `COURSES=drawing,chess` looks at a few only, while working on them. */
const COURSES = ALL_PACK_CODES.filter(c => !process.env.COURSES || process.env.COURSES.split(',').includes(c));
const every = (code: string, visit: (pack: ExpertisePack, over: Partial<FactRows>, name: string) => void) => {
  for (const band of [undefined, '3-5', '6-8', '9-12', '13+'] as (AgeBand | undefined)[]) for (const mats of packs[code].physical ? [undefined, true, false] : [undefined])
    visit(packs[code], { ...(band ? { ages: { b1: band } } : {}), kit: mats === undefined ? [] : [{ batch_id: 'b1', item: 'mats', have: mats }] }, `${code}, ages ${band ?? 'unknown'}, mats ${mats ?? 'not said'}`);
};
const fits = (pack: ExpertisePack, rows: FactRows) => { const f = batchFacts(rows, [pack.code], 'b1', new Date(at(0))); return offeredTo(pack, { ...f, ageBand: bandFor(pack, f.ageBand) }).sessionTemplates.map(t => t.id); };

describe.each(COURSES)('twelve weeks of %s', code => {
  it('no lesson twice running, and weeks 1 to 4 are the ones parents were given, whatever the number of classes and the day of approval', () => {
    const wrong: string[] = [], only = new Set<string>();
    every(code, (pack, over, name) => { for (let n = 1; n <= 5; n++) for (const day of [null, 0, 1, 2, 3, 4, 5, 6, 30]) {
      const base = rowsOf(term(n), over), pool = fits(pack, base); if (!pool.length) continue; const given = day === null ? null : approve(pack, base, day), rows = given ? { ...base, months: { b1: [given] } } : base, got = lessons(pack, rows), tag = `${name}, ${n} a week, approved ${day ?? 'never'}`;
      if (pool.length === 1) { only.add(name); continue; }
      const start = given && day !== null && day >= 7 ? taughtIn(rows).find(s => s.starts_at >= given.at)?.starts_at.slice(0, 10) : undefined; /* The first class after a later approval gets week 1 as parents read it, also where the class had that lesson the day before (13617). */ for (const r of running(rows, got)) if (!start || !r.startsWith(start)) wrong.push(`${tag}: twice running ${r}`);
      for (const id of got.values()) if (!id || !pool.includes(id)) wrong.push(`${tag}: not for this class: ${id}`);
      if (!given || day === null) continue;
      const began = day < 7 ? 0 : day; for (const s of rows.sessions as S[]) { const d = Math.round((Date.parse(s.starts_at) - Date.parse(at(0))) / DAY), week = Math.floor((d - began) / 7); if (d <= day || week > 3) continue;
        const list = given.ids[week], mine = got.get(s.id)!; if (!list.includes(mine) && (day < 7 || week !== 1 || pool.length > 2)) wrong.push(`${tag}: day ${d} is week ${week + 1}, ${mine} is not one of ${list}`); }
    } });
    expect(wrong.slice(0, 12)).toEqual([]); // The only classes with a single lesson that fits: without mats nothing else is safe there yet.
    expect([...only]).toEqual(code === 'gymnastics' ? ['gymnastics, ages unknown, mats false'] : code === 'yoga' ? ['unknown', '3-5', '6-8', '9-12', '13+'].map(b => `yoga, ages ${b}, mats false`) : []);
  });
  it('approving in the first week changes no lesson that was shown before', () => {
    const wrong: string[] = [];
    every(code, (pack, over, name) => { for (const n of [1, 2, 3]) for (const day of [0, 1, 3, 6]) { const base = rowsOf(term(n), over), given = approve(pack, base, day); if (!given) continue; const before = lessons(pack, base), after = lessons(pack, { ...base, months: { b1: [given] } }); for (const [id, l] of before) if (after.get(id) !== l) { wrong.push(`${name}, ${n} a week, day ${day}`); break; } } });
    expect(wrong.slice(0, 12)).toEqual([]);
  });
  it('approving later changes no lesson of a class held before', () => {
    const wrong: string[] = [];
    every(code, (pack, over, name) => { for (const n of [1, 3, 5]) { const base = rowsOf(term(n), over), before = lessons(pack, base); for (const day of [9, 30]) { const given = approve(pack, base, day); if (!given) continue; const after = lessons(pack, { ...base, months: { b1: [given] } }); for (const s of base.sessions as S[]) if (s.starts_at < given.at && after.get(s.id) !== before.get(s.id)) { wrong.push(`${name}, ${n} a week, day ${day}: ${s.starts_at.slice(0, 10)}`); break; } } } });
    expect(wrong.slice(0, 12)).toEqual([]);
  });
  it('a class that is moved takes its lesson along; one that is added or called off changes no other, except one that would then repeat', () => {
    const wrong: string[] = [];
    every(code, (pack, over, name) => { for (const n of [1, 2, 3, 5]) { const plain = rowsOf(term(n), over), given = approve(pack, plain, 1), base = given ? { ...plain, months: { b1: [given] } } : plain, pool = fits(pack, base); if (pool.length < 2) continue; const before = lessons(pack, base), all = base.sessions as S[];
      const changes: [string, S[], string[]][] = [['moved to next week', move(all, 14, 22), []], ['moved in its week', move(all, 14, 19), []], ['moved back', move(all, 14, 12), []], ['added', [...all, extra(15)], []], ['added twice', [...all, extra(8), extra(26)], []], ['called off', all.map(s => (s.id === weekly(14).id ? { ...s, status: 'cancelled' } : s)), []]];
      for (const [what, sessions] of changes) { const rows = { ...base, sessions }, after = lessons(pack, rows), again = running(rows, after); if (again.length) wrong.push(`${name}, ${n} a week, ${what}: twice running ${again[0]}`);
        if (pool.length < 2 * n + 2) continue; // too few lessons: others may have to give way
        const order = taughtIn(rows), other = [...before].filter(([id, l]) => after.get(id) !== l).map(([id]) => id).sort((a, b) => order.findIndex(s => s.id === a) - order.findIndex(s => s.id === b)), madeUp = new Set<string>(); for (const id of other) { const i = order.findIndex(s => s.id === id), prev = order[i - 1]; if (needsOf(pack, before.get(id)!, order.slice(0, i).map(s => after.get(s.id)!)).length) { madeUp.add(after.get(id)!); continue; } /* what it builds on was not held: that is made up for first (QA-DEF-14018), and the class it was planned for gets another */ if (madeUp.has(before.get(id)!)) continue; if (i < 1 || before.get(id) !== after.get(prev.id)) wrong.push(`${name}, ${n} a week, ${what}: ${id} was ${before.get(id)}, now ${after.get(id)}`); } } } });
    expect(wrong.slice(0, 12)).toEqual([]);
  });
  it('a lesson that was taught never changes, whatever is said, moved or approved later', () => {
    const wrong: string[] = [];
    every(code, (pack, over, name) => { for (const n of [1, 3]) { const base = rowsOf(term(n), over); if (fits(pack, base).length < 2) continue; const first = lessons(pack, base), past = (base.sessions as S[]).filter(s => s.starts_at < at(16)), taught = Object.fromEntries(past.map(s => [s.id, { pack: pack.code, lesson: first.get(s.id)! }]));
      const later: [string, Partial<FactRows>][] = [['ages', { ages: { b1: '9-12' } }], ['small ages', { ages: { b1: '3-5' } }], ['no mats', { kit: [{ batch_id: 'b1', item: 'mats', have: false }] }], ['approved', { months: { b1: [approve(pack, base, 16)].filter(x => !!x) } }], ['added', { sessions: [...base.sessions, extra(17)] }]];
      for (const [what, change] of later) { const after = lessons(pack, { ...base, taught, now: at(16, '09:00'), ...change }); for (const s of past) if (after.get(s.id) !== first.get(s.id)) { wrong.push(`${name}, ${n} a week, ${what}`); break; } } } });
    expect(wrong.slice(0, 12)).toEqual([]);
  });
  it('after four weeks the next month comes: other weeks than the last, safe ones, and approving them changes nothing', () => {
    const wrong: string[] = [];
    every(code, (pack, over, name) => { for (const n of [1, 2]) { const plain = rowsOf(term(n), over), pool = fits(pack, plain), one = approve(pack, plain, 1); if (pool.length < 3 || !one) continue; const base = { ...plain, months: { b1: [one] } }, two = approve(pack, base, 29); if (!two) { wrong.push(`${name}: no next month`); continue; }
      if (JSON.stringify(two.weeks.map(w => w.name)) === JSON.stringify(one.weeks.map(w => w.name))) wrong.push(`${name}: the same month again`); if (two.ids.flat().some(id => !pool.includes(id))) wrong.push(`${name}: not for this class`);
      const before = lessons(pack, base), rows = { ...base, months: { b1: [one, two] } }, after = lessons(pack, rows); for (const s of rows.sessions as S[]) { const week = Math.floor(Math.round((Date.parse(s.starts_at) - Date.parse(at(0))) / DAY) / 7); if (after.get(s.id) !== before.get(s.id)) { wrong.push(`${name}, ${n} a week: approving changed week ${week + 1}`); break; } if (week >= 4 && week < 8 && !two.ids[week - 4].includes(after.get(s.id)!)) { wrong.push(`${name}, ${n} a week: week ${week + 1} is not of the next month`); break; } } } });
    expect(wrong.slice(0, 12)).toEqual([]);
  });
});
describe('approving a course, second look (13557, 13558, 13560)', () => {
  const next = (code: string, over: Partial<FactRows>, sessions: S[]) => { const pack = packs[code], rows = rowsOf(sessions, over), first = sessions[0]; return planOf(pack, classFacts(rows, [code], first), first)!.templateId; };
  it('a class that meets seven days or later after the approval still starts with week 1, and Today counts from there', () => {
    for (const code of ALL_PACK_CODES) for (const gap of [7, 10, 21]) for (const older of [false, true]) { const pack = packs[code], sessions = [...(older ? [weekly(-28), weekly(-21)] : []), weekly(gap), weekly(gap + 7)], base = rowsOf(sessions, { ages: { b1: '6-8' } }), given = approve(pack, base, 0); if (!given) continue; const rows = { ...base, months: { b1: [given] } }, got = lessons(pack, rows), tag = `${code} ${gap} ${older}`;
      expect(given.ids[0], tag).toContain(got.get(weekly(gap).id)); expect(given.ids[1], tag).toContain(got.get(weekly(gap + 7).id)); expect(courseOf(rows, 'b1', new Date(at(1))), tag).toMatchObject({ week: 1, confirmed: true }); expect(courseOf(rows, 'b1', new Date(at(gap + 8))), tag).toMatchObject({ week: 2, confirmed: true }); }
  });
  it('a class that already has dates opens the course with week 1 as parents read it, whatever it was taught in the days before (13617)', () => {
    const wrong: string[] = []; for (const code of ALL_PACK_CODES) for (const band of [undefined, '6-8', '9-12'] as (AgeBand | undefined)[]) for (const n of [1, 2, 3, 5]) for (const day of [7, 9, 11, 16, 23]) { const pack = packs[code], base = rowsOf(term(n), band ? { ages: { b1: band } } : {}), given = approve(pack, base, day); if (!given) continue;
      const rows = { ...base, months: { b1: [given] } }, got = lessons(pack, rows), opens = taughtIn(rows).filter(s => s.starts_at >= given.at && s.starts_at < at(day + 7, '00:00')); for (const s of opens) if (!given.ids[0].includes(got.get(s.id)!)) wrong.push(`${code} ${band} ${n} a week, day ${day}: ${s.starts_at.slice(0, 10)} ${got.get(s.id)}`); }
    expect(wrong.slice(0, 12), String(wrong.length)).toEqual([]);
  });
  it('a plan saved before the approval does not come back when the class begins or is over: what the coach saw is what is taught (13616)', () => {
    for (const code of ['drawing', 'craft', 'dance']) { const pack = packs[code], sessions = term(1, 6), base = rowsOf(sessions, { ages: { b1: '6-8' } }), day = weekly(21), given = approve(pack, base, 15)!, other = pack.sessionTemplates.find(t => t.ageBands.includes('6-8') && !given.ids.flat().includes(t.id)) ?? pack.sessionTemplates.at(-1)!;
      const seen = (now: string, saved: number) => lessons(pack, { ...base, months: { b1: [given] }, now, taught: { [day.id]: { pack: code, lesson: other.id, at: at(saved) } } }), before = seen(at(21, '09:00'), 10);
      expect(before.get(day.id), code).not.toBe(other.id); for (const now of [at(21, '16:10'), at(21, '18:00'), at(25)]) expect([...seen(now, 10)], `${code} ${now}`).toEqual([...before]);
      expect(seen(at(25), 16).get(day.id), 'saved after the approval').toBe(other.id); }
  });
  it('the day the course began does not move when the phone no longer reads that far back', () => {
    const pack = packs.drawing, all = term(1, 30, 10), months = { b1: [approve(pack, rowsOf(all), 0)!] }, whole = lessons(pack, rowsOf(all, { months })), late = all.filter(s => s.starts_at > at(100)), cut = lessons(pack, rowsOf(late, { months, since: at(100), first: { b1: at(14) }, from: { b1: at(14) } }));
    for (const s of late.slice(2)) expect(cut.get(s.id), s.starts_at).toBe(whole.get(s.id));
  });
  it('the closing lesson of a month is never one of its first classes while another lesson fits', () => {
    for (const code of ALL_PACK_CODES) for (const n of [2, 3]) { const pack = packs[code], rows = rowsOf(term(n, 4), { ages: { b1: '6-8' } }), pool = fits(pack, rows), early = new Set(pack.roadmaps.flatMap(r => r.weeks.slice(0, 3).flatMap(w => w.templateIds))), closing = new Set(pack.roadmaps.flatMap(r => r.weeks[3].templateIds).filter(id => !early.has(id))); if (pool.filter(id => !closing.has(id)).length < n + 1) continue;
      for (const s of taughtIn(rows).slice(0, n)) expect([...closing], `${code} ${n}`).not.toContain(lessons(pack, rows).get(s.id)); }
  });
  it('nor the last class of its first week, whatever the ages, with the course approved on the first day or not: another lesson comes a week early before it (QA-DEF-14017)', () => {
    const wrong: string[] = [];
    for (const code of ALL_PACK_CODES) for (const n of [2, 3]) for (const band of [undefined, '3-5', '6-8', '9-12', '13+'] as (AgeBand | undefined)[]) {
      const pack = packs[code], base = rowsOf(term(n, 4), band ? { ages: { b1: band } } : {}), pool = fits(pack, base), early = new Set(pack.roadmaps.flatMap(r => r.weeks.slice(0, 3).flatMap(w => w.templateIds))), closing = pack.roadmaps.flatMap(r => r.weeks[3].templateIds).filter(id => !early.has(id)), given = approve(pack, base, 0, '09:00');
      if (pool.filter(id => !closing.includes(id)).length < 3) continue; // with two, every other class would be the same one
      for (const months of (given ? [{}, { b1: [given] }] : [{}]) as NonNullable<FactRows['months']>[]) { const got = lessons(pack, { ...base, months }); taughtIn(base).slice(0, n).forEach((s, i) => { if (closing.includes(got.get(s.id)!)) wrong.push(`${code} ${n} a week, ages ${band ?? 'unknown'}, ${Object.keys(months).length ? 'approved' : 'not approved'}, class ${i + 1}: ${got.get(s.id)}`); }); }
    }
    expect(wrong).toEqual([]);
  });
  it('with four or five classes a week the closing lesson comes behind every other lesson of the first week (QA-DEF-14017)', () => {
    const wrong: string[] = [];
    for (const code of ALL_PACK_CODES) for (const n of [4, 5]) for (const band of [undefined, '3-5', '6-8', '9-12', '13+'] as (AgeBand | undefined)[]) {
      const pack = packs[code], base = rowsOf(term(n, 4), band ? { ages: { b1: band } } : {}), pool = fits(pack, base), early = new Set(pack.roadmaps.flatMap(r => r.weeks.slice(0, 3).flatMap(w => w.templateIds))), closing = pack.roadmaps.flatMap(r => r.weeks[3].templateIds).filter(id => !early.has(id)), given = approve(pack, base, 0, '09:00'); if (pool.filter(id => !closing.includes(id)).length < 3) continue;
      for (const months of (given ? [{}, { b1: [given] }] : [{}]) as NonNullable<FactRows['months']>[]) { const got = lessons(pack, { ...base, months }), week = taughtIn(base).slice(0, n).map(s => got.get(s.id)!), first = week.findIndex(id => closing.includes(id)); if (first >= 0 && week.slice(first + 1).some((id, i) => !closing.includes(id) && !week.slice(0, first + 1 + i).includes(id))) wrong.push(`${code} ${n} a week, ages ${band ?? 'unknown'}: ${week}`); }
    }
    expect(wrong).toEqual([]);
  });
  it('a course approved in its second week: no lesson twice in the first week after it while another fits (P297)', () => {
    const wrong: string[] = [];
    for (const code of ALL_PACK_CODES) for (const n of [3, 4]) { const pack = packs[code], all = term(n, 5), base = rowsOf(all), given = approve(pack, base, 9, '09:00'), pool = fits(pack, base); if (!given || pool.length < n) continue;
      const got = lessons(pack, { ...base, months: { b1: [given] } }), week = byTime(all).filter(s => s.starts_at >= at(9) && s.starts_at < at(16)).map(s => got.get(s.id)!); if (new Set(week).size < week.length) wrong.push(`${code} ${n} a week: ${week}`); }
    expect(wrong).toEqual([]);
  });
  it('a plan saved before the approval does not hold a class to come on the old lesson; one saved after it, or of a class that has begun, stands', () => {
    const pack = packs.craft, sessions = term(1, 6), base = rowsOf(sessions, { ages: { b1: '6-8' }, now: at(15, '09:00') }), given = approve(pack, base, 15, '08:00')!, coming = weekly(21), past = weekly(14), entry = (day: number) => ({ pack: 'craft', lesson: 'cr-show-table', at: at(day) }), of = (taught: FactRows['taught'], s: S) => lessons(pack, { ...base, months: { b1: [given] }, taught }).get(s.id);
    expect(pack.sessionTemplates.map(t => t.id)).toContain('cr-show-table'); expect(of({ [coming.id]: entry(10) }, coming)).toBe(of({}, coming)); expect(given.ids[0]).toContain(of({ [coming.id]: entry(10) }, coming)); expect(of({ [coming.id]: entry(16) }, coming)).toBe('cr-show-table'); expect(of({ [past.id]: entry(10) }, past)).toBe('cr-show-table');
    expect(next('craft', { ages: { b1: '6-8' } }, [coming])).toBeTruthy();
  });
});
describe('skating learns its kit, falling and stopping first (P266, P289)', () => {
  const FIRST = FIRST_LESSONS.skating.lessons, wheels = (x: { equipment: string[] }) => x.equipment.includes('skates'), kit = (names: string[]) => names.map(item => ({ batch_id: 'b1', item, have: true })), ALL_KIT = ['skates', 'helmet', 'knee guards', 'elbow guards', 'wrist guards', 'thick mats', 'cones'];
  const cases = (['6-8', '9-12', '13+'] as AgeBand[]).flatMap(band => [1, 2, 3].map(n => [band, n] as const));
  it.each(cases)('ages %s, %s a week: a first lesson that rain took comes in the very next class that is held, also after two rainy days (QA-DEF-14022)', (band, n) => {
    const pack = packs.skating, plain = rowsOf(term(n), { ages: { b1: band }, kit: kit(ALL_KIT) }), given = approve(pack, plain, 0)!, all = byTime(plain.sessions as S[]), full = lessons(pack, { ...plain, months: { b1: [given] } });
    for (const lost of FIRST) for (const days of [1, 2]) { const i = all.findIndex(s => full.get(s.id) === lost), off = all.map((s, k) => (k >= i && k < i + days ? { ...s, status: 'cancelled' } : s)), got = lessons(pack, { ...plain, sessions: off, months: { b1: [given] } }); expect(got.get(all[i + days].id), `${lost}, ${days} cancelled`).toBe(lost); }
  });
  it.each(cases)('ages %s, %s a week: nothing else on wheels, neither lesson nor idea, before all three were held in that order; a cancelled one does not count', (band, n) => {
    const pack = packs.skating, plain = rowsOf(term(n), { ages: { b1: band }, kit: kit(ALL_KIT) }), given = approve(pack, plain, 0)!, all = plain.sessions as S[]; let rode = 0;
    const off = (d: number) => all.map(s => (s.id === weekly(d).id ? { ...s, status: 'cancelled' } : s)), ways: [string, FactRows][] = [['plain', plain], ['approved', { ...plain, months: { b1: [given] } }], ...[0, 7, 14].map((d): [string, FactRows] => [`day ${d} cancelled`, { ...plain, sessions: off(d), months: { b1: [given] } }]), ['moved', { ...plain, sessions: move(all, 14, 25), months: { b1: [given] } }], ['approved late', { ...plain, months: { b1: [approve(pack, plain, 30)!] } }]];
    for (const [name, rows] of ways) { const got = lessons(pack, rows), had: string[] = []; for (const s of byTime(rows.sessions as S[])) { const id = got.get(s.id)!, lesson = pack.sessionTemplates.find(t => t.id === id)!, f = classFacts(rows, ['skating'], s), idea = ideaOf(pack, f, 'u1', s.starts_at.slice(0, 10), []), ready = FIRST.every(x => had.includes(x));
      if (s.status !== 'cancelled') { if (wheels(lesson) && !FIRST.includes(id)) { expect(ready, `${name}: ${s.starts_at.slice(0, 10)} ${id} after ${had}`).toBe(true); rode++; } if (FIRST.includes(id)) for (const before of FIRST.slice(0, FIRST.indexOf(id))) expect(had, `${name}: ${id}`).toContain(before); }
      if (idea && wheels(idea)) expect(ready, `${name}: idea ${idea.id} after ${had}`).toBe(true); if (s.status !== 'cancelled') had.push(id); }
      if (name === 'plain') expect(had.filter(id => FIRST.slice(1).includes(id) || (wheels(pack.sessionTemplates.find(t => t.id === id)!) && id !== FIRST[0])), 'a course nobody approved').toEqual([]); }
    expect(rode, 'an approved class gets to glide').toBeGreaterThan(0);
  });
  it.each((['6-8', '9-12', '13+'] as AgeBand[]).flatMap(band => [1, 2, 3, 4, 5].map(n => [band, n] as const)))('ages %s, %s a week: parents are told the lessons that are taught, week by week (P297)', (band, n) => {
    const pack = packs.skating, plain = rowsOf(term(n), { ages: { b1: band }, kit: kit(ALL_KIT) }), given = approve(pack, plain, 0)!, got = lessons(pack, { ...plain, months: { b1: [given] } }), title = (id: string) => pack.sessionTemplates.find(t => t.id === id)!.title;
    for (let w = 0; w < 4; w++) { const taught = byTime(plain.sessions as S[]).filter(s => { const d = (Date.parse(s.starts_at) - Date.parse(at(0))) / 864e5; return d >= w * 7 - 0.5 && d < w * 7 + 6.5; }).map(s => title(got.get(s.id)!)); expect(taught.length).toBe(n); expect([...new Set(taught)].sort(), `week ${w + 1}`).toEqual([...given.weeks[w].lessons].sort()); }
  });
  it.each([8, 9, 13, 16, 20])('a class that already ran when its course is approved on day %s starts with the kit check, so it is not one week behind what parents read (P266)', d => {
    const pack = packs.skating, plain = rowsOf(term(1), { ages: { b1: '6-8' }, kit: kit(ALL_KIT) }), got = lessons(pack, { ...plain, months: { b1: [approve(pack, plain, d)!] } });
    expect(byTime(plain.sessions as S[]).filter(s => Date.parse(s.starts_at) > Date.parse(at(d, '20:00'))).slice(0, 3).map(s => got.get(s.id))).toEqual([...FIRST]);
  });
  it.each((['6-8', '9-12', '13+'] as AgeBand[]).flatMap(band => [1, 2, 3, 4, 5].map(n => [band, n] as const)))('ages %s, %s a week, approved on day 0 to 6: the classes held before keep the lessons they were shown, and nothing comes too early after them (P297)', (band, n) => {
    const pack = packs.skating, plain = rowsOf(term(n), { ages: { b1: band }, kit: kit(ALL_KIT) }), shown = lessons(pack, plain), rides = (id: string) => wheels(pack.sessionTemplates.find(t => t.id === id)!);
    for (let d = 0; d < 7; d++) { const given = approve(pack, plain, d)!, got = lessons(pack, { ...plain, months: { b1: [given] } }), had: string[] = [], since = Date.parse(at(d, '20:00'));
      for (const s of byTime(plain.sessions as S[])) { const before = Date.parse(s.starts_at) < since, id = got.get(s.id)!; if (before) expect(id, `day ${d}: ${s.starts_at.slice(0, 10)} was held`).toBe(shown.get(s.id)); else { const turn = FIRST.indexOf(id); if (rides(id) || turn >= 0) for (const x of turn < 0 ? FIRST : FIRST.slice(0, turn)) expect(had, `day ${d}: ${id} on ${s.starts_at.slice(0, 10)}`).toContain(x); } had.push(id); }
      expect(FIRST.every(x => had.includes(x)), `day ${d}: gets all three`).toBe(true); }
  });
  it.each((['6-8', '9-12', '13+'] as AgeBand[]).flatMap(band => [1, 2, 3, 4, 5].map(n => [band, n] as const)))('ages %s, %s a week, approved a week or more after the first class: every class held before keeps the lesson it was shown', (band, n) => {
    const pack = packs.skating, wrong: string[] = []; for (const kits of [[], kit(ALL_KIT)]) for (const day of [7, 8, 9, 13, 16, 20, 30, 44, 60]) { const plain = rowsOf(term(n), { ages: { b1: band }, kit: kits }), given = approve(pack, plain, day); if (!given) continue;
      const shown = lessons(pack, plain), got = lessons(pack, { ...plain, months: { b1: [given] } }); for (const s of byTime(plain.sessions as S[])) if (s.starts_at < given.at && got.get(s.id) !== shown.get(s.id)) wrong.push(`day ${day}, ${s.starts_at.slice(0, 10)}: ${shown.get(s.id)} became ${got.get(s.id)}`); }
    expect(wrong.slice(0, 12)).toEqual([]);
  });
  it.each(cases)('ages %s, %s a week: approving the next month changes no lesson', (band, n) => {
    const pack = packs.skating, plain = rowsOf(term(n), { ages: { b1: band }, kit: kit(ALL_KIT) }), one = { ...plain, months: { b1: [approve(pack, plain, 0)!] } }, two = approve(pack, one, 28); if (!two) return;
    expect([...lessons(pack, { ...one, months: { b1: [...one.months.b1, two] } })]).toEqual([...lessons(pack, one)]);
  });
  it('a lesson saved for later that is not its turn yet does not stand, and without mats the class stays in shoes', () => {
    const pack = packs.skating, plain = rowsOf(term(1), { ages: { b1: '9-12' }, kit: kit(ALL_KIT) }), rows = { ...plain, months: { b1: [approve(pack, plain, 0)!] }, taught: { [weekly(7).id]: { pack: 'skating', lesson: 'sk-glide' } } }; expect(lessons(pack, rows).get(weekly(7).id)).not.toBe('sk-glide');
    const shoes = lessons(pack, rowsOf(term(3), { ages: { b1: '9-12' }, kit: [...kit(ALL_KIT.filter(k => k !== 'thick mats')), { batch_id: 'b1', item: 'mats', have: false }] })); for (const id of shoes.values()) expect(pack.sessionTemplates.find(t => t.id === id)!.equipment).not.toContain('skates');
  });
});
describe('the first class of a new coach (13602)', () => {
  it('opens the month, whatever the date', () => { for (const code of ALL_PACK_CODES) for (let w = 0; w < 12; w++) { const s = weekly(w * 7), rows = rowsOf([s, weekly(w * 7 + 7)], { ages: { b1: '6-8' } }), m = monthOffered(packs[code], batchFacts(rows, [code], 'b1', new Date(at(w * 7)))); if (m) expect(m.weeks[0].templateIds, `${code} ${w}`).toContain(planOf(packs[code], classFacts(rows, [code], s), s)!.templateId); } });
});
describe('the page and the class (13611)', () => {
  it('name the same month, for every course, age and number of classes, before kit is named', () => { for (const code of ALL_PACK_CODES) for (const band of [undefined, '3-5', '6-8', '9-12', '13+'] as (AgeBand | undefined)[]) for (const n of [1, 2, 5]) { const page = fourWeeks(packs[code], { ageBand: band }), mine = monthOffered(packs[code], batchFacts(rowsOf(term(n, 4), band ? { ages: { b1: band } } : {}), [code], 'b1', new Date(at(0)))); expect(mine?.weeks.map(w => w.theme), `${code} ${band}`).toEqual(page?.weeks.map(w => w.theme)); } });
});
describe('which week it is (13606, 13607)', () => {
  const rows = rowsOf([weekly(0)], { batches: [{ id: 'b1', name: 'A' }, { id: 'b2', name: 'B' }], first: { b1: at(-60), b2: at(-60) }, months: { b1: [{ at: at(0), weeks: [] }], b2: [{ at: at(21), weeks: [] }] } });
  it('is the class’s own, runs from 1 to 4, and is over after four weeks', () => { expect([0, 7, 14, 21, 27].map(d => courseOf(rows, 'b1', new Date(at(d))))).toEqual([1, 2, 3, 4, 4].map(week => ({ week, block: 0, confirmed: true }))); expect(courseOf(rows, 'b2', new Date(at(22)))).toMatchObject({ week: 1, confirmed: true }); expect(courseOf(rows, 'b1', new Date(at(28)))).toEqual({ week: 1, block: 1, confirmed: false }); });
  it('the next month counts on from there', () => { const two = { ...rows, months: { b1: [{ at: at(0), weeks: [] }, { at: at(36), weeks: [] }] } }; expect(courseOf(two, 'b1', new Date(at(36)))).toEqual({ week: 2, block: 1, confirmed: true }); });
  it('a class without a course has none', () => expect(courseOf(rowsOf([weekly(0)]), 'b1', new Date(at(3)))).toBeNull());
});
describe('kit questions open every lesson (13604)', () => {
  it('for every sport and age, once all is answered with yes', () => { for (const code of ALL_PACK_CODES) { const pack = packs[code]; if (!pack.physical) continue; for (const band of ['3-5', '6-8', '9-12', '13+'] as AgeBand[]) { const kit: NonNullable<FactRows['kit']> = [], f = () => batchFacts(rowsOf([weekly(0)], { ages: { b1: band }, kit }), [code], 'b1', new Date(at(0))); for (let i = 0; i < 12; i++) { const ask = kitToAsk(pack, f()); if (!ask.length) break; kit.push(...ask.map(item => ({ batch_id: 'b1', item, have: true }))); }
    const got = offeredTo(pack, f()).sessionTemplates.map(t => t.id), shut = pack.sessionTemplates.filter(t => t.ageBands.includes(band) && !t.tags?.specialisations?.length && !got.includes(t.id)); expect(shut.map(t => t.id), `${code} ${band}`).toEqual([]); if (code === 'martial_arts' && band !== '3-5') expect(got.length).toBeGreaterThanOrEqual(10); if (code === 'yoga' && ['9-12', '13+'].includes(band)) expect(got).toEqual(expect.arrayContaining(['yo-sun-flow', 'yo-balance'])); } } });
});
describe('what a class name says', () => {
  it.each(['Sat 10-12', 'Evening 4 to 6', 'Morning 6-8', 'Weekend 9-11', 'Mon Wed 4-6', 'Batch 5-7', '4-6', 'Sunday batch 9-11', 'शनिवार 10-12'])('%s is an hour, not an age (13605)', name => expect(agesOfClass({ className: name })).toBeUndefined());
  it.each([['Kids 4-10', '3-5'], ['Drawing 5-8', '3-5'], ['Saturday kids 6-8', '6-8'], ['Evening ages 9-12', '9-12'], ['Little Artists 4-6 yrs', '3-5'], ['Adults Yoga', '13+'], ['Ladies batch', '13+'], ['Std X Science', '13+']])('%s is ages %s', (name, band) => expect(agesOfClass({ className: name })).toBe(band));
  it.each([['Clay', 'craft'], ['Reading club', 'spoken_english'], ['English stories', 'spoken_english'], ['Flexibility', 'dance'], ['Breathing', 'swimming'], ['Science of numbers', 'maths'], ['Freestyle', 'swimming']])('%s of a %s coach stays theirs (13609)', (name, own) => expect(subjectOfClass({ className: name, subjects: [own] }).code).toBe(own));
  it.each([['Chess', 'drawing', 'chess'], ['Boxing', 'football', 'martial_arts'], ['Drama club', 'dance', 'storytelling'], ['Table tennis', 'tennis', 'general'], ['Clay', 'drawing', 'drawing']])('%s of a %s coach is %s', (name, own, code) => expect(subjectOfClass({ className: name, subjects: [own] }).code).toBe(code));
  it('without any subject of the coach, one word is still a hint', () => expect(subjectOfClass({ className: 'Clay', subjects: [] }).code).toBe('drawing'));
});
describe('the style of the coach (13608)', () => {
  it('shares the time of the class out differently, never less warm-up or calm end, and the same lesson', () => {
    const s = weekly(0), plan = (style?: string) => planOf(packs.gymnastics, classFacts(rowsOf([s], { ages: { b1: '6-8' }, ...(style ? { style } : {}) }), ['gymnastics'], s), s)!, of = (p: ReturnType<typeof plan>, kind: string) => p.stages.find(x => x.kind === kind)!.minutes, [plain, playful, structured, exam] = [plan(), plan('playful'), plan('structured'), plan('exam')];
    expect(playful).toEqual(plain); for (const p of [structured, exam]) { expect(p.templateId).toBe(plain.templateId); expect(p.stages.reduce((n, x) => n + x.minutes, 0)).toBe(60); expect(of(p, 'warmup')).toBeGreaterThanOrEqual(of(plain, 'warmup')); expect(of(p, 'close')).toBeGreaterThanOrEqual(of(plain, 'close')); }
    expect(of(structured, 'main')).toBeGreaterThan(of(plain, 'main')); expect(of(exam, 'close')).toBeGreaterThan(of(plain, 'close'));
  });
});
it('thick mats do for every other matter of mats: a class that has them is not asked for mats, and one without any mats is not asked for thick ones', async () => {
  const pack = await loadPack('martial_arts'), ask = (equipment: string[], lacks: string[] = []) => kitToAsk(pack, { ageBand: '9-12', equipment, lacks, week: 0, slot: 0 } as never).filter(e => /mat/.test(e));
  expect(ask(['thick mats'])).toEqual([]); expect(ask([], ['mats'])).toEqual([]); expect(ask([])).toEqual(['mats']); expect(ask(['mats'])).toEqual(['thick mats']);
});
describe('QA-DEF-14018: no lesson before the lessons it builds on', () => {
  const WEEK = [[0], [0, 2], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]], BANDS5 = [undefined, '3-5', '6-8', '9-12', '13+'] as (AgeBand | undefined)[];
  const dates = (n: number, weeks = 8) => Array.from({ length: weeks }, (_, w) => WEEK[n - 1].map(d => weekly(w * 7 + d))).flat();
  const early = (code: string, had: readonly string[], id: string) => (BUILDS_ON[code]?.[id] ?? []).filter(need => !need.some(x => had.includes(x)));
  it('every rule names lessons of its course, for every age of the lesson, and no lesson waits for itself', () => {
    for (const [code, rules] of Object.entries(BUILDS_ON)) { const by = new Map([...packs[code].sessionTemplates, ...packs[code].activities].map(t => [t.id, t])), deep = (id: string, over: string[]): void => { expect(over, `${code}: ${[...over, id]}`).not.toContain(id); for (const x of (rules[id] ?? []).flat()) deep(x, [...over, id]); };
      for (const [id, needs] of Object.entries(rules)) { deep(id, []); for (const need of needs) for (const band of by.get(id)!.ageBands) expect(need.some(x => by.get(x)!.ageBands.includes(band)), `${id} ${band}: ${need}`).toBe(true); } }
  });
  it.each(Object.keys(BUILDS_ON))('%s: any age, kit and 1 to 7 classes a week, approved, not approved, approved late, one class cancelled', code => {
    const pack = packs[code], all = [...new Set([...pack.sessionTemplates.flatMap(t => t.equipment), 'thick mats'])].map(e => e.toLowerCase()), wrong = new Set<string>(); let seen = 0;
    for (const items of [[], ['mats'], all]) for (const band of BANDS5) for (let n = 1; n <= 7; n++) {
      const sessions = dates(n), base = rowsOf(sessions, { kit: items.map(item => ({ batch_id: 'b1', item, have: true })), ...(band ? { ages: { b1: band } } : {}) }), now = approve(pack, base, 0, '09:00'), late = approve(pack, base, 9), off = sessions.map((s, i) => (i === 0 ? { ...s, status: 'cancelled' } : s));
      const ways: [string, FactRows][] = [['not approved', base], ...(now ? [['approved', { ...base, months: { b1: [now] } }], ['first class cancelled', { ...base, sessions: off, months: { b1: [now] } }]] as [string, FactRows][] : []), ...(late ? [['approved late', { ...base, months: { b1: [late] } }], ['approved on day 3', { ...base, months: { b1: [approve(pack, base, 3) ?? late] } }]] as [string, FactRows][] : [])];
      for (const [name, rows] of ways) { const got = lessons(pack, rows), had: string[] = []; for (const s of taughtIn(rows)) { const id = got.get(s.id); if (!id) continue; if (BUILDS_ON[code][id]) seen++; const idea = ideaOf(pack, classFacts(rows, [code], s), 'u1', s.starts_at.slice(0, 10), []); if (idea) for (const need of early(code, had, idea.id)) wrong.add(`idea ${idea.id} before ${need}: ${n} a week, ${name}`); for (const need of early(code, had, id)) wrong.add(`${id} before ${need}: ${n} a week, ages ${band ?? 'unknown'}, ${items.length} kit, ${name}`); had.push(id); } }
      if (now) { const had: string[] = []; for (const week of now.ids) { for (const id of week) for (const need of early(code, [...had, ...week], id)) wrong.add(`parents read ${id} before ${need}: ${n} a week, ages ${band ?? 'unknown'}`); had.push(...week); } }
    }
    expect([...wrong].slice(0, 12)).toEqual([]); expect(seen, 'and they do come').toBeGreaterThan(0);
  });
  it('a lesson that others build on is not kept for the end of the month: with 3 or more classes a week a skating class glides as soon as it has learned to stop (P297)', () => {
    const pack = packs.skating, all = [...new Set([...pack.sessionTemplates.flatMap(t => t.equipment), 'thick mats'])].map(item => ({ batch_id: 'b1', item: item.toLowerCase(), have: true })), late: string[] = [];
    for (const band of ['6-8', '9-12', '13+'] as AgeBand[]) for (let n = 3; n <= 7; n++) { const base = rowsOf(dates(n), { kit: all, ages: { b1: band } }), now = approve(pack, base, 0, '09:00')!, got = lessons(pack, { ...base, months: { b1: [now] } }), had = taughtIn(base).map(s => got.get(s.id)!), stop = had.indexOf('sk-stop'), glide = had.indexOf('sk-glide');
      if (glide < 0 || glide > stop + n) late.push(`${band}, ${n} a week: stop is class ${stop + 1}, gliding class ${glide + 1}: ${had.slice(0, 2 * n).join(' ')}`); }
    expect(late).toEqual([]);
  });
});

describe('QA-DEF-14023: a new class is not taken above beginner in its first month', () => {
  const DAYS = [[0], [0, 2], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]];
  it.each(['badminton', 'basketball', 'dance', 'skating', 'cricket', 'tennis', 'football', 'yoga'])('%s: 9 and over, 1 to 7 classes a week, kit named or not, approved or not', code => {
    const pack = packs[code], hard = new Set(pack.sessionTemplates.filter(t => !t.levels.includes('beginner')).map(t => t.id)), all = [...new Set([...pack.sessionTemplates.flatMap(t => t.equipment), 'thick mats'])].map(e => e.toLowerCase()), wrong = new Set<string>(); let later = 0;
    // One lesson stays by design: dance's own month for 13 and over is written to end with "Make your own dance", after three weeks of steps for it.
    if (code === 'dance') expect(pack.roadmaps.find(r => r.id === 'da-month-3')!.weeks[3].templateIds).toEqual(['da-make-dance']);
    for (const items of [[], all]) for (const band of ['9-12', '13+'] as AgeBand[]) for (let n = 1; n <= 7; n++) {
      const sessions = Array.from({ length: 12 }, (_, w) => DAYS[n - 1].map(d => weekly(w * 7 + d))).flat(), base = rowsOf(sessions, { kit: items.map(item => ({ batch_id: 'b1', item, have: true })), ages: { b1: band } }), now = approve(pack, base, 0, '09:00');
      for (const [name, rows] of code === 'dance' && band === '13+' ? [] : [['not approved', base], ...(now ? [['approved', { ...base, months: { b1: [now] } }]] : [])] as [string, FactRows][]) { const got = lessons(pack, rows); taughtIn(rows).forEach((s, i) => { if (!hard.has(got.get(s.id)!)) return; if (i < 4 * n) wrong.add(`${got.get(s.id)} in week ${Math.floor(i / n) + 1}: ${n} a week, ages ${band}, ${items.length ? 'all kit' : 'no kit named'}, ${name}`); else later++; }); }
      if (now && !(code === 'dance' && band === '13+')) for (const id of now.ids.flat()) if (hard.has(id)) wrong.add(`parents read ${id}: ${n} a week, ages ${band}`);
    }
    expect([...wrong].slice(0, 12)).toEqual([]); if (['badminton', 'basketball', 'dance'].includes(code)) expect(later, 'they come after it').toBeGreaterThan(0);
  });
});
