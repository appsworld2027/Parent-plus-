// P5-1 Excused attendance status (gap 7.1-F2). Scenarios EX-01..EX-10.
import { describe, expect, it } from 'vitest';
import { completeMarks, MARKS, markLabel, markCounts } from '../src/classes/model';
import { parseAttendanceDraft } from '../src/classes/drafts';
import { monthlyReport } from '../src/reports/monthlyReport';
import { attendanceAlerts } from '../src/today/attendancePatterns';
import { suggestedMarks } from '../src/classes/smartDefaults';

const ctx = (n: number) => ({ sessions: [], batches: [], students: Array.from({ length: n }, (_, i) => ({ id: `s${i}`, name: `Child ${i}`, age_years: 8, archived_at: null })),
  enrolments: Array.from({ length: n }, (_, i) => ({ student_id: `s${i}`, batch_id: 'b', starts_on: '2026-11-01', ends_on: null })) }) as never;
const session = { id: 'c', batch_id: 'b', starts_at: '2026-11-12T10:00:00.000Z', ends_at: '2026-11-12T11:00:00.000Z', room: '', status: 'scheduled', attendance_revision: 0 } as never;

describe('excused status', () => {
  it('EX-01 the four marks are offered in a fixed order with labels', () => {
    expect(MARKS).toEqual(['present', 'late', 'absent', 'excused']);
    expect(MARKS.map(markLabel)).toEqual(['Present', 'Late', 'Absent', 'Excused']);
  });
  it('EX-02 a roster marked with excused counts as complete', () => {
    expect(completeMarks({ s0: 'excused', s1: 'present' }, ctx(2), session, 'Asia/Kolkata')).toBe(true);
  });
  it('EX-03 an unknown mark is still not complete', () => {
    expect(completeMarks({ s0: 'holiday' as never, s1: 'present' }, ctx(2), session, 'Asia/Kolkata')).toBe(false);
  });
  it('EX-04 counts are reported per mark including excused', () => {
    expect(markCounts({ a: 'present', b: 'excused', c: 'excused', d: 'late' })).toEqual({ present: 1, late: 1, absent: 0, excused: 2 });
  });
  it('EX-05 a device draft with an excused mark is restored; a bad mark is rejected', () => {
    const base = { version: 1, owner: 'u1', academy: 'a1', session: 'c1', fingerprint: 'b|2026-11-12T10:00:00.000Z', revision: 0, savedAt: '2026-11-12T10:00:00.000Z' };
    expect(parseAttendanceDraft(JSON.stringify({ ...base, marks: { s1: 'excused' } }))?.marks).toEqual({ s1: 'excused' });
    expect(parseAttendanceDraft(JSON.stringify({ ...base, marks: { s1: 'sick' } }))).toBeNull();
  });
  it('EX-06 monthly report does not count excused as held or as missed', () => {
    const r = monthlyReport('A', 'B', '2026-11', 'Asia/Kolkata', [{ status: 'present', starts_at: '2026-11-03T12:00:00Z' }, { status: 'excused', starts_at: '2026-11-10T12:00:00Z' }], []);
    expect([r.held, r.attended, r.absent]).toEqual([1, 1, 0]);
    expect(r.text).toContain('1 excused');
  });
  it('EX-07 an excused class breaks an absence run (excused is not an absence)', () => {
    const sessions = ['c1', 'c2', 'c3'].map((id, i) => ({ id, batch_id: 'b', starts_at: `2026-11-0${i + 1}T10:00:00Z`, status: 'scheduled' }));
    const students = [{ id: 's', name: 'Asha', age_years: 8, archived_at: null }]; const enrolments = [{ student_id: 's', batch_id: 'b', starts_on: '2026-10-01', ends_on: null }];
    const run = (statuses: string[]) => attendanceAlerts(sessions, statuses.map((status, i) => ({ session_id: `c${i + 1}`, student_id: 's', status })), students, enrolments, '2026-11-10', new Date('2026-11-10T00:00:00Z'));
    expect(run(['absent', 'absent', 'absent'])).toHaveLength(1);
    expect(run(['absent', 'excused', 'absent'])).toHaveLength(0);
  });
  it('EX-08 smart defaults never count excused as attended and never suggest excused', () => {
    const sess = ['c5', 'c4', 'c3', 'c2', 'c1'];
    const m = (statuses: string[]) => statuses.map((status, i) => ({ session_id: sess[i], student_id: 's', status }));
    expect(suggestedMarks(sess, m(['present', 'present', 'present', 'absent', 'absent']), ['s'], {})).toEqual({ s: 'present' });
    expect(suggestedMarks(sess, m(['present', 'present', 'excused', 'excused', 'absent']), ['s'], {})).toEqual({});
    // Decision (P5 review finding 6): an excused LAST class does not block the suggestion when the child attended 3 of the last 5.
    expect(suggestedMarks(sess, m(['excused', 'present', 'present', 'present', 'absent']), ['s'], {})).toEqual({ s: 'present' });
  });
});
