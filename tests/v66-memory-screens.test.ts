// What the four memory screens put together from the rules (10-V6.6-CHANGES, CHG-37 to 40). Fictional children.
import { describe, expect, it } from 'vitest';
import type { ClassMemoryRow, MyTeachingRow, NoteLineOut, ReflectionOut } from '../src/contracts/classReview';
import { classDays } from '../src/v6/memory/rules';
import { activitiesIn, byChild, classLabels, courseNow, fromLibrary, momentsOf, namedIn, reflectionsOf, taughtBy } from '../src/v6/memory/screens/model';

let n = 0;
const note = (o: Partial<NoteLineOut> = {}): NoteLineOut => ({ id: `n${++n}`, section: 'student', student: 'ria', student_name: 'Ria', activity_key: null, activity_name: null, worked: null, body: 'Tried again', source: 'said', quote: null, at_seconds: null, edited: false, safety: null, capture: null, created_at: `2026-12-01T10:00:${String(n % 60).padStart(2, '0')}Z`, skills: [], ...o });
const you = (body: string, o: Partial<ReflectionOut> = {}): ReflectionOut => ({ id: `y${++n}`, body, theme: null, source: 'said', quote: null, at_seconds: null, capture: null, created_at: '2026-12-01T10:00:00Z', ...o });
const at = (d: number) => `2026-12-${String(d).padStart(2, '0')}T10:30:00Z`;
const row = (day: number, o: Partial<ClassMemoryRow> = {}): ClassMemoryRow => ({ session_id: `s${day}`, batch_id: 'b1', class_name: 'Saplings', starts_at: at(day), ends_at: at(day), cancelled: false, coach_id: 'c1', coach_name: 'Asha', mine: true, review: null, notes: [], reflections: [], done: [], ...o });
const beam = { activity_key: 'own:beam walk', activity_name: 'Beam walk' }, jog = { activity_key: 'own:jog', activity_name: 'Jog' };

describe('moments', () => {
  it('newest class first, class and child lines only, never a line about the coach or the next class', () => {
    const days = classDays([row(1, { notes: [note({ body: 'old' })] }), row(3, { notes: [note({ body: 'group', section: 'class', student: null }), note({ body: 'idea', section: 'next', student: null }), note({ body: 'new' })], reflections: [you('I talked too long')] })]);
    expect(momentsOf(days).map(m => [m.day.session, m.notes.map(x => x.body)])).toEqual([['s3', ['group', 'new']], ['s1', ['old']]]);
  });
  it('of one activity only, and a class without one is left out', () => {
    const days = classDays([row(1, { notes: [note(jog)] }), row(2, { notes: [note(beam), note(jog)] })]);
    expect(momentsOf(days, beam.activity_key).map(m => [m.day.session, m.notes.length])).toEqual([['s2', 1]]);
  });
});
describe('activities of a class', () => {
  it('the ones with most classes first, then those of the lesson that have nothing yet, each once', () => {
    const days = classDays([row(1, { notes: [note(jog)] }), row(2, { notes: [note(beam), note(beam)] }), row(3, { notes: [note(beam)] })]);
    expect(activitiesIn(days, [{ key: 'own:beam walk', name: 'Beam walk' }, { key: 'own:stretch', name: 'Stretch' }]).map(a => [a.name, a.classes, a.moments])).toEqual([['Beam walk', 2, 3], ['Jog', 1, 1], ['Stretch', 0, 0]]);
  });
  it('a line for the next class makes no moment', () => { const days = classDays([row(1, { notes: [note({ ...beam, section: 'next', student: null })] })]); expect(activitiesIn(days, [])[0]).toMatchObject({ name: 'Beam walk', moments: 0 }); });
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
    expect(namedIn(days, kids, [e('ria', 'b1'), e('dev', 'b1', '2026-11-30'), e('zoe', 'b2'), e('old', 'b1')], '2026-12-02').map(k => k.id)).toEqual(['ria']);
  });
});
describe('names of classes', () => {
  it('two with the same name are told apart by day and time; the others keep their name', () => {
    const s = (id: string, batch_id: string, starts_at: string) => ({ id, batch_id, starts_at });
    const got = classLabels([{ id: 'a', name: 'Beginners' }, { id: 'b', name: 'beginners ' }, { id: 'c', name: 'Advanced' }], [s('1', 'a', '2026-12-21T10:30:00Z'), s('2', 'b', '2026-12-22T11:30:00Z')], 'Asia/Kolkata', (name, day, time) => `${name} · ${day}, ${time}`);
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
