// V6-R-20 to 23, V6-R-26, V6-FIX-09, OD-7: the week, one class and its actions. Fictional data.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { cancelWords, moveWords, restoreWords } from '../src/v6/classes/service';
import { actionsFor, reviewedBy, namesForGroup, clashAt, classFor, classesOf, mayStart, weekOf, type ClassRows } from '../src/v6/classes/model';
import { atOnce } from '../src/v6/record/check/around';

const at = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`).toISOString();
const s = (id: string, date: string, from = '16:00', to = '17:00', more = {}) => ({ id, batch_id: 'b1', starts_at: at(date, from), ends_at: at(date, to), room: 'Hall, Indiranagar', status: 'scheduled' as const, attendance_revision: 0, ...more });
const rows = (sessions: ClassRows['sessions'], more: Partial<ClassRows> = {}): ClassRows => ({ timezone: 'Asia/Kolkata', sessions, runs: [], pauses: [], courses: [], style: 'playful', theirs: [],
  batches: [{ id: 'b1', name: 'Beginners', room: '', monthly_fee_paise: 0, archived_at: null }, { id: 'old', name: 'Old', room: '', monthly_fee_paise: 0, archived_at: '2026-01-01' }],
  students: [{ id: 'k1', name: 'Aarav', age_years: 6, archived_at: null }, { id: 'k2', name: 'Mira S', age_years: 6, archived_at: null }],
  enrolments: [{ id: 'e1', student_id: 'k1', batch_id: 'b1', starts_on: '2026-01-01', ends_on: null }, { id: 'e2', student_id: 'k2', batch_id: 'b1', starts_on: '2026-01-01', ends_on: '2026-12-22' }], ...more } as ClassRows);
const wed = new Date(at('2026-12-23', '13:50'));

describe('the week', () => {
  it('is Monday to Sunday around today, with each class under its own day in the academy time', () => {
    const w = weekOf(rows([s('mon', '2026-12-21'), s('wed', '2026-12-23'), s('late', '2026-12-23', '23:30', '23:59'), s('next', '2026-12-30')]), wed);
    expect(w.today).toBe('Wed'); expect(w.days.map(d => d.number)).toEqual(['21', '22', '23', '24', '25', '26', '27']);
    expect(w.days.map(d => d.classes.map(c => c.id))).toEqual([['mon'], [], ['wed', 'late'], [], [], [], []]); expect(w.sessions).toBe(3);
  });
  it('writes hours one way, takes the first part of the place and counts only children enrolled that day', () => {
    const [a, b] = classesOf(rows([s('mon', '2026-12-21', '16:30', '17:30'), s('wed', '2026-12-23')]), wed);
    expect([a.hours, a.place, a.students.length]).toEqual(['4:30 – 5:30 PM', 'Hall', 2]); expect(b.students.map(k => k.name)).toEqual(['Aarav']);
  });
  it('a cancelled class stays listed and is not counted; an archived class is not shown', () => {
    const w = weekOf(rows([s('x', '2026-12-23', '16:00', '17:00', { status: 'cancelled' }), s('y', '2026-12-23', '18:00', '19:00', { batch_id: 'old' })]), wed);
    expect(w.sessions).toBe(0); expect(w.days[2].classes.map(c => c.id)).toEqual(['x']);
  });
  it('V6-R-23: a weekly class added on a day already gone by is listed on that day, marked as next week', () => {
    const w = weekOf(rows([s('tue', '2026-12-29')]), wed);
    expect(w.days[1]).toMatchObject({ id: 'Tue', nextWeek: true }); expect(w.days[1].classes[0].id).toBe('tue'); expect(w.sessions).toBe(0);
    expect(weekOf(rows([s('thu', '2026-12-31')]), wed).days[3].classes).toEqual([]); // still to come this week: a free day
  });
});
describe('one class', () => {
  it('is the one asked for, or the next that has not started', () => {
    const r = rows([s('mon', '2026-12-21'), s('off', '2026-12-23', '14:00', '15:00', { status: 'cancelled' }), s('wed', '2026-12-23'), s('fri', '2026-12-25')]);
    expect(classFor(r, wed, 'mon')?.id).toBe('mon'); expect(classFor(r, wed)?.id).toBe('wed'); expect(classFor(r, wed, 'gone')).toBeNull(); expect(classFor(rows([]), wed)).toBeNull();
    expect(classFor({ ...r, runs: [{ session_id: 'wed', started_at: at('2026-12-23', '13:45'), ended_at: null }] }, wed)?.id).toBe('fri');
  });
  const only = (more: object, r: Partial<ClassRows> = {}, date = '2026-12-23') => classesOf(rows([s('c', date, '16:00', '17:00', more)], r), wed)[0];
  it('V6-R-22: the four actions, in order', () => { expect(actionsFor(only({}), true)).toEqual(['feedback', 'broadcast', 'cancel', 'move']); });
  it('OD-7: a class that is over, started or marked cannot be cancelled or moved', () => {
    expect(actionsFor(only({}, {}, '2026-12-21'), true)).toEqual(['feedback', 'broadcast']);
    expect(actionsFor(only({ attendance_revision: 1 }), true)).toEqual(['feedback', 'broadcast']);
    expect(actionsFor(only({}, { runs: [{ session_id: 'c', started_at: at('2026-12-23', '13:45'), ended_at: null }] }), true)).toEqual(['feedback', 'broadcast']);
  });
  it('once its start time has passed it is not cancelled, moved or announced: families are told only about classes to come', () => {
    const late = (more: object) => classesOf(rows([s('c', '2026-12-23', '13:30', '14:30', more)]), wed)[0];
    expect(actionsFor(late({}), true)).toEqual(['feedback', 'broadcast']); expect(actionsFor(late({ status: 'cancelled', notice_state: 'not_sent' }), true)).not.toContain('tell');
  });
  it('a staff coach is not offered what the database refuses', () => { expect(actionsFor(only({}), false)).toEqual(['feedback', 'broadcast']); });
  it('a cancelled class can be put back, and families told while they are not', () => {
    expect(actionsFor(only({ status: 'cancelled', notice_state: 'not_sent' }), true)).toEqual(['tell', 'broadcast', 'restore']);
    expect(actionsFor(only({ status: 'cancelled', notice_state: 'sent' }), true)).toEqual(['broadcast', 'restore']);
    expect(actionsFor(only({ notice_state: 'not_sent' }), true)[0]).toBe('tell'); // moved
  });
  it('finds a clash with another class, never with itself or a cancelled one', () => {
    const all = classesOf(rows([s('a', '2026-12-23'), s('b', '2026-12-25'), s('c', '2026-12-26', '16:00', '17:00', { status: 'cancelled' })]), wed);
    expect(clashAt(all, 'a', at('2026-12-25', '16:30'), at('2026-12-25', '17:30'))?.id).toBe('b');
    expect(clashAt(all, 'a', at('2026-12-25', '17:00'), at('2026-12-25', '18:00'))).toBeNull(); expect(clashAt(all, 'a', at('2026-12-26', '16:00'), at('2026-12-26', '17:00'))).toBeNull(); expect(clashAt(all, 'a', at('2026-12-23', '16:30'), at('2026-12-23', '17:30'))).toBeNull();
  });
  it('V6-R-26: a child named in a group message is noticed', () => {
    const kids = [{ name: 'Aarav' }, { name: 'Mira S' }];
    expect(namesForGroup('Well done AARAV!', kids).certain).toBe(true); expect(namesForGroup('Mira was great', kids).certain).toBe(true);
    // Not refused and not sent: the coach is asked (V6-R-27, P125 on QA-DEF-13580).
    expect(namesForGroup('Bring water. Aaravind hall is closed.', kids)).toEqual({ certain: false, ask: ['Aaravind'] }); expect(namesForGroup('Bring water.', kids)).toEqual({ certain: false, ask: [] });
  });
  it('V6-R-26: a class name with a child in it never goes to families', () => {
    const named = { batches: rows([]).batches.map(b => ({ ...b, name: 'Mira and Kabir' })), students: [{ id: 'k', academy_id: 'a', name: 'Kabir', archived_at: null }] as unknown as ClassRows['students'] };
    const c = only({}, named), later = new Date(wed.getTime() - 86_400_000);
    for (const words of [cancelWords(c, 'Hall is closed', 'Asia/Kolkata', later), moveWords(c, at('2026-12-25', '16:00'), 'Asia/Kolkata', later), restoreWords(c, 'Asia/Kolkata', later)]) { expect(words).toMatch(/^Class update: your class /); expect(words).not.toMatch(/Mira|Kabir/); }
    expect(c.name).toBe('Mira and Kabir'); expect(cancelWords(only({}), '', 'Asia/Kolkata', later)).not.toContain('your class');
  });
});
it('a class asked for by id that is not here is null, never another class (review of #771)', () => {
  const at = (h: number) => new Date(Date.parse('2026-12-21T10:30:00Z') + h * 3_600_000).toISOString(), row = (id: string, h: number) => ({ id, batch_id: 'b1', starts_at: at(h), ends_at: at(h + 1), room: '', status: 'scheduled' as const, attendance_revision: 0 });
  const rows = { timezone: 'Asia/Kolkata', batches: [{ id: 'b1', name: 'Beginners', room: '', archived_at: null }], sessions: [row('s1', 0), row('s2', 48)], students: [], enrolments: [], pauses: [], runs: [], courses: [], style: 'playful' } as unknown as Parameters<typeof classFor>[0], now = new Date(at(-1));
  expect(classFor(rows, now, 's2')?.id).toBe('s2'); expect(classFor(rows, now)?.id).toBe('s1'); expect(classFor(rows, now, 'gone')).toBeNull();
});

describe('whose review Provide feedback opens (V6.6-CHG-51)', () => {
  const of = (id: string, more: Partial<ClassRows> = {}) => { const all = classesOf(rows([s('w1', '2026-12-14'), s('off', '2026-12-21', '16:00', '17:00', { status: 'cancelled' }), s('now', '2026-12-23', '13:00', '14:00'), s('fri', '2026-12-25')], more), wed); return reviewedBy(all, all.find(c => c.id === id)!)?.id ?? null; };
  it('a class that has begun: its own', () => { expect(of('w1')).toBe('w1'); expect(of('now')).toBe('now'); });
  it('one that has not: the last one that is over, never a cancelled one, never one that still runs', () => { expect(of('fri')).toBe('w1'); expect(of('fri', { runs: [{ session_id: 'now', started_at: at('2026-12-23', '13:00'), ended_at: at('2026-12-23', '13:40') }] as never })).toBe('now'); });
  it('one the coach started before its time: its own', () => { expect(of('fri', { runs: [{ session_id: 'fri', started_at: at('2026-12-23', '13:45'), ended_at: null }] as never })).toBe('fri'); });
  it('none yet: null', () => { const all = classesOf(rows([s('fri', '2026-12-25')]), wed); expect(reviewedBy(all, all[0])).toBeNull(); });
});
describe('a class the coach started before its time has begun (QA-DEF-15070)', () => {
  const run = (ended: string | null = null) => ({ runs: [{ session_id: 'early', started_at: at('2026-12-23', '13:40'), ended_at: ended }] as never }), read = (more: Partial<ClassRows>, set = {}) => classesOf(rows([s('was', '2026-12-21'), s('early', '2026-12-23', '14:00', '15:00', set)], more), wed);
  it('a recording belongs to it, while it runs and once it was ended early', () => {
    expect(read(run())[1]).toMatchObject({ begun: true, running: true, over: false }); expect(atOnce(read(run()), wed, 'Asia/Kolkata')?.id).toBe('early'); expect(atOnce(read(run(at('2026-12-23', '13:49'))), wed, 'Asia/Kolkata')?.id).toBe('early');
  });
  it('not started by hand, the timetable says it', () => { expect(read({})[1].begun).toBe(false); expect(atOnce(read({}), wed, 'Asia/Kolkata')).toBeNull(); });
  it('a cancelled one has not begun by that: its families can still be told', () => { const c = read(run(), { status: 'cancelled', notice_state: 'not_sent' })[1]; expect(c.begun).toBe(false); expect(actionsFor(c, true)).toContain('tell'); });
});
it('a class may be started from 30 minutes before its time, as the database says', () => {
  const [c] = classesOf(rows([s('mon', '2026-12-21')]), wed); expect(mayStart(c, Date.parse(at('2026-12-21', '15:29')))).toBe(false); expect(mayStart(c, Date.parse(at('2026-12-21', '15:30')))).toBe(true); expect(mayStart(c, Date.parse(at('2026-12-21', '18:00')))).toBe(true);
});
