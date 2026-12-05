// S-17 attendance pure rules: nobody pre-marked, a complete roster is required, correction reasons, draft parsing. Fictional data only.
// Oracle: 05-scenarios.md S-17; prototype `attendance` (Not marked pill, "Save attendance (done/total)"), `correct` ("A reason is required.").
import { describe, expect, it } from 'vitest';
import { completeMarks, eligibleStudents, markCounts, type ClassContext, type ClassSession, type Marks } from '../../../../src/classes/model';
import { changedMarks, correctionProblem, correctionSummary } from '../../../../src/classes/history';
import { parseAttendanceDraft } from '../../../../src/classes/drafts';

const TZ = 'Asia/Kolkata';
const names = ['Aarav', 'Bela', 'Chitra', 'Dev', 'Esha', 'Farid', 'Gita', 'Hari', 'Isha', 'Jai', 'Kiara', 'Lata'];
const students = names.map((n, i) => ({ id: `s${i + 1}`, name: `Fictional ${n}`, age_years: 8, archived_at: null }));
const session: ClassSession = { id: 'c1', batch_id: 'b1', starts_at: '2026-11-12T10:00:00.000Z', ends_at: '2026-11-12T11:00:00.000Z', room: 'Room 1', status: 'scheduled', attendance_revision: 0 };
const ctx = (extra: typeof students = []): ClassContext => ({ sessions: [session], batches: [{ id: 'b1', name: 'Clay Saturday', room: '', monthly_fee_paise: 0, archived_at: null }] as never,
  students: [...students, ...extra].map(x => ({ ...x })) as never, enrolments: [...students, ...extra].map(s => ({ id: `e-${s.id}`, student_id: s.id, batch_id: 'b1', starts_on: '2026-11-01', ends_on: null })) as never });
const all = (status: string): Marks => Object.fromEntries(students.map(s => [s.id, status])) as Marks;

describe('S-17 attendance rules (pure)', () => {
  it('S-17 U1 the roster of the class is the 12 enrolled children and no mark exists before the coach makes one', () => {
    expect(eligibleStudents(ctx(), session, TZ).map(s => s.name)).toHaveLength(12);
    expect(markCounts({})).toEqual({ present: 0, late: 0, absent: 0, excused: 0 });
  });
  it('S-17 U2 11 of 12 marks is not complete; 12 is; all Excused is complete', () => {
    const eleven = all('present'); delete eleven.s12;
    expect(completeMarks(eleven, ctx(), session, TZ)).toBe(false);
    expect(completeMarks(all('present'), ctx(), session, TZ)).toBe(true);
    expect(completeMarks(all('excused'), ctx(), session, TZ)).toBe(true);
    expect(completeMarks({}, ctx(), session, TZ)).toBe(false);
  });
  it('S-17 U3 a status outside Present, Late, Absent, Excused makes the set incomplete (nothing is guessed)', () => {
    expect(completeMarks({ ...all('present'), s3: 'sick' as never }, ctx(), session, TZ)).toBe(false);
  });
  it('S-17 U4 two children added after opening: the 12 old marks no longer cover the roster (a review is needed)', () => {
    const added = [{ id: 's13', name: 'Fictional Mira', age_years: 7, archived_at: null }, { id: 's14', name: 'Fictional Nikhil', age_years: 7, archived_at: null }];
    expect(completeMarks(all('present'), ctx(added), session, TZ)).toBe(false);
    expect(completeMarks({ ...all('present'), s13: 'present', s14: 'late' }, ctx(added), session, TZ)).toBe(true);
  });
  it('S-17 U5 an archived or ended child is not on the roster (child leaves mid-marking)', () => {
    const c = ctx(); (c.students as unknown as { id: string; archived_at: string | null }[])[0].archived_at = '2026-11-12T09:00:00Z';
    expect(eligibleStudents(c, session, TZ)).toHaveLength(11);
    const d = ctx(); (d.enrolments as unknown as { id: string; ends_on: string | null }[])[1].ends_on = '2026-11-10'; expect(eligibleStudents(d, session, TZ)).toHaveLength(11);
  });
  it('S-17 U6 only children with a saved mark can be corrected; a first mark is not a correction', () => {
    expect(changedMarks({ s1: 'present' }, { s1: 'absent', s2: 'late' })).toEqual([{ student_id: 's1', status: 'absent' }]);
    expect(changedMarks({ s1: 'present' }, { s1: 'present' })).toEqual([]);
    expect(correctionSummary(0)).toBe('No saved marks changed yet.'); expect(correctionSummary(1)).toBe('1 saved mark will be corrected.'); expect(correctionSummary(2)).toBe('2 saved marks will be corrected.');
  });
  it('S-17 U7 correction reason boundaries: blank and 2 characters refused, 3 and 300 accepted, 301 refused', () => {
    for (const r of ['', '   ', 'ab', '  ab  ']) expect(correctionProblem(r), JSON.stringify(r)).not.toBeNull();
    for (const r of ['abc', 'x'.repeat(300)]) expect(correctionProblem(r)).toBeNull();
    expect(correctionProblem('x'.repeat(301))).not.toBeNull();
  });
  it('S-17 U8 a device draft with an unknown status, no marks object or an invalid id is discarded, never repaired into marks', () => {
    const good = { version: 1, owner: 'u1', academy: 'a1', session: 'c1', fingerprint: 'b1|2026-11-12T10:00:00.000Z|2026-11-12T11:00:00.000Z|scheduled', revision: 0, marks: { s1: 'present' }, savedAt: '2026-11-12T10:05:00Z' };
    expect(parseAttendanceDraft(JSON.stringify(good))?.marks).toEqual({ s1: 'present' });
    expect(parseAttendanceDraft(JSON.stringify({ ...good, marks: { s1: 'sick' } }))).toBeNull();
    expect(parseAttendanceDraft(JSON.stringify({ ...good, marks: ['present'] }))).toBeNull();
    expect(parseAttendanceDraft(JSON.stringify({ ...good, marks: { 'bad id!': 'present' } }))).toBeNull();
    expect(parseAttendanceDraft('not json')).toBeNull();
  });
});
