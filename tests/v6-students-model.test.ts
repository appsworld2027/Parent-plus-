// V6-R-24 to 27 and V6-ACT-37, 43 to 50: what the coach's taps and words become. Fictional names only.
import { describe, expect, it } from 'vitest';
import { createLibrary } from '../src/library';
import { childrenOf, classFor, classesThisWeek, compose, emptyForm, fieldsOf, inClassToday, namesFrom, progressOf, repeated, tellApart, tidy, whichOf } from '../src/v6/students/model';

const t = createLibrary({ subject: 'drawing', subjectName: 'Drawing' }).text;
const kid = (id: string, name: string) => ({ id, name, age_years: null, archived_at: null });
const roster = { students: [kid('k1', 'Aarav'), kid('k2', 'Mira S'), kid('k3', 'Mira K'), { ...kid('k4', 'Gone'), archived_at: 'x' }], contacts: [],
  batches: [{ id: 'b1', name: 'Beginners', room: '', monthly_fee_paise: 0, archived_at: null }, { id: 'b2', name: 'Advanced', room: '', monthly_fee_paise: 0, archived_at: null }, { id: 'b3', name: 'Old', room: '', monthly_fee_paise: 0, archived_at: 'x' }],
  enrolments: [{ student_id: 'k1', batch_id: 'b1', starts_on: '2026-01-01', ends_on: null }, { student_id: 'k2', batch_id: 'b1', starts_on: '2026-01-01', ends_on: '2026-12-01' }, { student_id: 'k3', batch_id: 'b3', starts_on: '2026-01-01', ends_on: null }, { student_id: 'k3', batch_id: 'b2', starts_on: '2026-01-01', ends_on: null }] };
const s = (id: string, batch_id: string, starts_at: string, status = 'scheduled') => ({ id, batch_id, starts_at, ends_at: starts_at, status }) as never;
const TODAY = '2026-12-23', NOW = Date.parse('2026-12-23T12:00:00Z'), idea = { topic: 'Shapes to characters', home: 'Draw one circle and turn it into three things.' };

describe('names', () => {
  it('one per line; list numbers go; equal names stay two children', () => expect(namesFrom(' 1. Aarav \r\n\n• Mira  S\nMira S\n')).toEqual(['Aarav', 'Mira S', 'Mira S']));
  it('says which name is there twice, in the new names or on the list', () => {
    expect(repeated(['Aarav', 'mira s', 'Mira  S'], [])).toBe('Mira  S'); expect(repeated(['Aarav'], ['aarav'])).toBe('Aarav'); expect(repeated(['A', 'B'], ['C'])).toBeNull();
  });
});
describe('classes', () => {
  it('a child who left a class, or whose class is archived, is not in it', () => expect(childrenOf(roster, TODAY).map(c => [c.name, c.classes.map(x => x.name).join()])).toEqual([['Aarav', 'Beginners'], ['Mira K', 'Advanced'], ['Mira S', '']]));
  it('children are in name order whatever order the server gives, numbers as numbers and capitals or accents aside; the same name stays in one order', () => {
    const names = ['Zoya', 'Child 10', 'child 2', 'Émile', 'Esha', 'Aarav'], students = [...names.map((n, i) => kid(`n${i}`, n)), kid('y', 'Mira'), kid('x', 'Mira')];
    const mixed = { ...roster, students, enrolments: students.map(c => ({ student_id: c.id, batch_id: 'b1', starts_on: '2026-01-01', ends_on: null })) as never };
    const want = ['Aarav n5', 'child 2 n2', 'Child 10 n1', 'Émile n3', 'Esha n4', 'Mira x', 'Mira y', 'Zoya n0'], told = (l: { id: string; name: string }[]) => l.map(c => `${c.name} ${c.id}`);
    expect(told(childrenOf(mixed, TODAY))).toEqual(want); expect(told(inClassToday(mixed, 'b1', TODAY))).toEqual(want); expect(told(childrenOf({ ...mixed, students: [...students].reverse() }, TODAY))).toEqual(want);
    expect(students[0].name).toBe('Zoya'); // the list it was given is not changed
  });
  const sessions = [s('s1', 'b1', '2026-12-21T10:00:00Z'), s('s2', 'b2', '2026-12-23T10:00:00Z'), s('s3', 'b1', '2026-12-23T11:00:00Z', 'cancelled'), s('s4', 'b1', '2026-12-24T10:00:00Z')];
  it('feedback is about the class that started last, unless one was chosen', () => {
    expect(classFor(roster, sessions, NOW, {}, TODAY)?.session?.id).toBe('s2'); expect(classFor(roster, sessions, NOW, { batch: 'b1' }, TODAY)?.session?.id).toBe('s1');
    expect(classFor(roster, sessions, NOW, { student: 'k1' }, TODAY)?.batch.name).toBe('Beginners'); expect(classFor(roster, sessions, NOW, { student: 'k2' }, TODAY)).toBeNull();
    expect(classFor(roster, [], NOW, {}, TODAY)).toEqual({ batch: { id: 'b1', name: 'Beginners' }, session: null }); expect(classFor({ ...roster, batches: [] }, [], NOW, {}, TODAY)).toBeNull();
  });
});
describe('a class started early', () => {
  const planned = [s('s1', 'b1', '2026-12-23T11:00:00Z'), s('s2', 'b2', '2026-12-23T12:05:00Z')], run = (session_id: string, ended_at: string | null = null) => ({ session_id, started_at: '2026-12-23T11:58:00Z', ended_at });
  it('is the class the feedback is about, until it is ended', () => {
    expect(classFor(roster, planned, NOW, {}, TODAY)?.session?.id).toBe('s1'); expect(classFor(roster, planned, NOW, {}, TODAY, [run('s2')])?.session?.id).toBe('s2');
    expect(classFor(roster, planned, NOW, { batch: 'b2' }, TODAY, [run('s2')])?.session?.id).toBe('s2'); expect(classFor(roster, planned, NOW, { student: 'k3' }, TODAY, [run('s2')])?.session?.id).toBe('s2');
    expect(classFor(roster, planned, NOW, { session: 's1' }, TODAY, [run('s2')])?.session?.id).toBe('s1');
  });
  it('one that was ended is still the last class taught; one left open since long ago is not', () => {
    expect(classFor(roster, planned, NOW, {}, TODAY, [run('s2', '2026-12-23T11:59:00Z')])?.session?.id).toBe('s2');
    expect(classFor(roster, [s('old', 'b2', '2026-12-20T10:00:00Z'), planned[0]], NOW, {}, TODAY, [{ session_id: 'old', started_at: '2026-12-20T10:00:00Z', ended_at: null }])?.session?.id).toBe('s1');
  });
});
describe('two children with the same name (V6-R-25)', () => {
  const two = (a: number | null, b: number | null) => tellApart([{ id: 'x1', name: 'Mira', age_years: a }, { id: 'x2', name: 'mira ', age_years: b }, { id: 'x3', name: 'Aarav', age_years: 6 }], t);
  it('the age tells them apart, else a number; everyone else keeps the plain name', () => {
    expect(['x1', 'x2', 'x3'].map(two(6, 8))).toEqual(['Mira, age 6', 'mira, age 8', 'Aarav']); expect(['x1', 'x2'].map(two(6, 6))).toEqual(['Mira, child 1', 'mira, child 2']); expect(['x1', 'x2'].map(two(null, 8))).toEqual(['Mira, child 1', 'mira, child 2']);
  });
  it('is the same on every screen, in whatever order the list came; a child off the list does not count', () => {
    const kids = [{ id: 'x2', name: 'Mira', age_years: null }, { id: 'x1', name: 'Mira', age_years: null }]; expect(tellApart(kids, t)('x1')).toBe('Mira, child 1'); expect(tellApart([...kids].reverse(), t)('x1')).toBe('Mira, child 1');
    expect(tellApart([kids[0], { ...kids[1], archived_at: 'x' }], t)('x2')).toBe('Mira'); expect(tellApart(kids, t)('nobody')).toBe('');
  });
});
describe('the message', () => {
  it('is V6’s own, word for word', () => {
    expect(compose({ ...emptyForm(), skills: ['Colour mixing'], conf: 'Steady', eff: 'Good', next: 'keep practising' }, idea, null, t)?.text)
      .toBe('Today the group worked on shapes to characters. Skills we saw: colour mixing. Confidence: steady, effort: good. Next: keep practising. Try at home: Draw one circle and turn it into three things.');
    expect(compose({ ...emptyForm('k1'), conf: 'Strong', milestone: 'Drew a character.' }, idea, 'Aarav', t)?.text).toBe('Aarav worked on shapes to characters. Confidence: strong. Milestone: Drew a character. Next: Practise shapes to characters. Try at home: Draw one circle and turn it into three things.');
  });
  it('says nothing the coach did not choose: no default skill, confidence or effort (V6-R-27)', () => {
    expect(compose(emptyForm(), { topic: '', home: '' }, null, t)).toBeNull();
    expect(compose(emptyForm(), idea, null, t)!.text).not.toMatch(/Skills|Confidence|effort/);
    const text = compose({ ...emptyForm(), topic: 'Circles', home: '', next: '' }, idea, null, t)!.text;
    expect(text).toBe('Today the group worked on circles.');
  });
  it('Type keeps every word and only tidies', () => {
    expect(tidy('  aarav  tried hard ')).toBe('Aarav tried hard.'); expect(tidy('Well done!')).toBe('Well done!'); expect(tidy(' … ')).toBe('');
    expect(compose({ ...emptyForm(), mode: 'type', text: 'we drew cats', skills: ['Focus'] }, idea, null, t)?.text).toBe('We drew cats.'); expect(compose({ ...emptyForm(), mode: 'type', skills: ['Focus'] }, idea, null, t)).toBeNull();
  });
  it('the next step follows the topic until the coach writes one', () => { expect(fieldsOf({ ...emptyForm(), topic: 'Lines' }, idea, t).next).toBe('Practise lines'); expect(fieldsOf({ ...emptyForm(), topic: 'Lines', next: '' }, idea, t).next).toBe(''); });
});
describe('an unclear name is asked, not guessed', () => {
  it('offers the children who share it, or everyone', () => {
    const kids = roster.students.slice(0, 3); expect(whichOf('Mira did really well', kids)).toMatchObject({ name: 'Mira', kids: [{ id: 'k2' }, { id: 'k3' }] }); expect(whichOf('Someone was brave', kids)).toMatchObject({ name: null, kids });
  });
});
describe('progress and the week', () => {
  it('counts skills seen once, only those of the subject; the newest milestone leads', () => {
    const facts = [{ skills: ['Focus', 'Juggling'], milestone: 'First', at: '2026-01-01' }, { skills: ['focus', 'Confidence'], milestone: '', at: '2026-02-01' }];
    expect(progressOf(facts, ['Focus', 'Confidence', 'Fine motor'])).toEqual({ done: 2, total: 3, headline: 'First' }); expect(progressOf([], ['Focus'])).toEqual({ done: 0, total: 1, headline: null });
  });
  it('one class on one day counts once; last week does not count', () => expect(classesThisWeek([{ batch_id: 'b1', recorded_at: '2026-12-21T10:00:00Z' }, { batch_id: 'b1', recorded_at: '2026-12-21T11:00:00Z' }, { batch_id: 'b2', recorded_at: '2026-12-22T11:00:00Z' }, { batch_id: 'b1', recorded_at: '2026-12-20T10:00:00Z' }], new Date(NOW), 'Asia/Kolkata')).toBe(2));
});
