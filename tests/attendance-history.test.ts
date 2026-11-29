// P5-2 correction rules and history display (gaps 7.2-F1, 7.2-F2). Scenarios HIST-APP-01..
import { describe, expect, it } from 'vitest';
import { changedMarks, correctionProblem, correctionSummary, historyEntries, REASON_MAX, REASON_MIN } from '../src/classes/history';

describe('correction rules', () => {
  it('HIST-APP-01 only marks that differ from the saved ones are corrections', () => {
    expect(changedMarks({ a: 'present', b: 'absent', c: 'late' }, { a: 'present', b: 'excused', c: 'late' })).toEqual([{ student_id: 'b', status: 'excused' }]);
    expect(changedMarks({ a: 'present' }, { a: 'present' })).toEqual([]);
  });
  it('HIST-APP-02 a child with no saved mark is not a correction (it is a new mark)', () => {
    expect(changedMarks({ a: 'present' }, { a: 'present', b: 'late' })).toEqual([]);
  });
  it('HIST-APP-03 the reason must be 3-300 characters after trimming', () => {
    expect(correctionProblem('')).toMatch(/reason/i); expect(correctionProblem('  ab ')).toMatch(/reason/i);
    expect(correctionProblem('x'.repeat(REASON_MAX + 1))).toMatch(/300/);
    expect(correctionProblem('abc')).toBeNull(); expect(correctionProblem('x'.repeat(REASON_MAX))).toBeNull(); expect(REASON_MIN).toBe(3);
  });
  it('HIST-APP-04 summary names how many marks change', () => {
    expect(correctionSummary(0)).toBe('No saved marks changed yet.');
    expect(correctionSummary(1)).toBe('1 saved mark will be corrected.');
    expect(correctionSummary(3)).toBe('3 saved marks will be corrected.');
  });
});

describe('history display', () => {
  const names = { a: 'Asha', b: 'Ben' };
  const rows = [
    { student_id: 'a', version: 1, previous_status: null, new_status: 'absent', reason: null, changed_at: '2026-11-12T10:00:00Z' },
    { student_id: 'a', version: 2, previous_status: 'absent', new_status: 'excused', reason: 'Parent called: fever', changed_at: '2026-11-12T12:30:00Z' },
    { student_id: 'b', version: 1, previous_status: null, new_status: 'present', reason: null, changed_at: '2026-11-12T10:00:00Z' },
  ];
  it('HIST-APP-05 corrections are listed newest first with who, change and reason; first marks are labelled as such', () => {
    const e = historyEntries(rows, names, 'Asia/Kolkata');
    expect(e[0]).toMatchObject({ title: 'Asha: Absent → Excused', detail: 'Parent called: fever', original: false });
    expect(e.map(x => x.title)).toEqual(['Asha: Absent → Excused', 'Asha: marked Absent', 'Ben: marked Present']);
    expect(e[1].original).toBe(true); expect(e[1].detail).toBe('First mark');
  });
  it('HIST-APP-06 a correction saved without a reason says so honestly', () => {
    const e = historyEntries([{ ...rows[1], reason: null }], names, 'Asia/Kolkata');
    expect(e[0].detail).toBe('No reason recorded');
  });
  it('HIST-APP-07 an unknown child still shows, and time uses the academy timezone', () => {
    const e = historyEntries([{ ...rows[1], student_id: 'zzz' }], names, 'Asia/Kolkata');
    expect(e[0].title.startsWith('Student: ')).toBe(true); expect(e[0].when).toContain('18:00');
  });
  it('HIST-APP-08 no rows gives no entries', () => expect(historyEntries([], names, 'Asia/Kolkata')).toEqual([]));
});
