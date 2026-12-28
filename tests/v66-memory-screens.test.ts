// What the four memory screens put together from the rules (10-V6.6-CHANGES, CHG-37 to 40). Fictional children.
import { describe, expect, it } from 'vitest';
import type { ClassMemoryRow, MyTeachingRow, NoteLineOut, ReflectionOut } from '../src/contracts/classReview';
import { classDays } from '../src/v6/memory/rules';
import { activitiesIn, answeredByReader, byChild, classLabels, courseNow, fromLibrary, namedIn, reflectionsOf, reviewsOf, taughtBy } from '../src/v6/memory/screens/model';

let n = 0;
const note = (o: Partial<NoteLineOut> = {}): NoteLineOut => ({ id: `n${++n}`, section: 'student', student: 'ria', student_name: 'Ria', activity_key: null, activity_name: null, worked: null, body: 'Tried again', source: 'said', quote: null, at_seconds: null, edited: false, safety: null, capture: null, created_at: `2026-12-01T10:00:${String(n % 60).padStart(2, '0')}Z`, skills: [], ...o });
const you = (body: string, o: Partial<ReflectionOut> = {}): ReflectionOut => ({ id: `y${++n}`, body, theme: null, source: 'said', quote: null, at_seconds: null, capture: null, created_at: '2026-12-01T10:00:00Z', ...o });
const at = (d: number) => `2026-12-${String(d).padStart(2, '0')}T10:30:00Z`;
const row = (day: number, o: Partial<ClassMemoryRow> = {}): ClassMemoryRow => ({ session_id: `s${day}`, batch_id: 'b1', class_name: 'Saplings', starts_at: at(day), ends_at: at(day), cancelled: false, coach_id: 'c1', coach_name: 'Asha', mine: true, review: null, notes: [], reflections: [], done: [], ...o });
const beam = { activity_key: 'own:beam walk', activity_name: 'Beam walk' }, jog = { activity_key: 'own:jog', activity_name: 'Jog' };

describe('activities of a class', () => {
  it('the ones with most classes first, then those of the lesson that have nothing yet, each once', () => {
    const days = classDays([row(1, { notes: [note(jog)] }), row(2, { notes: [note(beam), note(beam)] }), row(3, { notes: [note(beam)] })]);
    expect(activitiesIn(days, [{ key: 'own:beam walk', name: 'Beam walk' }, { key: 'own:stretch', name: 'Stretch' }]).map(a => [a.name, a.classes, a.moments])).toEqual([['Beam walk', 2, 3], ['Jog', 1, 1], ['Stretch', 0, 0]]);
  });
  it('of two alike the one taught last comes first', () => expect(activitiesIn(classDays([row(1, { notes: [note(jog)] }), row(2, { notes: [note(beam)] })]), []).map(a => a.name)).toEqual(['Beam walk', 'Jog']));
  it('one named only in a line for the next class is not listed', () => { const days = classDays([row(1, { notes: [note({ ...beam, section: 'next', student: null })] })]); expect(activitiesIn(days, [])).toEqual([]); });
});
describe('one saved review', () => {
  it('lines stand under their child, in the order they came', () => {
    const day = classDays([row(1, { notes: [note({ body: 'a' }), note({ student: 'dev', student_name: 'Dev', body: 'b' }), note({ body: 'c' })] })])[0];
    expect(byChild(day).map(k => [k.name, k.notes.map(x => x.body)])).toEqual([['Ria', ['a', 'c']], ['Dev', ['b']]]);
  });
});
describe('my teaching is the coach’s own', () => {
  const staff = row(2, { coach_id: 'c2', mine: false, notes: [note({ ...beam, section: 'class', student: null, worked: true })] });
  it('an owner’s page holds nothing of a staff coach, also on a date both have written about', () => {
    const days = classDays([row(1, { notes: [note()] }), staff, row(3, { notes: [note({ body: 'mine' })] }), row(3, { coach_id: 'c2', mine: false, notes: [note({ body: 'theirs' })] })]);
    expect(taughtBy(days).map(d => [d.session, d.notes.map(x => x.body)])).toEqual([['s1', ['Tried again']], ['s3', ['mine']]]);
  });
  it('reflections newest first, with those that belong to no class; one that has a class comes once', () => {
    const line = you('In class'), days = classDays([row(5, { reflections: [line] })]);
    const all: MyTeachingRow[] = [{ ...you('On the bus', { capture: 'cap' }), at: at(9), session_id: null, batch_id: null, class_name: null, reviewed: false }, { ...line, at: at(5), session_id: 's5', batch_id: 'b1', class_name: 'Saplings', reviewed: true }];
    expect(reflectionsOf(days, all).map(r => [r.body, r.session, r.capture])).toEqual([['On the bus', null, 'cap'], ['In class', 's5', null]]);
  });
  it('the children counted are those of the coach’s last classes today, not those who left', () => {
    const days = classDays([row(1, { notes: [note()] })]), kids = [{ id: 'ria', name: 'Ria' }, { id: 'dev', name: 'Dev' }, { id: 'zoe', name: 'Zoe' }, { id: 'old', name: 'Old', left: true }];
    const e = (student_id: string, batch_id: string, ends_on: string | null = null) => ({ student_id, batch_id, starts_on: '2026-01-01', ends_on });
    expect(namedIn(days, kids, [e('ria', 'b1'), e('dev', 'b1', '2026-11-30'), e('zoe', 'b2'), e('old', 'b1')], new Set(['b1', 'b2']), '2026-12-02').map(k => k.id)).toEqual(['ria']);
  });
});
describe('a class that was joined into another', () => {
  it('its children are still counted while they are in a class today', () => {
    const days = classDays([row(1, { batch_id: 'gone', notes: [note()] })]), e = (student_id: string, batch_id: string, ends_on: string | null = null) => ({ student_id, batch_id, starts_on: '2026-01-01', ends_on });
    expect(namedIn(days, [{ id: 'ria', name: 'Ria' }, { id: 'dev', name: 'Dev' }], [e('ria', 'gone', '2026-12-01'), e('ria', 'b2'), e('dev', 'gone', '2026-12-01')], new Set(['b2']), '2026-12-02').map(k => k.id)).toEqual(['ria']);
  });
});
describe('two coaches and one class', () => {
  const review = (id: string, aim: 'yes' | 'no' | null) => ({ id, revision: 1, mode: 'taps' as const, seconds: null, aim, pace: null, topic: null, course: 'drawing', course_month: 1, course_week: 2, lesson: null, saved_at: at(1) }), week = { course: 'drawing', month: 1, week: 2 };
  it('the reader’s own review comes first, each with its coach', () => expect(reviewsOf([row(1, { coach_id: 'c2', coach_name: 'Ravi', mine: false, review: review('r2', 'no') }), row(1, { review: review('r1', null) }), row(2, { review: review('r3', 'yes') })], 's1').map(r => [r.review.id, r.coach])).toEqual([['r1', 'Asha'], ['r2', 'Ravi']]));
  it('"you said" only when every counted answer is the reader’s', () => {
    const mine = row(1, { review: review('r1', 'yes') }), theirs = row(2, { coach_id: 'c2', mine: false, review: review('r2', 'yes') });
    expect(answeredByReader([mine], week, 1)).toBe(true); expect(answeredByReader([mine, theirs], week, 2)).toBe(false); expect(answeredByReader([theirs], week, 1)).toBe(false);
  });
});
describe('names of classes', () => {
  it('two with the same name are told apart by day and time; the others keep their name', () => {
    const s = (id: string, batch_id: string, starts_at: string) => ({ id, batch_id, starts_at });
    const got = classLabels([{ id: 'a', name: 'Beginners' }, { id: 'b', name: 'beginners ' }, { id: 'c', name: 'Advanced' }], [s('1', 'a', '2026-12-21T10:30:00Z'), s('2', 'b', '2026-12-22T11:30:00Z')], 'Asia/Kolkata');
    expect(got).toEqual({ a: 'Beginners · Mon, 16:00', b: 'beginners · Tue, 17:00', c: 'Advanced' });
  });
});
describe('an activity of the library', () => {
  const pack = { code: 'drawing', sessionTemplates: [{ id: 'lines', observe: ['confidence', 'focus', 'effort', 'more'], stages: [] }] } as never;
  it('is known by course and lesson; at most three words', () => expect(fromLibrary('lib:drawing:lines:2', pack)).toEqual(['Confidence', 'Focus', 'Effort']));
  it('one the coach named, or of another course, says nothing', () => { expect(fromLibrary('own:beam walk', pack)).toEqual([]); expect(fromLibrary('lib:football:lines:2', pack)).toEqual([]); });
});
describe('the month of the curriculum', () => {
  it('a class without an approved course is in month 1', () => expect(courseNow(null, [], ['A', 'B', 'C', 'D'])).toEqual({ month: 1, weeks: ['A', 'B', 'C', 'D'] }));
  it('what parents were given wins while it is approved', () => expect(courseNow({ week: 2, block: 1, confirmed: true }, ['E', 'F', 'G', 'H'], ['A', 'B', 'C', 'D'])).toEqual({ month: 2, weeks: ['E', 'F', 'G', 'H'] }));
  it('a month nobody approved yet shows what the course offers', () => expect(courseNow({ week: 1, block: 2, confirmed: false }, ['E', 'F', 'G', 'H'], ['A', 'B', 'C', 'D'])).toEqual({ month: 3, weeks: ['A', 'B', 'C', 'D'] }));
});
