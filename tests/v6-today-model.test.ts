// V6-SCR-15: everything Today says is computed from the coach's own rows (V6-FIX-11: nothing is a sample value).
import { describe, expect, test } from 'vitest';
import { buildToday, classTime, countdown, ended, secondLine, type TodayRows } from '../src/v6/today/model';

const IN = 'Asia/Kolkata';
/** An instant from India wall time. */
const at = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`).toISOString();
const session = (id: string, date: string, from = '16:00', to = '17:00', extra: Record<string, unknown> = {}) =>
  ({ id, batch_id: 'b1', starts_at: at(date, from), ends_at: at(date, to), status: 'scheduled' as const, ...extra });
const rows = (over: Partial<TodayRows> = {}): TodayRows => ({
  timezone: IN, batches: [{ id: 'b1', name: 'Beginners' }], sessions: [], studentCount: 2, studentNames: ['Aarav', 'Mira'], batchStudents: { b1: 2 },
  courseSince: null, runs: [], drafts: [], draftKids: {}, everyone: [], lastFeedbackAt: null, lastSeenAt: null, marks: {}, present: {}, teach: { timezone: IN, batches: [], students: [], enrolments: [], sessions: [] }, ...over });
const build = (over: Partial<TodayRows>, date: string, time: string) => buildToday(rows(over), new Date(at(date, time)));
// 21 Dec 2026 is a Monday.

describe('next class', () => {
  test('is the soonest scheduled class, on whatever day it falls (not always Monday)', () => {
    const v = build({ sessions: [session('late', '2026-12-28'), session('soon', '2026-12-24', '09:30', '10:30'), session('off', '2026-12-23', '16:00', '17:00', { status: 'cancelled' })] }, '2026-12-23', '10:00');
    expect(v.next).toMatchObject({ sessionId: 'soon', label: 'Thu, 9:30 – 10:30 AM', students: 2, batchName: 'Beginners' });
  });
  test('classes of an archived batch are not offered', () => expect(build({ batches: [], sessions: [session('x', '2026-12-24')] }, '2026-12-23', '10:00').next).toBeNull());
  test.each([['16:00', '17:00', '4 – 5 PM'], ['16:30', '17:30', '4:30 – 5:30 PM'], ['11:00', '12:00', '11 AM – 12 PM'], ['23:00', '23:45', '11 – 11:45 PM']])('%s to %s reads %s', (from, to, words) =>
    expect(classTime(at('2026-12-23', from), at('2026-12-23', to), IN)).toBe(words));
});

describe('timer words', () => {
  test.each([[(2 * 3600 + 9 * 60 + 59) * 1000, '2 h 10 m'], [2 * 3600_000, '2 h 00 m'], [59_000, '0 h 01 m'], [3600_000 - 1000, '1 h 00 m'], [0, '0 h 00 m'], [-5000, '0 h 00 m']] as const)('%s ms with reduced motion', (ms, words) => expect(countdown(ms, true)).toBe(words));
  test.each([[(2 * 3600 + 9 * 60 + 59) * 1000, '2 h 09 m 59 s'], [59_000, '0 h 00 m 59 s'], [50 * 3600_000, '50 h 00 m 00 s'], [-5000, '0 h 00 m 00 s'], [999, '0 h 00 m 01 s']] as const)('%s ms', (ms, words) => expect(countdown(ms)).toBe(words));
});

describe('a class just ended, with its review (V6.6-CHG-44)', () => {
  const over = { sessions: [session('s', '2026-12-23')] }, told = { ...over, lastFeedbackAt: at('2026-12-23', '17:05') }, on = (r: Partial<TodayRows>, time: string, reviewed?: string[]) => buildToday(rows(r), new Date(at('2026-12-23', time)), reviewed && new Set(reviewed));
  test('stays for two hours, until it is reviewed and the parents were told', () => {
    expect(on(over, '17:10', []).stage).toBe(9); expect(on(over, '17:10', ['s']).stage).toBe(9); expect(on(told, '17:10', []).stage).toBe(9); expect(on(told, '17:10', ['other']).stage).toBe(9);
    expect(on(told, '17:10', ['s']).stage).not.toBe(9); expect(on(over, '19:10', []).stage).not.toBe(9);
  });
  test('told and only not reviewed, it gives way to messages that wait for approval, and comes back after them (P355)', () => {
    const waits = { drafts: [{ draftId: 'd', batchId: 'b1', items: [{ id: 'i', studentId: null, name: null, text: 'Mira was brave.', scope: 'student' as const, sendable: false }] }] };
    expect(on({ ...told, ...waits }, '17:20', []).stage).toBe(10); expect(on(told, '17:20', []).stage).toBe(9);
    expect(on({ ...over, ...waits }, '17:20', []).stage).toBe(9); // nobody was told yet: the class itself comes first, as before
  });
  test('a message to another class does not count as telling the parents of this one', () => {
    const two = { batches: [{ id: 'b1', name: 'A' }, { id: 'b2', name: 'B' }], batchStudents: { b1: 2, b2: 2 }, sessions: [session('a', '2026-12-23'), session('b', '2026-12-23', '17:00', '18:00', { batch_id: 'b2' })], lastFeedbackAt: at('2026-12-23', '18:05'), feedbackBy: { b1: at('2026-12-23', '18:05') } };
    expect(on(two, '18:10', ['a', 'b'])).toMatchObject({ stage: 9, ended: { id: 'b' } }); expect(on({ ...two, feedbackBy: { b2: at('2026-12-23', '18:05') } }, '18:10', ['a', 'b']).stage).not.toBe(9);
  });
  test('a class that was started and never ended is over at its end, as Classes says it (V6-GAP-24): it is offered for review and does not hide the next one', () => {
    const open = { runs: [{ session_id: 's', started_at: at('2026-12-23', '16:00'), ended_at: null }], ...over }; expect(on(open, '16:59', [])).toMatchObject({ stage: 8 }); expect(on(open, '17:05', [])).toMatchObject({ stage: 9, live: null });
    expect(on({ ...open, sessions: [...over.sessions, session('t', '2026-12-23', '17:00', '18:00')] }, '17:05').live?.sessionId).toBe('t');
  });
  test('where nothing is known about reviews it ends with the first feedback, as before', () => { expect(on(over, '17:10').stage).toBe(9); expect(on(told, '17:10').stage).not.toBe(9); });
  test('says whether a class ended lately, so that its review is asked about, and not on any other day', () => { expect(on(told, '17:10').lately).toBe(true); expect(on(over, '16:30').lately).toBe(false); expect(on(over, '19:10').lately).toBe(false); });
});
describe('a running class and one just ended', () => {
  test('inside its hours it is running, with the minutes left and marks', () => {
    const v = build({ sessions: [session('s', '2026-12-23')] }, '2026-12-23', '16:20');
    expect(v.stage).toBe(8);
    expect(v.live).toMatchObject({ sessionId: 's', batchName: 'Beginners', minutesLeft: 40, hours: '4:00 – 5:00 PM', now: '4:20 PM', students: 2 });
  });
  test('the coach ending it early makes it just ended', () => {
    const v = build({ sessions: [session('s', '2026-12-23')], runs: [{ session_id: 's', started_at: at('2026-12-23', '16:00'), ended_at: at('2026-12-23', '16:40') }] }, '2026-12-23', '16:45');
    expect(v.stage).toBe(9);
    expect(v.live).toBeNull();
  });
  test('a class started early is running before its hour', () =>
    expect(build({ sessions: [session('s', '2026-12-23')], runs: [{ session_id: 's', started_at: at('2026-12-23', '15:50'), ended_at: null }] }, '2026-12-23', '15:55').stage).toBe(8));
  test('a class left open since yesterday is not still running', () =>
    expect(build({ sessions: [session('s', '2026-12-22')], runs: [{ session_id: 's', started_at: at('2026-12-22', '16:00'), ended_at: null }] }, '2026-12-23', '10:00').stage).not.toBe(8));
  test.each([['18:59', 9], ['19:01', 5]])('it stays "just ended" for two hours (%s gives stage %s)', (time, stage) =>
    expect(build({ sessions: [session('s', '2026-12-23')] }, '2026-12-23', time).stage).toBe(stage));
  test('once feedback is written after it, Today moves on', () =>
    expect(build({ sessions: [session('s', '2026-12-23')], lastFeedbackAt: at('2026-12-23', '17:05') }, '2026-12-23', '17:10').stage).toBe(5));
  test('a cancelled class is neither running nor ended', () =>
    expect(build({ sessions: [session('s', '2026-12-23', '16:00', '17:00', { status: 'cancelled' })] }, '2026-12-23', '16:30').stage).toBe(5));
});

test('attendance is said to be saved only when it was', () => {
  const sessions = [session('s', '2026-12-23')];
  expect(build({ sessions }, '2026-12-23', '17:10').attendanceSaved).toBe(false);
  expect(build({ sessions, marks: { s: 2 }, present: { s: 2 } }, '2026-12-23', '17:10')).toMatchObject({ attendanceSaved: true, ended: { id: 's' } });
});

describe('weekly rhythm (V6-R-18: celebrates, never shames)', () => {
  const taught = ['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-22'].map((d, i) => session(`t${i}`, d, '16:00', '17:00', { attendance_revision: 1 }));
  const later = [session('thu', '2026-12-24'), session('sat', '2026-12-26')];
  test('counts weeks in a row, this week’s classes done of planned, and marks the days', () => {
    const v = build({ sessions: [...taught, ...later] }, '2026-12-23', '10:00');
    expect(v.rhythm).toEqual({ weeks: 4, done: 2, planned: 4, days: ['done', 'done', 'none', 'due', 'none', 'due', 'none'] });
  });
  test('a week not yet taught does not break the run', () =>
    expect(build({ sessions: [...taught.slice(0, 3), ...later] }, '2026-12-21', '08:00').rhythm.weeks).toBe(3));
  test('a missed week starts the count again, silently', () =>
    expect(build({ sessions: [taught[0], taught[3]] }, '2026-12-23', '10:00').rhythm.weeks).toBe(1));
});

describe('a class in the timetable is no class taught (QA-DEF-13618)', () => {
  const planned = ['2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21'].map((d, i) => session(`p${i}`, d)), away = { sessions: planned, lastSeenAt: at('2026-11-12', '09:00') };
  test('back after 40 days: no weeks in a row, and nothing of this week counted as done', () => expect(build(away, '2026-12-22', '10:00').rhythm).toMatchObject({ weeks: 0, done: 0, planned: 1 }));
  test.each([[at('2026-11-12', '09:00'), 12], [at('2026-12-10', '09:00'), 11]])('a class of today that only stands in the timetable does not take the place of the welcome back (V6-R-19), last visit %s', (lastSeenAt, stage) => {
    const ended = { sessions: planned, lastSeenAt }; expect(build(ended, '2026-12-21', '17:30').stage).toBe(stage); expect(build(ended, '2026-12-21', '16:30').stage).toBe(8);
    expect(build({ ...ended, marks: { p6: 2 } }, '2026-12-21', '17:30').stage).toBe(9); expect(build({ ...ended, lastSeenAt: at('2026-12-20', '09:00') }, '2026-12-21', '17:30').stage).toBe(9);
  });
  test('once they are back, the classes of the days away still do not count; those after the return do (QA-DEF-13619)', () => {
    const back = { sessions: [session('m', '2026-12-21'), session('t', '2026-12-22'), session('w', '2026-12-23')], lastSeenAt: at('2026-12-22', '18:00'), away: { from: at('2026-11-12', '09:00'), until: at('2026-12-22', '18:00') } };
    expect(build(back, '2026-12-22', '18:10')).toMatchObject({ rhythm: { done: 0 } }); expect(build(back, '2026-12-22', '18:10').stage).not.toBe(9); expect(build(back, '2026-12-23', '17:30')).toMatchObject({ stage: 9, rhythm: { done: 1 } });
    expect(build({ ...back, marks: { m: 2 } }, '2026-12-22', '18:10').rhythm.done).toBe(1); expect(build({ ...back, away: null }, '2026-12-22', '18:10').rhythm.done).toBe(2);
  });
  test('the day after, when the last visit was yesterday: still none', () => expect(build({ ...away, lastSeenAt: at('2026-12-22', '10:00') }, '2026-12-23', '10:00').rhythm.weeks).toBe(0));
  test('a class run in the app counts, with no attendance saved', () => {
    const runs = planned.slice(-3).map(s => ({ session_id: s.id, started_at: s.starts_at, ended_at: s.ends_at })); expect(build({ sessions: planned, runs }, '2026-12-22', '10:00').rhythm.weeks).toBe(3);
  });
  test('attendance saved a moment ago counts at once', () => expect(build({ sessions: planned, marks: { p6: 2 } }, '2026-12-22', '10:00').rhythm.weeks).toBe(1));
  test('a coach who is here and marks nothing: this week’s class is not called undone (V6-R-18)', () => expect(build({ sessions: planned, lastSeenAt: at('2026-12-21', '18:00') }, '2026-12-22', '10:00').rhythm).toMatchObject({ weeks: 0, done: 1 }));
});

describe('roadmap week', () => {
  test('without a course there is no week to announce', () => expect(build({}, '2026-12-23', '10:00').course).toBeNull());
  const teach = (started: Record<string, string>) => ({ courseSince: Object.values(started).sort()[0], teach: { timezone: IN, batches: [], students: [], enrolments: [], sessions: [], started } });
  test.each([['2026-12-23', 1], ['2026-12-16', 2], ['2026-12-02', 4]])('a course confirmed on %s is in week %s', (since, week) =>
    expect(build(teach({ b1: at(since, '09:00') }), '2026-12-23', '10:00').course).toEqual({ week }));
  test('after four weeks no week is announced any more: there is a month to look at (QA-DEF-13606)', () => expect(build(teach({ b1: at('2026-10-01', '09:00') }), '2026-12-23', '10:00')).toMatchObject({ course: null, facts: { hasCourse: true } }));
  test('the week is the one of the next class, not of the class confirmed first (QA-DEF-13607)', () => {
    const of = (batch: string, started: Record<string, string>) => build({ ...teach(started), batches: [{ id: 'b1', name: 'A' }, { id: 'b2', name: 'B' }], sessions: [{ id: 's', batch_id: batch, starts_at: at('2026-12-23', '16:00'), ends_at: at('2026-12-23', '17:00'), status: 'scheduled' }] }, '2026-12-23', '10:00'), both = { b1: at('2026-12-02', '09:00'), b2: at('2026-12-22', '09:00') };
    expect(of('b1', both)).toMatchObject({ course: { week: 4 }, next: { hasCourse: true } }); expect(of('b2', both)).toMatchObject({ course: { week: 1 }, next: { hasCourse: true } }); expect(of('b2', { b1: both.b1 })).toMatchObject({ course: null, next: { hasCourse: false } });
  });
});

describe('the second line of the next-class band (V6-FIX-03)', () => {
  test('stage 3 has none', () => expect(secondLine(3, 0, false)).toBeNull());
  test('someone who may not choose a course is not told to: only the number of students', () => { expect(secondLine(5, 6, false, false)).toEqual({ key: 'classes.students', students: 6 }); expect(secondLine(5, 1, false, false)).toEqual({ key: 'classes.one-student', students: 1 }); expect(secondLine(7, 6, true, false)?.key).toBe('today.students-students-course-confirmed'); });
  test('no course says choose a course', () => expect(secondLine(5, 6, false)).toEqual({ key: 'today.students-students-choose-a-course', students: 6 }));
  test.each([[6, 0], [7, 6]] as const)('stage %s with a course never says choose a course', (stage, students) =>
    expect(secondLine(stage, students, true)).toEqual({ key: 'today.students-students-course-confirmed', students }));
});

describe('waiting updates and who is away', () => {
  test('a note that cannot be sent from here still waits, so it is never lost', () => {
    const item = (id: string, sendable: boolean) => ({ id, studentId: sendable ? 'k1' : null, name: sendable ? 'Mira' : null, text: 'Great effort.', scope: 'student' as const, sendable });
    const v = build({ drafts: [{ draftId: 'd', batchId: 'b1', items: [item('i1', true), item('i2', false)] }] }, '2026-12-23', '10:00');
    expect(v.stage).toBe(10);
    expect(v.updates.map(u => [u.id, u.draftId, u.sendable])).toEqual([['i1', 'd', true], ['i2', 'd', false]]);
  });
  test('a new coach with no classes or students is asked to set up', () => expect(build({ batches: [], studentCount: 0 }, '2026-12-23', '10:00').stage).toBe(2));
  test('nine days away is a welcome back', () => expect(build({ lastSeenAt: at('2026-12-14', '09:00') }, '2026-12-23', '10:00').stage).toBe(11));
});

describe('QA-DEF-14005: marks that wait on the phone', () => {
  const now = (over: Partial<TodayRows>) => build({ sessions: [session('s', '2026-12-23')], batchStudents: { b1: 3 }, ...over }, '2026-12-23', '16:20');
  test('count on Today; late counts as here, absent does not', () => expect(now({ waiting: { s: { k0: 'present', k1: 'late', k2: 'absent' } } }).live?.marked).toBe(2));
  test('a correction that waits changes only the children it is about', () => expect(now({ present: { s: 2 }, saved: { s: { k0: 'present', k1: 'present', k2: 'absent' } }, waiting: { s: { k1: 'absent' } } }).live?.marked).toBe(1));
  test('of another class they change nothing', () => expect(now({ present: { s: 1 }, waiting: { other: { k0: 'present' } } }).live?.marked).toBe(1));
  test('they are not called saved', () => expect(build({ sessions: [session('s', '2026-12-23')], waiting: { s: { k0: 'present' } } }, '2026-12-23', '17:05').attendanceSaved).toBe(false));
});
describe('QA-DEF-14009: a running class with nobody to mark', () => {
  const live = (batchStudents: Record<string, number>) => build({ sessions: [session('s', '2026-12-23')], batchStudents }, '2026-12-23', '16:20').live;
  test('no child in it, or everyone paused: the two are told apart', () => { expect(live({})).toMatchObject({ students: 0, allPaused: false }); expect(live({ b1: 0 })).toMatchObject({ students: 0, allPaused: true }); expect(live({ b1: 2 })).toMatchObject({ students: 2, allPaused: false }); });
});

test('a class that was ended just now is over in the facts Home has, whether it was started by hand or ran by its timetable', () => {
  const now = new Date(at('2026-12-23', '16:20')), byHand = rows({ sessions: [session('s', '2026-12-23')], runs: [{ session_id: 's', started_at: at('2026-12-23', '16:02'), ended_at: null }] }), byTime = { ...byHand, runs: [] };
  for (const r of [byHand, byTime]) { expect(buildToday(r, now).live?.sessionId).toBe('s'); const v = buildToday(ended(r, 's', now), now); expect(v.live).toBeNull(); expect(v.ended?.id).toBe('s'); expect(v.stage).toBe(9); }
  expect(ended(byHand, 's', now).runs).toEqual([{ session_id: 's', started_at: at('2026-12-23', '16:02'), ended_at: now.toISOString() }]);
});
