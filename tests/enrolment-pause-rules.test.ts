// Pause / Resume rules and read changes (PA-R). Pure; nothing paused must leave every existing read unchanged.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { currentPause, isPausedAllMonth, isPausedOn, pauseDetail, pauseFailure, pauseProblem, resumeFailure, type Pause } from '../src/roster/pauses';
import { batchStudents, type Roster } from '../src/roster/model';
import { billingOptions, type FeeContext } from '../src/fees/model';
import { feeOverview } from '../src/fees/summary';
import { eligibleStudents, type ClassContext } from '../src/classes/model';
import { attendanceAlerts } from '../src/today/attendancePatterns';

const p = (from: string, until: string | null, over: Partial<Pause> = {}): Pause => ({ enrolment_id: 'e1', paused_from: from, paused_until: until, ...over });
const enrol = { id: 'e1', starts_on: '2026-10-01', ends_on: null as string | null };

describe('pause day rules', () => {
  it('PA-R-01 inclusive bounds; null end is open; cancelled pauses and other enrolments do not count', () => {
    const list = [p('2026-12-05', '2026-12-07')];
    expect([isPausedOn(list, 'e1', '2026-12-04'), isPausedOn(list, 'e1', '2026-12-05'), isPausedOn(list, 'e1', '2026-12-07'), isPausedOn(list, 'e1', '2026-12-08')]).toEqual([false, true, true, false]);
    expect(isPausedOn([p('2026-12-05', null)], 'e1', '2030-01-01')).toBe(true);
    expect(isPausedOn([p('2026-12-05', null, { cancelled_at: 'x' })], 'e1', '2026-12-06')).toBe(false);
    expect(isPausedOn(list, 'e2', '2026-12-06')).toBe(false);
  });
  it('PA-R-02 nothing paused, missing list or missing enrolment id is never paused', () => {
    expect(isPausedOn(undefined, 'e1', '2026-12-06')).toBe(false); expect(isPausedOn([], 'e1', '2026-12-06')).toBe(false); expect(isPausedOn([p('2026-01-01', null)], undefined, '2026-12-06')).toBe(false);
  });
  it('PA-R-03 all-month needs every day paused, including across two pauses; part of a month is false', () => {
    expect(isPausedAllMonth([p('2026-12-01', null)], 'e1', '2026-12')).toBe(true);
    expect(isPausedAllMonth([p('2026-12-02', null)], 'e1', '2026-12')).toBe(false);
    expect(isPausedAllMonth([p('2026-12-01', '2026-12-15'), p('2026-12-16', '2026-12-31')], 'e1', '2026-12')).toBe(true);
    expect(isPausedAllMonth([p('2026-02-01', '2026-02-27')], 'e1', '2026-02')).toBe(false); expect(isPausedAllMonth([p('2026-02-01', '2026-02-28')], 'e1', '2026-02')).toBe(true);
    expect(isPausedAllMonth([p('2026-12-01', null)], 'e1', 'bad')).toBe(false);
  });
  it('PA-R-04 currentPause prefers the one running today, else the next future one, else null', () => {
    const list = [p('2026-12-20', null, { id: 'f' }), p('2026-12-01', '2026-12-10', { id: 'r' })];
    expect(currentPause(list, 'e1', '2026-12-05')!.id).toBe('r'); expect(currentPause(list, 'e1', '2026-12-12')!.id).toBe('f'); expect(currentPause([p('2026-11-01', '2026-11-05')], 'e1', '2026-12-12')).toBeNull();
    expect(pauseDetail(p('2026-12-01', null))).toBe('Paused from 2026-12-01 until resumed.'); expect(pauseDetail(p('2026-12-01', '2026-12-09'))).toBe('Paused from 2026-12-01 to 2026-12-09.');
  });
});

describe('pause form rules', () => {
  const today = '2026-12-02';
  it('PA-R-05 blank dates are fine; a one-day pause is fine', () => { expect(pauseProblem('', '', enrol, today, [])).toBeNull(); expect(pauseProblem(today, today, enrol, today, [])).toBeNull(); });
  it.each([['2026-13-01', ''], ['x', ''], ['', '2026-02-30']])('PA-R-06 malformed %j/%j is refused', (a, b) => expect(pauseProblem(a, b, enrol, today, [])).toMatch(/YYYY-MM-DD/));
  it('PA-R-07 past start, end before start, over a year, beyond the enrolment end and overlap are each refused', () => {
    expect(pauseProblem('2026-12-01', '', enrol, today, [])).toMatch(/past/); expect(pauseProblem('2026-12-05', '2026-12-04', enrol, today, [])).toMatch(/before the first/);
    expect(pauseProblem('', '2028-01-01', enrol, today, [])).toMatch(/at most a year/); expect(pauseProblem('2028-01-01', '', enrol, today, [])).toMatch(/next year/);
    expect(pauseProblem('2026-12-10', '', { ...enrol, ends_on: '2026-12-09' }, today, [])).toMatch(/ends on/);
    expect(pauseProblem('2026-12-05', '2026-12-08', enrol, today, [p('2026-12-08', null)])).toMatch(/already paused/); expect(pauseProblem('2026-12-05', '2026-12-07', enrol, today, [p('2026-12-08', null)])).toBeNull();
  });
  it('PA-R-08 database refusal 22023 and anything else map to plain words or null', () => {
    expect(pauseFailure({ code: '22023' })).toMatch(/not allowed/); expect(pauseFailure({ code: '42501' })).toBeNull(); expect(pauseFailure(new Error('x'))).toBeNull();
    expect(resumeFailure({ code: '22023' })).toMatch(/not paused/); expect(resumeFailure(null)).toBeNull();
  });
});

describe('read paths: paused children are skipped, nothing paused changes nothing', () => {
  const roster: Roster = { students: [{ id: 's1', name: 'Ria', age_years: 5, archived_at: null }, { id: 's2', name: 'Tara', age_years: 6, archived_at: null }], contacts: [],
    batches: [{ id: 'b1', name: 'Clay', room: 'R', monthly_fee_paise: 100000, archived_at: null }],
    enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }, { id: 'e2', student_id: 's2', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }] };
  it('PA-R-09 batchStudents: unchanged without pauses, skips a paused child on paused days only', () => {
    expect(batchStudents(roster, 'b1', '2026-12-06').map(s => s.id)).toEqual(['s1', 's2']); expect(batchStudents({ ...roster, pauses: [] }, 'b1', '2026-12-06').map(s => s.id)).toEqual(['s1', 's2']);
    const r = { ...roster, pauses: [p('2026-12-05', '2026-12-07')] };
    expect(batchStudents(r, 'b1', '2026-12-06').map(s => s.id)).toEqual(['s2']); expect(batchStudents(r, 'b1', '2026-12-08').map(s => s.id)).toEqual(['s1', 's2']);
  });
  it('PA-R-10 eligibleStudents (attendance list) skips a paused child by the class day', () => {
    const ctx: ClassContext = { sessions: [], batches: roster.batches, students: roster.students, enrolments: roster.enrolments };
    const session = { id: 'x', batch_id: 'b1', starts_at: '2026-12-06T10:00:00Z', ends_at: '2026-12-06T11:00:00Z', room: 'R', status: 'scheduled', attendance_revision: 0 } as never;
    expect(eligibleStudents(ctx, session, 'Asia/Kolkata').map(s => s.id)).toEqual(['s1', 's2']);
    expect(eligibleStudents({ ...ctx, pauses: [p('2026-12-05', null)] }, session, 'Asia/Kolkata').map(s => s.id)).toEqual(['s2']);
  });
  it('PA-R-11 fee billing options skip a fully paused month only; overview keeps unpaused children', () => {
    const ctx: FeeContext = { students: roster.students, batches: roster.batches, enrolments: roster.enrolments as FeeContext['enrolments'] };
    expect(billingOptions(ctx, '2026-12').map(o => o.id)).toEqual(['e1', 'e2']);
    expect(billingOptions({ ...ctx, pauses: [p('2026-12-01', null)] }, '2026-12').map(o => o.id)).toEqual(['e2']);
    expect(billingOptions({ ...ctx, pauses: [p('2026-12-02', null)] }, '2026-12').map(o => o.id)).toEqual(['e1', 'e2']);
    expect(billingOptions({ ...ctx, pauses: [p('2026-12-01', '2026-12-31')] }, '2027-01').map(o => o.id)).toEqual(['e1', 'e2']);
    expect(feeOverview({ ...ctx, pauses: [p('2026-12-01', null)] }, [], '2026-12').rows.map(r => r.enrolment)).toEqual(['e2']);
  });
  it('PA-R-12 absences from the pause start on are ignored; without pauses, or a pause after the streak, the alert is raised as before', () => {
    const sessions = [3, 2, 1].map(n => ({ id: `x${n}`, batch_id: 'b1', starts_at: `2026-11-0${n}T10:00:00Z`, status: 'scheduled' }));
    const marks = sessions.map(x => ({ session_id: x.id, student_id: 's1', status: 'absent' }));
    const run = (pauses?: Pause[]) => attendanceAlerts(sessions, marks, roster.students, roster.enrolments, '2026-12-02', new Date('2026-12-02T10:00:00Z'), pauses).map(a => a.studentId);
    expect(run()).toEqual(['s1']); expect(run([])).toEqual(['s1']); expect(run([p('2026-12-01', null)])).toEqual(['s1']); expect(run([p('2026-11-01', null)])).toEqual([]);
  });
});

import { feeFailure } from '../src/fees/service';
import { classFailure } from '../src/classes/service';
describe('review fixes: messages and streaks', () => {
  it('PA-R-13 paying for a fully paused month is explained, not a generic review message', () => {
    expect(feeFailure({ code: '22023', message: 'Enrolment is paused for this month' }, 'x')).toContain('paused for the whole month. Resume the enrolment or record the payment another way.');
    expect(feeFailure({ code: '22023', message: 'other' }, 'x')).toContain('Review the dates');
  });
  it('PA-R-14 an attendance refusal from a pause/resume race says to reload; other refusals are unchanged', () => {
    for (const [code, message] of [['22023', 'Student is not enrolled for this session'], ['40001', 'Roster changed; reopen the class and mark every enrolled student']]) expect(classFailure({ code, message }, 'x')).toContain('The class roster changed (a child was paused, resumed, added or removed). Reload the class and try again.');
    // wrong code with similar words, or a different roster cause, must not borrow the message
    expect(classFailure({ code: '99999', message: 'Roster changed' }, 'fallback')).toContain('fallback');
    expect(classFailure({ code: '40001', message: 'Roster changed; a child was added' }, 'x')).toContain('roster changed');
    expect(classFailure({ code: '40001', message: 'Class changed; reopen before saving attendance' }, 'x')).toContain('Reopen the class');
  });
  const st = [{ id: 's1', name: 'Ria', age_years: 5, archived_at: null }]; const en = [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }];
  const sess = (day: string, n: number) => ({ id: `x${n}`, batch_id: 'b1', starts_at: `${day}T10:00:00Z`, status: 'scheduled' });
  const absent = (ss: { id: string }[]) => ss.map(x => ({ session_id: x.id, student_id: 's1', status: 'absent' }));
  const run = (ss: ReturnType<typeof sess>[], pauses: Pause[]) => attendanceAlerts(ss, absent(ss), st, en, '2026-12-02', new Date('2026-12-02T10:00:00Z'), pauses);
  it('PA-R-15 a 3-absence streak that existed before the pause stays, tagged paused', () => {
    const ss = [sess('2026-11-10', 1), sess('2026-11-17', 2), sess('2026-11-24', 3)];
    expect(run(ss, [p('2026-11-30', null)])).toEqual([{ studentId: 's1', name: 'Ria', batchId: 'b1', streak: 3, paused: true }]);
    expect(run(ss, [])[0].paused).toBeUndefined();
  });
  it('PA-R-16 absences on or after the pause start do not build a streak; a streak of 2 before plus later absences is not 3', () => {
    const ss = [sess('2026-11-10', 1), sess('2026-11-17', 2), sess('2026-11-30', 3), sess('2026-12-01', 4)];
    expect(run(ss, [p('2026-11-30', null)])).toEqual([]);
  });
  it('PA-R-18 pause day compared in the academy timezone: a 02:00 IST class on the pause day (21:00 UTC the day before) is on the pause day', () => {
    const ss = [sess('2026-11-10', 1), sess('2026-11-17', 2), { id: 'x3', batch_id: 'b1', starts_at: '2026-11-29T21:00:00Z', status: 'scheduled' }]; // 2026-11-30 02:00 IST
    expect(attendanceAlerts(ss, absent(ss), st, en, '2026-12-02', new Date('2026-12-02T10:00:00Z'), [p('2026-11-30', null)], 'Asia/Kolkata')).toEqual([]);
    expect(attendanceAlerts(ss, absent(ss), st, en, '2026-12-02', new Date('2026-12-02T10:00:00Z'), [p('2026-11-30', null)], 'UTC')[0].streak).toBe(3);
  });
  it('PA-R-17 a pause that ended or has not started yet does not change the alert', () => {
    const ss = [sess('2026-11-10', 1), sess('2026-11-17', 2), sess('2026-11-24', 3)];
    expect(run(ss, [p('2026-12-10', null)])[0].streak).toBe(3); expect(run(ss, [p('2026-11-01', '2026-11-05')])[0].paused).toBeUndefined();
  });
});
