import { describe, expect, it } from 'vitest';
import { summariseStudents, attendanceLine, formatUpdate } from '../src/roster/studentSummary';

const att = (student_id: string, status: 'present' | 'late' | 'absent') => ({ student_id, status });
describe('student summaries (V3 Students rows)', () => {
  it('computes attendance % with late counted as attended', () => {
    const out = summariseStudents({ attendance: [att('a','present'),att('a','late'),att('a','absent'),att('a','present')], updates: [], overdueEnrolments: [], enrolmentStudent: {} });
    expect(out.a.attendancePct).toBe(75);
  });
  it('has no percentage when nothing is marked (never 0%)', () => {
    const out = summariseStudents({ attendance: [], updates: [], overdueEnrolments: [], enrolmentStudent: {} });
    expect(out.a).toBeUndefined();
    expect(attendanceLine(undefined)).toBe('No attendance yet');
  });
  it('keeps the latest update date per student', () => {
    const out = summariseStudents({ attendance: [att('a','present')], updates: [{ student_id: 'a', at: '2026-11-20T10:00:00Z' }, { student_id: 'a', at: '2026-11-26T08:00:00Z' }], overdueEnrolments: [], enrolmentStudent: {} });
    expect(out.a.lastUpdate).toBe('2026-11-26T08:00:00Z');
  });
  it('flags overdue through the enrolment-to-student map and ignores unknown enrolments', () => {
    const out = summariseStudents({ attendance: [], updates: [], overdueEnrolments: ['e1', 'zzz'], enrolmentStudent: { e1: 'a' } });
    expect(out.a.overdue).toBe(true);
    expect(Object.keys(out)).toEqual(['a']);
  });
  it('formats the row line like V3', () => {
    expect(attendanceLine({ attendancePct: 100, lastUpdate: '2026-11-26T08:00:00Z', overdue: false }, 'Asia/Kolkata')).toBe('100% attendance · update Thu 26 Nov');
    expect(attendanceLine({ attendancePct: 80, lastUpdate: null, overdue: false })).toBe('80% attendance · no update yet');
    expect(attendanceLine({ attendancePct: null, lastUpdate: '2026-11-26T08:00:00Z', overdue: false })).toBe('No attendance yet · update Thu 26 Nov');
    expect(formatUpdate('bad')).toBe('no update yet');
  });
});
