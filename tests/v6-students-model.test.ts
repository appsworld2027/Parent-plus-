// V6-R-24 to 27 and V6-ACT-37, 43 to 50: what the coach's taps and words become. Fictional names only.
import { describe, expect, it } from 'vitest';
import { createLibrary } from '../src/library';
import { childrenOf, classFor as choose, classesThisWeek, compose, emptyForm, fieldsOf, inClassToday, namesFrom, offersOf, onlyTheirs, repeated, tellApart, tidy, whichOf } from '../src/v6/students/model';

/** A coach who works alone, unless a test says otherwise. */
const classFor = (...[list, dates, now, ask, today, runs = [], theirs = []]: [...Parameters<typeof choose> extends [infer A, infer B, infer C, infer D, infer E, ...unknown[]] ? [A, B, C, D, E] : never, Parameters<typeof choose>[5]?, string[]?]) => choose(list, dates, now, ask, today, runs, theirs);
const t = createLibrary({ subject: 'drawing', subjectName: 'Drawing' }).text;
const kid = (id: string, name: string) => ({ id, name, age_years: null, archived_at: null });
const roster = { students: [kid('k1', 'Aarav'), kid('k2', 'Mira S'), kid('k3', 'Mira K'), { ...kid('k4', 'Gone'), archived_at: 'x' }], contacts: [],
  batches: [{ id: 'b1', name: 'Beginners', room: '', monthly_fee_paise: 0, archived_at: null }, { id: 'b2', name: 'Advanced', room: '', monthly_fee_paise: 0, archived_at: null }, { id: 'b3', name: 'Old', room: '', monthly_fee_paise: 0, archived_at: 'x' }],
  enrolments: [{ student_id: 'k1', batch_id: 'b1', starts_on: '2026-01-01', ends_on: null }, { student_id: 'k2', batch_id: 'b1', starts_on: '2026-01-01', ends_on: '2026-12-01' }, { student_id: 'k3', batch_id: 'b3', starts_on: '2026-01-01', ends_on: null }, { student_id: 'k3', batch_id: 'b2', starts_on: '2026-01-01', ends_on: null }] };
const s = (id: string, batch_id: string, starts_at: string, status: 'scheduled' | 'cancelled' = 'scheduled') => ({ id, batch_id, starts_at, ends_at: starts_at, status }) as never;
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
  it('by another coach is never chosen by itself; named, it is (QA-DEF-15089)', () => {
    const pick = (ask: Parameters<typeof classFor>[3], theirs: string[] | undefined = ['b2'], list = planned) => { const found = classFor(roster, list, NOW, ask, TODAY, [run('s2')], theirs); return found && [found.batch.id, found.session?.id]; };
    expect(pick({})).toEqual(['b1', 's1']); expect(pick({}, ['b2'], [planned[1]])).toEqual(['b1', undefined]);
    expect(pick({ session: 's2' })).toEqual(['b2', 's2']); expect(pick({ batch: 'b2' })).toEqual(['b2', 's2']); expect(pick({ student: 'k3' })).toEqual(['b2', 's2']);
  });
  it('a coach without any class of their own is never offered another coach’s; a class or a child they name is still found', () => {
    const pick = (ask: Parameters<typeof classFor>[3], theirs = ['b1', 'b2']) => { const found = classFor(roster, planned, NOW, ask, TODAY, [run('s2')], theirs); return found && [found.batch.id, found.session?.id]; };
    expect(pick({})).toBeNull(); expect(pick({ batch: 'gone' })).toBeNull();
    expect(pick({ session: 's2' })).toEqual(['b2', 's2']); expect(pick({ batch: 'b1' })).toEqual(['b1', 's1']); expect(pick({ student: 'k3' })).toEqual(['b2', 's2']);
    expect(onlyTheirs(roster, ['b1', 'b2'])).toBe(true); expect(onlyTheirs(roster, ['b2'])).toBe(false); expect(onlyTheirs(roster, undefined)).toBe(false); expect(onlyTheirs({ batches: [] }, [])).toBe(false);
  });
  it('a child in two classes: the coach’s own one, also when another coach started theirs early (QA-DEF-15089)', () => {
    const both = { ...roster, enrolments: [...roster.enrolments, { student_id: 'k1', batch_id: 'b2', starts_on: '2026-01-01', ends_on: null }] };
    expect(classFor(both, planned, NOW, { student: 'k1' }, TODAY, [run('s2')], ['b2'])?.session?.id).toBe('s1'); expect(classFor(both, [planned[1]], NOW, { student: 'k1' }, TODAY, [run('s2')], ['b2'])).toMatchObject({ batch: { id: 'b1' }, session: null });
  });
  it('it is not known who else teaches here: none is chosen by itself, a named one is, and so is the only class of a child (P413, B1)', () => {
    const both = { ...roster, enrolments: [...roster.enrolments, { student_id: 'k1', batch_id: 'b2', starts_on: '2026-01-01', ends_on: null }] }, pick = (ask: Parameters<typeof choose>[3], list = roster) => { const found = choose(list, planned, NOW, ask, TODAY, [run('s2')], undefined); return found && [found.batch.id, found.session?.id]; };
    expect(pick({})).toBeNull(); expect(pick({ student: 'k1' }, both)).toBeNull(); expect(pick({ student: 'k1' })).toEqual(['b1', 's1']); expect(pick({ session: 's2' })).toEqual(['b2', 's2']); expect(pick({ batch: 'b1' })).toEqual(['b1', 's1']);
  });
  it('a class left open by mistake does not take over from one that began after it', () => {
    const open = s('s0', 'b2', '2026-12-23T09:00:00Z'); expect(classFor(roster, [open, planned[0]], NOW, {}, TODAY, [{ session_id: 's0', started_at: '2026-12-23T09:00:00Z', ended_at: null }])?.session?.id).toBe('s1');
  });
  it('of two at once, the one the coach started comes first', () => {
    const now = { ...(planned[1] as object), ends_at: '2026-12-23T13:05:00Z' } as never, other = s('s3', 'b1', '2026-12-23T11:59:00Z'); expect(classFor(roster, [other, now], NOW, {}, TODAY, [run('s2')])?.session?.id).toBe('s2');
  });
  it('one that was ended is still the last class taught; one left open since long ago is not', () => {
    expect(classFor(roster, planned, NOW, {}, TODAY, [run('s2', '2026-12-23T11:59:00Z')])?.session?.id).toBe('s2');
    expect(classFor(roster, [s('old', 'b2', '2026-12-20T10:00:00Z'), planned[0]], NOW, {}, TODAY, [{ session_id: 'old', started_at: '2026-12-20T10:00:00Z', ended_at: null }])?.session?.id).toBe('s1');
  });
});
describe('two children with the same name (V6-R-25)', () => {
  type Kid = { id: string; name?: string; age?: number | null; at?: string; classes?: string[]; left?: boolean };
  const list = (kids: Kid[]) => ({
    students: kids.map(k => ({ id: k.id, name: k.name ?? 'Mira', age_years: k.age ?? null, archived_at: k.left ? 'x' : null, created_at: k.at })), batches: ['Clay', 'Chess'].map(name => ({ id: name, name, room: '', monthly_fee_paise: 0, archived_at: null })),
    enrolments: kids.flatMap(k => (k.classes ?? []).map(batch_id => ({ student_id: k.id, batch_id, starts_on: '2026-01-01', ends_on: null }))),
  });
  const read = (kids: Kid[], ...ids: string[]) => ids.map(tellApart(list(kids), { today: TODAY, timezone: 'Asia/Kolkata' }, t));
  const old = { id: 'z', at: '2026-11-03T10:00:00Z' }, young = { id: 'a', at: '2026-12-21T10:00:00Z' };
  it('the age, else the class, else the day they were added; everyone else keeps the plain name', () => {
    expect(read([{ id: 'x', age: 6 }, { id: 'y', name: 'mira ', age: 8 }, { id: 'w', name: 'Aarav', age: 6 }], 'x', 'y', 'w')).toEqual(['Mira, age 6', 'mira, age 8', 'Aarav']);
    expect(read([{ ...old, age: 6, classes: ['Clay'] }, { ...young, age: 6, classes: ['Chess'] }], 'z', 'a')).toEqual(['Mira, Clay', 'Mira, Chess']);
    expect(read([{ ...old, classes: ['Clay'] }, { ...young, classes: ['Clay'] }], 'z', 'a')).toEqual(['Mira, added 3 Nov 2026', 'Mira, added 21 Dec 2026']);
  });
  it('a child added, renamed, moved or gone never gives one child what another was called', () => {
    const twins = [{ id: 'm', at: '2026-12-21T10:00:00Z' }, { id: 'k', at: '2026-12-21T10:05:00Z' }], was = read(twins, 'm', 'k'); expect(was).toEqual(['Mira, added 21 Dec 2026, child 1', 'Mira, added 21 Dec 2026, child 2']);
    for (const more of [[{ id: '0', at: '2026-12-21T11:00:00Z' }], [{ id: '0', at: '2026-12-23T10:00:00Z' }], [{ id: '0', at: '2025-01-01T10:00:00Z' }], [{ id: '0', age: 7, at: '2025-01-01T10:00:00Z' }]]) expect(read([...more, ...twins], 'm', 'k')).toEqual(was);
    expect(read([{ ...twins[0], left: true }, twins[1], { id: '0', at: '2026-12-23T10:00:00Z' }], 'k')).toEqual([was[1]]);
    const kids: Kid[] = [{ ...old, classes: ['Clay'] }, { ...young, classes: ['Clay'] }], before = read(kids, 'z', 'a');
    for (const after of [read([...kids, { id: '0', at: '2026-12-22T10:00:00Z', classes: ['Chess'] }], 'z', 'a'), read([{ ...old, classes: ['Chess'] }, kids[1]], 'z', 'a'), read([{ ...old, age: 9 }, kids[1]], 'z', 'a')]) { expect(after[0]).not.toBe(before[1]); expect(after[1]).not.toBe(before[0]); }
  });
  it('is the same in whatever order the list came; without a date the number is all there is', () => {
    expect(read([young, old], 'z', 'a')).toEqual(read([old, young], 'z', 'a')); expect(read([{ id: 'x2' }, { id: 'x1' }], 'x1', 'x2')).toEqual(['Mira, child 1', 'Mira, child 2']);
    expect(read([old, { ...young, left: true }], 'z')).toEqual(['Mira']); expect(read([old], 'nobody')).toEqual(['']);
  });
});
describe('QA-DEF-14004: children of one name', () => {
  const twins = [{ id: 'z', name: 'Tara', created_at: '2026-12-21T10:00:00Z' }, { id: 'a', name: 'Tara', created_at: '2026-12-21T10:05:00Z' }, { id: 'm', name: 'Om', created_at: '2026-12-21T10:01:00Z' }].map(k => ({ ...k, age_years: null, archived_at: null }));
  const list = { students: twins, contacts: [], batches: [{ id: 'b', name: 'Clay', room: '', monthly_fee_paise: 0, archived_at: null }], enrolments: twins.map(k => ({ student_id: k.id, batch_id: 'b', starts_on: '2026-01-01', ends_on: null })) } as never;
  it('child 1 stands above child 2, on Students and in the class, whatever their ids', () => {
    const name = tellApart(list, { today: TODAY, timezone: 'Asia/Kolkata' }, t), want = ['Om', 'Tara, added 21 Dec 2026, child 1', 'Tara, added 21 Dec 2026, child 2'];
    expect(childrenOf(list, TODAY).map(k => name(k.id))).toEqual(want); expect(inClassToday(list, 'b', TODAY).map(k => name(k.id))).toEqual(want);
  });
});
describe('the message', () => {
  it('is V6’s own, word for word', () => {
    expect(compose({ ...emptyForm(), skills: ['Colour mixing'], conf: 'Steady', eff: 'Good', topic: idea.topic, next: 'keep practising' }, idea, null, t)?.text)
      .toBe('Today the group worked on shapes to characters. Skills we saw: colour mixing. Confidence: steady. Effort: good. Next: keep practising. Try at home: Draw one circle and turn it into three things.');
    expect(compose({ ...emptyForm('k1'), conf: 'Strong', milestone: 'Drew a character.', topic: idea.topic, next: 'Practise shapes to characters' }, idea, 'Aarav', t)?.text).toBe('Aarav worked on shapes to characters. Confidence: strong. Milestone: Drew a character. Next: Practise shapes to characters. Try at home: Draw one circle and turn it into three things.');
  });
  it('says nothing the coach did not choose: no default skill, confidence or effort (V6-R-27)', () => {
    expect(compose(emptyForm(), { topic: '', home: '' }, null, t)).toBeNull();
    expect(compose(emptyForm(), idea, null, t)!.text).toBe(`Try at home: ${idea.home}`);
    const text = compose({ ...emptyForm(), topic: 'Circles', home: '', next: '' }, idea, null, t)!.text;
    expect(text).toBe('Today the group worked on circles.');
  });
  it('Type keeps every word and only tidies', () => {
    expect(tidy('  aarav  tried hard ')).toBe('Aarav tried hard.'); expect(tidy('Well done!')).toBe('Well done!'); expect(tidy(' … ')).toBe('');
    expect(compose({ ...emptyForm(), mode: 'type', text: 'we drew cats', skills: ['Focus'] }, idea, null, t)?.text).toBe('We drew cats.'); expect(compose({ ...emptyForm(), mode: 'type', skills: ['Focus'] }, idea, null, t)).toBeNull();
  });
  it('a topic and a next step nobody took stay out of the message, whatever else was chosen (V6.6-CHG-52)', () => {
    for (const next of [undefined, 'Try a light and a dark shade']) for (const child of [null, 'Aarav']) expect(compose({ ...emptyForm(), skills: ['Colour mixing'] }, { ...idea, home: '', next }, child, t)!.text).toBe('Skills we saw: colour mixing.');
    expect(fieldsOf(emptyForm(), idea)).toMatchObject({ topic: '', next: '' }); expect(offersOf(emptyForm(), idea, t)).toEqual({ topic: 'Shapes to characters', next: 'Practise shapes to characters' });
  });
  it('taken as offered, they go out and are known as the app’s own words; changed, they are the coach’s (QA-DEF-15020)', () => {
    const offered = { topic: 'Vegetables', home: '', next: 'Say it in Hindi to a friend' }, took = compose({ ...emptyForm(), next: offered.next }, offered, null, t)!; expect(took).toMatchObject({ text: 'Next: Say it in Hindi to a friend.', own: ['Next: Say it in Hindi to a friend.'] });
    expect(compose({ ...emptyForm(), next: 'Say it in Hindi to Zubin' }, offered, null, t)!.own).toEqual([]);
  });
  it('taking the grey topic leaves the course’s own next step in its place (P358, M1)', () => expect(offersOf({ ...emptyForm(), topic: 'Vegetables' }, { topic: 'Vegetables', home: '', next: 'Say it in Hindi to a friend' }, t).next).toBe('Say it in Hindi to a friend'));
  it('the next step that is offered follows the topic the coach wrote', () => { expect(offersOf({ ...emptyForm(), topic: 'Lines' }, idea, t).next).toBe('Practise lines'); expect(fieldsOf({ ...emptyForm(), topic: 'Lines' }, idea).next).toBe(''); });
});
describe('an unclear name is asked, not guessed', () => {
  it('offers the children who share it, or everyone', () => {
    const kids = roster.students.slice(0, 3); expect(whichOf('Mira did really well', kids)).toMatchObject({ name: 'Mira', kids: [{ id: 'k2' }, { id: 'k3' }] }); expect(whichOf('Someone was brave', kids)).toMatchObject({ name: null, kids });
  });
});
describe('the week', () => {
  it('QA-DEF-14204: feedback on one class sent in the evening and after midnight is one class; the next class is another; a cancelled one is none', () => {
    const c = (id: string, starts_at: string, status: 'scheduled' | 'cancelled' = 'scheduled') => ({ id, batch_id: 'b1', starts_at, status }), sent = (...at: string[]) => at.map(recorded_at => ({ batch_id: 'b1', recorded_at }));
    const plan = [c('mon', '2026-12-21T10:30:00Z'), c('tue', '2026-12-22T03:30:00Z', 'cancelled'), c('wed', '2026-12-23T10:30:00Z')], count = (at: string[], sessions = plan) => classesThisWeek(sent(...at), new Date('2026-12-23T12:00:00Z'), 'Asia/Kolkata', sessions);
    expect(count(['2026-12-21T16:00:00Z', '2026-12-21T19:30:00Z'])).toBe(1); expect(count(['2026-12-21T16:00:00Z', '2026-12-22T05:00:00Z'])).toBe(1); expect(count(['2026-12-21T16:00:00Z', '2026-12-23T11:45:00Z'])).toBe(2);
    expect(count(['2026-12-21T16:00:00Z', '2026-12-21T19:30:00Z'], []), 'without a timetable each day counts, as before').toBe(2);
  });
  it('one class on one day counts once; last week does not count', () => expect(classesThisWeek([{ batch_id: 'b1', recorded_at: '2026-12-21T10:00:00Z' }, { batch_id: 'b1', recorded_at: '2026-12-21T11:00:00Z' }, { batch_id: 'b2', recorded_at: '2026-12-22T11:00:00Z' }, { batch_id: 'b1', recorded_at: '2026-12-20T10:00:00Z' }], new Date(NOW), 'Asia/Kolkata')).toBe(2));
});

describe('a paused child', () => {
  const at = (paused_from: string, paused_until: string | null, cancelled_at: string | null = null) => ({ ...roster, enrolments: [{ id: 'e1', student_id: 'k1', batch_id: 'b1', starts_on: '2026-01-01', ends_on: null }, { id: 'e2', student_id: 'k2', batch_id: 'b1', starts_on: '2026-01-01', ends_on: null }, { id: 'e3', student_id: 'k1', batch_id: 'b2', starts_on: '2026-01-01', ends_on: null }], pauses: [{ enrolment_id: 'e1', paused_from, paused_until, cancelled_at }] });
  const ids = (r: ReturnType<typeof at>, batch = 'b1') => inClassToday(r, batch, TODAY).map(k => k.id);
  it('is not offered for feedback in that class while paused; is in another class, and is again after it', () => {
    expect(ids(at('2026-12-20', null))).toEqual(['k2']); expect(ids(at(TODAY, TODAY))).toEqual(['k2']); expect(ids(at('2026-12-20', null), 'b2')).toEqual(['k1']);
    for (const r of [at('2026-12-01', '2026-12-22'), at('2026-12-24', null), at('2026-12-20', null, 'x')]) expect(ids(r)).toEqual(['k1', 'k2']);
  });
  it('keeps the class on their page, and is marked where a waiting note may already be theirs', () => {
    const r = at('2026-12-20', null); expect(childrenOf(r, TODAY)[0].classes.map(c => c.id)).toEqual(['b1', 'b2']);
    expect(inClassToday(r, 'b1', TODAY, true)).toEqual([{ id: 'k1', name: 'Aarav', paused: true }, { id: 'k2', name: 'Mira S' }]);
  });
});
