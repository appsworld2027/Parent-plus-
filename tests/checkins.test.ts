// Pure rules for docs/product/checkins-reports-settings CK-01..04. Fictional data only.
import { describe, expect, it } from 'vitest';
import { checkinCandidates, checkinMessage, dismissKey, parseDismissed, addDismissed, visibleCheckins } from '../src/checkins/streakRules';

const now = new Date('2026-11-27T12:00:00Z'), today = '2026-11-27';
const student = (id: string, archived = false) => ({ id, name: `Fictional ${id}`, age_years: 8, archived_at: archived ? '2026-01-01T00:00:00Z' : null });
const enrol = (s: string, extra = {}) => ({ student_id: s, batch_id: 'b', starts_on: '2026-01-01', ends_on: null, ...extra });
const cls = (n: number, status = 'completed', batch = 'b') => ({ id: `c${n}`, batch_id: batch, starts_at: `2026-11-${String(n).padStart(2, '0')}T10:00:00Z`, status });
const m = (n: number, s: string, st: string) => ({ session_id: `c${n}`, student_id: s, status: st });
const sess = [cls(10), cls(12), cls(14), cls(16)];
const run = (marks: ReturnType<typeof m>[], sessions = sess, students = [student('a')], enrolments = [enrol('a')]) => checkinCandidates(sessions, marks, students, enrolments, today, now);

describe('kind check-in rules', () => {
  it('CK-01 (P70) a class with no attendance saved yet is not a "recorded" class: it neither breaks nor counts toward the streak', () => {
    const later = [...sess, cls(18, 'scheduled'), cls(20, 'completed')]; // c18 started, nothing saved; c20 saved for another child only
    expect(run([m(14, 'a', 'absent'), m(16, 'a', 'absent'), m(20, 'z', 'present')], later)).toEqual([]); // c20 is recorded and a has no absent there
    expect(run([m(14, 'a', 'absent'), m(16, 'a', 'absent')], [...sess, cls(18, 'scheduled')]).map(c => [c.studentId, c.streak, c.lastSessionId])).toEqual([['a', 2, 'c16']]);
  });
  it('CK-01 three or more absences belong to the Attendance alert only, so the two cards never overlap', () => {
    expect(run([m(12, 'a', 'absent'), m(14, 'a', 'absent'), m(16, 'a', 'absent')])).toEqual([]);
    expect(run([m(10, 'a', 'present'), m(12, 'a', 'absent'), m(14, 'a', 'absent'), m(16, 'a', 'absent')])).toEqual([]);
  });
  it('CK-01 two latest absences qualify, with the latest missed class id', () => {
    const r = run([m(14, 'a', 'absent'), m(16, 'a', 'absent'), m(12, 'a', 'present')]);
    expect(r).toEqual([{ studentId: 'a', name: 'Fictional a', batchId: 'b', streak: 2, lastSessionId: 'c16' }]);
  });
  it('CK-01 one absence, or a present/late/excused latest mark, does not qualify', () => {
    expect(run([m(16, 'a', 'absent'), m(14, 'a', 'present')])).toEqual([]);
    for (const st of ['present', 'late', 'excused']) expect(run([m(14, 'a', 'absent'), m(16, 'a', st)])).toEqual([]);
  });
  it('CK-01 an unmarked class inside the run ends it; cancelled and future classes are ignored', () => {
    expect(run([m(12, 'a', 'absent'), m(16, 'a', 'absent')])).toEqual([]);
    const s = [cls(12), cls(14), cls(16, 'cancelled'), cls(28)];
    expect(run([m(12, 'a', 'absent'), m(14, 'a', 'absent'), m(28, 'a', 'present')], s)[0].streak).toBe(2);
  });
  it('CK-05 archived, ended and not-yet-started enrolments are excluded; batches do not mix', () => {
    const marks = [m(14, 'a', 'absent'), m(16, 'a', 'absent')];
    expect(run(marks, sess, [student('a', true)])).toEqual([]);
    expect(run(marks, sess, [student('a')], [enrol('a', { ends_on: '2026-06-30' })])).toEqual([]);
    expect(run(marks, sess, [student('a')], [enrol('a', { starts_on: '2027-01-01' })])).toEqual([]);
    expect(run(marks, sess, [student('a')], [enrol('a', { batch_id: 'other' })])).toEqual([]);
  });
  it('CK-02 message is fixed, factual and kind: names the child and batch, no guess or comparison', () => {
    const t = checkinMessage('Fictional Arts', 'Fictional a', 'Clay');
    expect(t).toContain('Fictional a'); expect(t).toContain('Clay'); expect(t).toContain('No reply needed if you are busy.');
    expect(t).not.toMatch(/leav|quit|drop|why|reason|worr|behind|score|rank|fee|pay|\?/i);
  });
  it('CK-04 dismissal is tied to the latest missed class; a newer absence returns', () => {
    const c = run([m(14, 'a', 'absent'), m(16, 'a', 'absent')])[0];
    const dismissed = addDismissed([], dismissKey(c));
    expect(visibleCheckins([c], dismissed)).toEqual([]);
    const newer = { ...c, lastSessionId: 'c18' };
    expect(visibleCheckins([newer], dismissed)).toEqual([newer]);
  });
  it('CK-04 corrupt or oversized stored values are ignored; the list is capped at 200 and has no duplicates', () => {
    expect(parseDismissed('not json')).toEqual([]); expect(parseDismissed('{"a":1}')).toEqual([]); expect(parseDismissed(null)).toEqual([]);
    expect(parseDismissed(JSON.stringify(['k', 5, null, 'k2']))).toEqual(['k', 'k2']);
    let l: string[] = []; for (let i = 0; i < 250; i++) l = addDismissed(l, `k${i}`); expect(l.length).toBe(200); expect(l.at(-1)).toBe('k249');
    expect(addDismissed(['x'], 'x')).toEqual(['x']);
  });
});
