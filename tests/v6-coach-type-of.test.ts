// Which of the 13 coach types a coach is (V6-R-36; V6-PER-01 to 13): worked out from facts the app already has, never asked, and able to say why. The coach's own correction stands above every guess.
import { describe, expect, it } from 'vitest';
import { COACH_TYPE_IDS, type CoachTypeId } from '../src/curriculum';
import { coachTypeOf, guessOfRows, typeFacts, typeOfRows, whyCoachType, type TypeFacts, type TypeRows } from '../src/v6/coachType/typeOf';
import { growthSteps } from '../src/v6/growth/coachTypeOf';

const at = (day: number, from = '16:00', minutes = 60, batch = 'b1', place = 'Hall') => ({ day, from, minutes, batch, place });
/** An ordinary coach: three afternoons, one class, one place, eight students. */
const facts = (over: Partial<TypeFacts> = {}): TypeFacts => ({ role: 'Owner', daysAway: 0, students: 8, hasCourse: true, week: [at(0), at(2), at(4)], ...over });
const many = (n: number, over: (i: number) => object = () => ({})) => Array.from({ length: n }, (_, i) => ({ ...at(i % 5), ...over(i) }));
const type = (over: Partial<TypeFacts> = {}) => coachTypeOf(facts(over));

const EACH: [CoachTypeId, Partial<TypeFacts>][] = [
  ['independent', {}], ['invited', { role: 'Coach' }], ['existing_timetable', { weekFrom: 'photo' }], ['new_no_students', { students: 0, hasCourse: false }], ['multi_batch', { week: many(4, i => ({ batch: `b${i}` })) }],
  ['home_tutor', { teaches: 'at_home' }], ['part_time', { week: [at(5, '10:00'), at(6, '10:00')] }], ['full_time', { week: many(18) }], ['academy_owner', { staff: true }], ['academy_admin', { role: 'Admin' }],
  ['assistant', { role: 'Assistant' }], ['multi_location', { week: [at(1), at(3, '16:00', 60, 'b1', 'Park')] }], ['returning', { daysAway: 30 }],
];
describe('each of the 13 types', () => {
  it.each(EACH)('%s', (want, over) => { expect(type(over)).toBe(want); });
  it('none is left out', () => { expect(EACH.map(e => e[0]).sort()).toEqual([...COACH_TYPE_IDS].sort()); });
  it('says why: the fact that decided, and what it was', () => {
    expect(EACH.map(([want, over]) => { const { type: is, by, value } = whyCoachType(facts(over)); expect(is).toBe(want); return value === undefined ? by : `${by} ${value}`; }))
      .toEqual(['nothing', 'role Coach', 'weekFrom photo', 'students 0', 'classes 4', 'teaches at_home', 'freeDays 2', 'hours 18', 'staff', 'role Admin', 'role Assistant', 'places 2', 'daysAway 30']);
  });
});
describe('facts that are missing', () => {
  it('nothing known at all: the independent coach', () => { expect(coachTypeOf({ role: 'Owner' })).toBe('independent'); expect(whyCoachType({ role: 'Owner' }).by).toBe('nothing'); });
  it('a new coach before the first class is not yet "no students": that needs a class', () => { expect(type({ week: [], students: 0, hasCourse: false, hasClasses: false })).toBe('independent'); });
  it('a place nobody wrote is not a second place, and small differences in writing are not either', () => expect(type({ week: [at(1), at(3, '16:00', 60, 'b1', ''), at(5, '16:00', 60, 'b1', ' hall ')] })).toBe('independent'));
  it('no record of a last visit is not a break', () => expect(type({ daysAway: null })).toBe('independent'));
});
describe('the role comes first', () => {
  it.each([['Coach', 'invited'], ['Admin', 'academy_admin'], ['Assistant', 'assistant']] as const)('%s of somebody else’s academy is %s, whatever the rest says', (role, want) => {
    for (const daysAway of [0, 90]) for (const students of [0, 30]) expect(type({ role, daysAway, students, corrected: 'home_tutor', staff: true, teaches: 'at_home', weekFrom: 'photo', week: many(30, i => ({ batch: `b${i}`, place: `p${i}` })) })).toBe(want);
  });
});
describe('the coach’s own correction stands above every guess', () => {
  it.each(['independent', 'home_tutor', 'part_time', 'academy_owner'] as const)('%s', corrected => {
    for (const over of [{ students: 0 }, { staff: true }, { teaches: 'at_home' }, { weekFrom: 'photo' }, { week: many(30, i => ({ batch: `b${i}`, place: `p${i}` })) }, { week: [at(5)] }] as Partial<TypeFacts>[]) { expect(type({ ...over, corrected })).toBe(corrected); expect(whyCoachType(facts({ ...over, corrected })).by).toBe('corrected'); }
  });
  it('a long break is not a guess about the coach: the welcome back comes first', () => expect(type({ corrected: 'home_tutor', daysAway: 45 })).toBe('returning'));
  it('"invited" cannot be a correction in the coach’s own academy', () => expect(type({ corrected: 'academy_coach' })).toBe('independent'));
});
describe('the borders between types', () => {
  it('29 days away is a coach like any other, 30 is a return', () => { expect(type({ daysAway: 29 })).toBe('independent'); expect(type({ daysAway: 30 })).toBe('returning'); });
  it('others teaching in the academy beats the shape of the week', () => expect(type({ staff: true, week: many(30, i => ({ batch: `b${i}`, place: `p${i}` })) })).toBe('academy_owner'));
  it('three classes are not many, four are', () => { expect(type({ week: many(3, i => ({ batch: `b${i}` })) })).toBe('independent'); expect(type({ week: many(4, i => ({ batch: `b${i}` })) })).toBe('multi_batch'); });
  it('17 hours are not a full week, 18 are; hours count, not classes', () => { expect(type({ week: many(17) })).toBe('independent'); expect(type({ week: many(18) })).toBe('full_time'); expect(type({ week: many(9, () => ({ minutes: 120 })) })).toBe('full_time'); });
  it('a full week with many classes is full-time; two places beat both', () => { expect(type({ week: many(20, i => ({ batch: `b${i}` })) })).toBe('full_time'); expect(type({ week: many(20, i => ({ batch: `b${i}`, place: i % 2 ? 'Hall' : 'Park' })) })).toBe('multi_location'); });
  it('part-time: weekends or evenings from 5 PM, on three days at most', () => {
    expect(type({ week: [at(0, '18:30'), at(2, '19:00')] })).toBe('part_time'); expect(type({ week: [at(0, '17:00'), at(5, '09:00'), at(6, '09:00')] })).toBe('part_time');
    expect(type({ week: [at(0, '16:59'), at(5)] })).toBe('independent'); expect(type({ week: [0, 1, 2, 3].map(d => at(d, '18:00')) })).toBe('independent');
  });
  it('teaching at home says more than which evenings, less than two places or a full week', () => {
    expect(type({ teaches: 'at_home', week: [at(0, '18:30')] })).toBe('home_tutor'); expect(type({ teaches: 'learner_home' })).toBe('home_tutor'); expect(type({ teaches: 'studio' })).toBe('independent'); expect(type({ teaches: 'online' })).toBe('independent');
    expect(type({ teaches: 'at_home', week: many(18) })).toBe('full_time'); expect(type({ teaches: 'at_home', week: [at(1), at(3, '16:00', 60, 'b1', 'Park')] })).toBe('multi_location');
    // Who visits children at home always has several places (P297 on #830).
    expect(type({ teaches: 'learner_home', week: [at(1), at(3, '16:00', 60, 'b1', 'Park')] })).toBe('home_tutor');
  });
  it('a week whose places are a home is a home tutor’s, as setup takes it down (QA-DEF-14424)', () => {
    const places = (...all: string[]) => type({ weekFrom: 'text', week: all.map((p, i) => at(i, '16:00', 60, 'b1', p)) });
    for (const p of ['my home', 'My home', 'At home', 'at my home', 'Home', 'my house', 'Student’s home', "Kabir's home", 'My home, Indiranagar', 'mere ghar', 'मेरे घर', 'घर पर', 'আমার বাড়ি', 'என் வீடு', 'నా ఇల్లు', 'ನನ್ನ ಮನೆ', 'എന്റെ വീട്', 'મારા ઘરે', 'ਮੇਰੇ ਘਰ', 'میرے گھر']) expect(places(p, p), p).toBe('home_tutor');
    expect(whyCoachType(facts({ week: [at(1, '16:00', 60, 'b1', 'my home')] }))).toEqual({ type: 'home_tutor', by: 'atHome', value: 1 });
    expect(places("Kabir's home", "Mira's home")).toBe('home_tutor'); expect(places('my home', '')).toBe('home_tutor'); // who visits children has several homes
    for (const p of ['Homestead Hall', 'Children’s Home', 'Old age home', 'Opera House', 'Club house', 'Home Science College', 'Hall']) expect(places(p, p), p).toBe('existing_timetable');
    expect(places('my home', 'Lake Park')).toBe('multi_location'); expect(type({ week: many(18, () => ({ place: 'my home' })) })).toBe('full_time'); expect(type({ teaches: 'studio', week: [at(1, '16:00', 60, 'b1', 'my home')] })).toBe('independent');
    expect(type({ corrected: 'independent', week: [at(1, '16:00', 60, 'b1', 'my home')] })).toBe('independent');
  });
  it('two rooms at one venue are one place; a room alone is no venue (P297 on #830)', () => {
    const two = (a: string, b: string) => type({ week: [at(1, '16:00', 60, 'b1', a), at(3, '16:00', 60, 'b1', b)] });
    expect(two('Room 1, City Hall', 'Room 2, City Hall')).toBe('independent'); expect(two('City Hall, Room 1', 'City Hall')).toBe('independent'); expect(two('Room 1', 'Room 2')).toBe('independent'); expect(two('Room 1', 'City Hall')).toBe('independent');
    expect(two('Room 1, City Hall', 'Room 1, Lake Club')).toBe('multi_location'); expect(two('Lake Park', 'City Hall')).toBe('multi_location');
  });
  it('no students: before a course is set the coach is new; after it the week may say more (V6 shows a weekend coach there)', () => {
    const weekend = [at(5), at(6)]; expect(type({ students: 0, hasCourse: false, week: weekend })).toBe('new_no_students'); expect(type({ students: 0, week: weekend })).toBe('part_time'); expect(type({ students: 0 })).toBe('new_no_students'); expect(type({ students: 1, hasCourse: false })).toBe('independent');
  });
  it('a timetable brought in by photo or text is told before "new", and after a more telling week', () => {
    for (const weekFrom of ['photo', 'text'] as const) expect(type({ weekFrom, students: 0, hasCourse: false })).toBe('existing_timetable'); for (const weekFrom of ['voice', 'manual'] as const) expect(type({ weekFrom })).toBe('independent');
    expect(type({ weekFrom: 'photo', week: many(4, i => ({ batch: `b${i}` })) })).toBe('multi_batch');
  });
});
describe('the facts, from what Today reads', () => {
  const NOW = new Date('2026-12-23T04:30:00Z'); // Wednesday, 10:00 in India
  const s = (id: string, date: string, from: string, to: string, over: object = {}) => ({ id, batch_id: 'b1', starts_at: new Date(`${date}T${from}:00+05:30`).toISOString(), ends_at: new Date(`${date}T${to}:00+05:30`).toISOString(), status: 'scheduled', room: '', ...over });
  const rows = (over: Partial<TypeRows> = {}): TypeRows => ({ timezone: 'Asia/Kolkata', batches: [{ id: 'b1' }], sessions: [], studentCount: 3, courseSince: null, ...over });
  it('a weekly class counts once, on its own day and hour, however many dates it has', () => {
    const f = typeFacts(rows({ sessions: [s('1', '2026-12-26', '10:00', '11:30', { room: 'Park' }), s('2', '2027-01-02', '10:00', '11:30', { room: 'Park' }), s('3', '2026-12-19', '10:00', '11:30')] as TypeRows['sessions'] }), 'Owner', 0, NOW);
    expect(f.week).toEqual([{ day: 5, from: '10:00', minutes: 90, batch: 'b1', place: 'Park' }]);
  });
  it('cancelled dates, past dates and archived classes do not count; one cancelled week does not hide a weekly class', () => {
    const list = [s('1', '2026-12-24', '16:00', '17:00', { status: 'cancelled' }), s('2', '2026-12-31', '16:00', '17:00'), s('3', '2026-12-25', '16:00', '17:00', { status: 'cancelled' }), s('4', '2026-12-26', '16:00', '17:00', { batch_id: 'gone' })] as TypeRows['sessions'];
    expect(typeFacts(rows({ sessions: list }), 'Owner', 0, NOW).week).toEqual([{ day: 3, from: '16:00', minutes: 60, batch: 'b1', place: '' }]);
  });
  it('one week is counted, the fuller of the next two: a change of time does not double it (P297 on #830)', () => {
    const early = ['23', '24', '25'].map((d, i) => s(`a${i}`, `2026-12-${d}`, '16:00', '19:00')), late = ['30', '31'].map((d, i) => s(`c${i}`, `2026-12-${d}`, '16:30', '19:30')).concat(s('c2', '2027-01-01', '16:30', '19:30'));
    const f = typeFacts(rows({ sessions: [...early, ...late] as TypeRows['sessions'] }), 'Owner', 0, NOW); expect(f.week!.reduce((n, c) => n + c.minutes, 0)).toBe(9 * 60); expect(coachTypeOf(f)).toBe('independent');
    const weekend = [s('1', '2026-12-26', '10:00', '11:00'), s('2', '2026-12-27', '10:00', '11:00'), s('3', '2027-01-04', '16:00', '17:00')] as TypeRows['sessions']; expect(coachTypeOf(typeFacts(rows({ sessions: weekend }), 'Owner', 0, NOW))).toBe('part_time');
  });
  it('the coach’s own record was not read: no type at all, so no guess stands in for their correction; staff need no record', () => {
    expect(typeOfRows(rows({ staff: true }), 'Owner', 0, NOW)).toBeNull(); expect(typeOfRows(rows({ staff: true, about: {} }), 'Owner', 0, NOW)).toBe('academy_owner'); expect(typeOfRows(rows(), 'Coach', 0, NOW)).toBe('invited');
  });
  it('for Settings: what the app would say without the correction and without a break', () => {
    const r = rows({ about: { corrected: 'academy_owner', teaches: 'at_home' }, courseSince: '2026-12-20T00:00:00Z' }); expect(typeOfRows(r, 'Owner', 90, NOW)).toBe('returning'); expect(guessOfRows(r, NOW)).toBe('home_tutor'); expect(guessOfRows(rows(), NOW)).toBeNull();
  });
  it('what was not read stays unknown', () => { const f = typeFacts(rows({ studentCount: 0, batches: [] }), 'Owner', null, NOW); expect(coachTypeOf(f)).toBe('independent'); expect(f.staff).toBeUndefined(); });
  it('takes over what the coach said and who else teaches', () => expect(typeFacts(rows({ about: { corrected: 'part_time', teaches: 'at_home', weekFrom: 'photo' }, staff: true, courseSince: '2026-12-20T00:00:00Z' }), 'Owner', 3, NOW)).toMatchObject({ corrected: 'part_time', teaches: 'at_home', weekFrom: 'photo', staff: true, hasCourse: true, hasClasses: true, daysAway: 3, students: 3 }));
});
describe('steps to grow that fit the week (QA-DEF-13438)', () => {
  it('no weekend batch for a coach who teaches at the weekend; the other two stay', () => {
    expect(growthSteps(facts().week!)).toEqual(['growth.weekend-batch', 'growth.skills-workshop', 'growth.trial-session']); expect(growthSteps([at(5)])).toEqual(['growth.skills-workshop', 'growth.trial-session']); expect(growthSteps([at(6)])).not.toContain('growth.weekend-batch');
  });
});
