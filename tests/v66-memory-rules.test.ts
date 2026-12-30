// Every sentence of 10-V6.6-CHANGES 4.5 at its edge. Fictional children.
import { describe, expect, it } from 'vitest';
import type { ClassMemoryRow, NoteLineOut, ReflectionOut, SkillValue } from '../src/contracts/classReview';
import { shipped as t } from '../src/library';
import { actsOf, childClasses, childNotes, classDays, covered, coveredLine, dotsOf, everyone, forChildPage, keepsComingUp, lastTime, mentions, needsAttention, newAcross, nextFor, ownRow, rememberFor, skillsOf, sourceOf, thenAndNow, toParent, waitingReviews, whatWorks, type ClassDay } from '../src/v6/memory/rules';

const RIA = 'ria', DEV = 'dev';
let n = 0;
const note = (o: Partial<NoteLineOut> = {}): NoteLineOut => ({ id: `n${++n}`, section: 'student', student: RIA, student_name: 'Ria', activity_key: null, activity_name: null, worked: null, body: 'Tried again', source: 'said', quote: null, at_seconds: null, edited: false, safety: null, capture: null, created_at: `2026-12-01T10:${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}Z`, skills: [], ...o });
const skill = (value: SkillValue, name = 'Balance', o: Partial<NoteLineOut> = {}) => note({ skills: [{ pack: 'gymnastics', skill: name, value }], body: `${name} ${value}`, ...o });
const you = (theme: string | null, body = 'I talked too long'): ReflectionOut => ({ id: `y${++n}`, body, theme, source: 'said', quote: null, at_seconds: null, capture: null, created_at: '2026-12-01T10:00:00Z' });
const row = (day: number, o: Partial<ClassMemoryRow> = {}): ClassMemoryRow => ({ session_id: `s${day}`, batch_id: 'b1', class_name: 'Saplings', starts_at: `2026-12-${String(day).padStart(2, '0')}T10:30:00Z`, ends_at: `2026-12-${String(day).padStart(2, '0')}T11:30:00Z`, cancelled: false, coach_id: 'c1', coach_name: 'Asha', mine: true, review: null, notes: [], reflections: [], done: [], ...o });
const review = (o = {}) => ({ id: `r${++n}`, revision: 1, mode: 'voice' as const, seconds: 40, aim: null, pace: null, topic: null, course: null, course_month: null, course_week: null, lesson: null, saved_at: '2026-12-01T12:00:00Z', ...o });
/** One class for each value, oldest first; '-' is a class that did not note the skill. */
const days = (values: string): ClassDay[] => classDays([...values].map((v, i) => row(i + 1, { notes: v === '-' ? [note()] : [skill(v === 'u' ? 'up' : 'work')] })).reverse());
const said = (values: string) => { const s = skillsOf(childNotes(days(values), RIA), t)[0]; return s && [s.kind, s.sentence]; };

describe('what a class is', () => {
  it('a date with a saved review or a kept moment, oldest first; only ticks are no class', () => {
    const d = classDays([row(3, { review: review() }), row(2, { done: [{ key: 'own:beam', name: 'Beam' }] }), row(1, { notes: [note()] })]);
    expect(d.map(x => [x.session, x.reviewed])).toEqual([['s1', false], ['s3', true]]);
  });
  it('one date reviewed by two coaches is one class', () => {
    const two = [row(1, { notes: [skill('work')] }), row(1, { coach_id: 'c2', mine: false, notes: [skill('work')] }), row(2, { notes: [skill('work')] })];
    expect(classDays(two)).toHaveLength(2); expect(skillsOf(childNotes(classDays(two), RIA), t)[0].sentence).toBe('Noted in 2 classes. Too early to see a pattern');
  });
});

describe('a skill of a child', () => {
  it.each([
    ['w', 'early', 'Noted in 1 class. Too early to see a pattern'],
    ['ww', 'early', 'Noted in 2 classes. Too early to see a pattern'],
    ['uu', 'early', 'Noted in 2 classes. Too early to see a pattern'],
    ['www', 'work', 'Needed practice in 3 classes'],
    ['uwww', 'work', 'Needed practice in 3 classes'],
    ['wuwww', 'work', 'Needed practice in 4 classes'],
    ['wuu', 'up', 'Was hard at first, going better in the last 2 classes'],
    ['uwuu', 'up', 'Was hard at first, going better in the last 2 classes'],
    ['uuu', 'up', 'Going well in 3 classes'],
    ['wwu', 'mixed', 'Up and down so far'],
    ['uuw', 'mixed', 'Up and down so far'],
    ['uww', 'mixed', 'Up and down so far'],
    ['wuw', 'mixed', 'Up and down so far'],
    ['w--w', 'early', 'Noted in 2 classes. Too early to see a pattern'],
    ['w-w-w', 'work', 'Needed practice in 3 classes'],
  ])('%s: %s', (values, kind, sentence) => expect(said(values)).toEqual([kind, sentence]));
  it('two notes on one date count once, and the newer one counts', () => {
    const d = classDays([row(1, { notes: [skill('work', 'Balance', { created_at: '2026-12-01T11:00:00Z' }), skill('up', 'balance', { created_at: '2026-12-01T12:00:00Z' })] })]);
    const s = skillsOf(childNotes(d, RIA), t); expect(s).toHaveLength(1); expect(s[0].seen.map(x => x.value)).toEqual(['up']);
  });
  it('another child changes nothing', () => expect(skillsOf(childNotes(classDays([row(1, { notes: [skill('work', 'Balance', { student: DEV })] })]), RIA), t)).toEqual([]));
  it('dots: the last five classes, also those without a note', () => { const d = days('uw-wu-'), s = skillsOf(childNotes(d, RIA), t)[0]; expect(dotsOf(s, d)).toEqual(['work', null, 'work', 'up', null]); });
  it('never a score, a rank or "mastered"', () => { for (const v of ['w', 'www', 'wuu', 'uuu', 'wuw']) expect(said(v)!.join()).not.toMatch(/%|score|rank|master|best/i); });
});

describe('then and now', () => {
  it('needs two different classes', () => {
    expect(thenAndNow(childNotes(days('w'), RIA))).toBeNull();
    expect(thenAndNow(childNotes(classDays([row(1, { notes: [skill('work'), skill('up')] })]), RIA))).toBeNull();
    const two = thenAndNow(childNotes(days('wu'), RIA)); expect([two?.skill, two?.then.value, two?.now.value, two?.then.session, two?.now.session]).toEqual(['Balance', 'work', 'up', 's1', 's2']);
  });
  it('prefers one that went from hard to well; Engagement last', () => {
    const d = classDays([row(1, { notes: [skill('up', 'Engagement'), skill('up', 'Focus'), skill('work', 'Strength')] }), row(2, { notes: [skill('up', 'Engagement'), skill('up', 'Focus')] }), row(3, { notes: [skill('up', 'Engagement'), skill('up', 'Focus'), skill('up', 'Strength')] })]);
    expect(thenAndNow(childNotes(d, RIA))?.skill).toBe('Strength'); expect(thenAndNow(childNotes(d, RIA), ['engagement', 'focus'])?.skill).toBe('Focus');
  });
  it('a line with a safety word is not shown as progress', () => expect(thenAndNow(childNotes(classDays([row(1, { notes: [skill('work', 'Balance', { safety: 'injury' })] }), row(2, { notes: [skill('up')] })]), RIA))).toBeNull());
});

describe('class history', () => {
  it('needs attention: only the newest three all "needs practice"', () => {
    for (const [v, k] of [['ww', 0], ['www', 1], ['wwwu', 0], ['uww', 0]] as const) expect(needsAttention(days(v), t)).toHaveLength(k);
    expect(needsAttention(days('www'), t)[0]).toMatchObject({ student: RIA, name: 'Ria', skill: 'Balance', sentence: 'Needed practice in 3 classes' });
  });
  const beam = (worked: boolean | null) => note({ section: 'class', student: null, activity_key: 'own:beam walk', activity_name: 'Beam walk', worked, body: 'Beam walk' });
  it('what works: at least twice, on two dates', () => {
    expect(whatWorks(classDays([row(1, { notes: [beam(true), beam(true)] })]))).toEqual([]);
    const a = actsOf(classDays([row(1, { notes: [beam(true)] }), row(2, { notes: [beam(true)] }), row(3, { notes: [beam(false)] }), row(4, { notes: [beam(null)] })]))[0];
    expect([a.worked, a.not, a.classes, a.name]).toEqual([2, 1, 4, 'Beam walk']);
    expect(whatWorks(classDays([row(1, { notes: [beam(true)] }), row(2, { notes: [beam(true)] })]))).toHaveLength(1);
  });
  it('covered: only that week of that month of that course, aim reached or partly', () => {
    const r = (d: number, aim: 'yes' | 'part' | 'no' | null, o = {}) => row(d, { review: review({ aim, course: 'gymnastics', course_month: 1, course_week: 2, ...o }) });
    const d = classDays([r(1, 'yes'), r(2, 'part'), r(3, 'no'), r(4, null), r(5, 'yes', { course_month: 2 }), r(6, 'yes', { course: 'football' }), r(7, 'yes', { course_week: 1 })]);
    expect(covered(d, { course: 'gymnastics', month: 1, week: 2 })).toBe(2); expect(covered(d, { course: 'gymnastics', month: 1, week: 3 })).toBe(0);
  });
});

describe('my teaching', () => {
  const themed = (list: (string | null)[]) => classDays(list.map((x, i) => row(i + 1, { reflections: x ? [you(x), you(x)] : [], review: review() })));
  it('the same theme in three classes; praise is not listed', () => {
    const long = 'Explaining for too long', well = 'What went well';
    expect(keepsComingUp(themed([long, long]), t)).toEqual([]);
    const k = keepsComingUp(themed([long, null, long, long]), t); expect(k.map(x => [x.theme, x.sentence, x.days.length])).toEqual([[long, 'You said this after 3 of your last 4 classes', 3]]);
    expect(keepsComingUp(themed([well, well, well, well]), t)).toEqual([]);
  });
  it('another coach\'s classes are not mine', () => {
    const d = classDays([1, 2, 3].map(i => row(i, { mine: false, coach_id: 'c2', reflections: [you('Timing')], notes: [note()] })));
    expect(keepsComingUp(d, t)).toEqual([]); expect(mentions(d, [{ id: RIA, name: 'Ria' }])).toEqual({ classes: 0, children: [{ id: RIA, name: 'Ria', count: 0 }] });
  });
  it('who the notes mention: a count of the last five classes, in the order of the list', () => {
    const d = classDays([1, 2, 3, 4, 5, 6].map(i => row(i, { notes: i % 2 ? [note(), note()] : [note({ student: DEV })] })));
    expect(mentions(d, [{ id: RIA, name: 'Ria' }, { id: DEV, name: 'Dev' }, { id: 'zoya', name: 'Zoya' }])).toEqual({ classes: 5, children: [{ id: DEV, name: 'Dev', count: 3 }, { id: RIA, name: 'Ria', count: 2 }, { id: 'zoya', name: 'Zoya', count: 0 }] });
  });
  // QA-DEF-15060: a quick note for the class names a child in its words only.
  const all = [{ id: RIA, name: 'Ria Rao' }, { id: DEV, name: 'Dev Shah' }], about = (body: string, o = {}) => note({ section: 'class', student: null, student_name: null, body, ...o }), count = (rows: ClassMemoryRow[], list = all, known = all) => Object.fromEntries(mentions(classDays(rows), list, known).children.map(c => [c.id, c.count]));
  it('a child named in the words of a class note is mentioned, once a class however often', () => {
    expect(count([row(1, { notes: [about('Dev Shah mixed two colours')] })])).toEqual({ ria: 0, dev: 1 });
    expect(count([row(1, { notes: [about('Dev and Ria built a tower'), about('Dev helped to clean up'), note({ student: DEV })] }), row(2, { notes: [about('Good energy')] })])).toEqual({ ria: 1, dev: 1 });
  });
  it('another coach\'s words, and a child who is not on the list, are not counted', () => {
    expect(count([row(1, { notes: [note()] }), row(1, { mine: false, coach_id: 'c2', notes: [about('Dev mixed two colours')] })])).toEqual({ ria: 1, dev: 0 });
    expect(count([row(1, { notes: [about('Dev mixed two colours')] })], [all[0]])).toEqual({ ria: 0 });
  });
  it('one first name, two children: nobody is guessed; the full name says who; one from another class does not hide the one of this class', () => {
    const w = { id: 'w', name: 'Mira Wren' }, p = { id: 'p', name: 'Mira Plover' }, two = [w, p];
    expect(count([row(1, { notes: [about('Mira mixed two colours')] })], two, two)).toEqual({ w: 0, p: 0 });
    expect(count([row(1, { notes: [about('Mira Plover mixed two colours')] })], two, two)).toEqual({ w: 0, p: 1 });
    expect(count([row(1, { notes: [about('Mira Plover mixed two colours')] })], [w], two)).toEqual({ w: 0 });
    expect(count([row(1, { notes: [about('Mira mixed two colours')] })], [w], two)).toEqual({ w: 1 });
  });
  it('an idea for the next class, and a reflection, mention nobody, as in V6', () => {
    expect(count([row(1, { notes: [note({ section: 'next', student: null, body: 'Give Dev more time on colour', source: 'ai_idea' }), about('Good energy')], reflections: [you(null, 'I rushed Dev')] })])).toEqual({ ria: 0, dev: 0 });
  });
  it('one line ends where the next begins: names never join over two lines, and each counts for its own class', () => {
    const w = { id: 'w', name: 'Mira Wren' }, p = { id: 'p', name: 'Mira Plover' }, two = [w, p, ...all];
    expect(count([row(1, { notes: [about('Good work by Mira'), about('Wren feathers were drawn')] })], two, two)).toMatchObject({ p: 0 });
    expect(count([row(1, { notes: [about('Good work by Dev'), about('Ria sang')] }), row(2, { notes: [about('Dev sang')] }), row(3, { notes: [about('Good energy')] })], two, two)).toMatchObject({ dev: 2, ria: 1 });
    expect(count([row(1, { notes: [note({ student: 'w', body: 'Mira tried again' })] })], [p], two)).toEqual({ p: 0 });
  });
});

describe('before the next class', () => {
  const next = (body: string, o = {}) => note({ section: 'next', student: null, body, source: 'ai_idea', ...o });
  it('the ideas of the newest class that has any, at most four', () => {
    const d = classDays([row(1, { notes: [next('Old')] }), row(2, { notes: ['a', 'b', 'c', 'd', 'e'].map(x => next(x)) }), row(3, { notes: [note()] })]);
    expect(rememberFor(d, t).ideas.map(i => i.body)).toEqual(['a', 'b', 'c', 'd']);
  });
  it('an idea with a safety word does not come back here (P354)', () => { const d = classDays([row(1, { notes: [next('Keep the hall door shut')] }), row(2, { notes: [next('He was hurt, watch him', { safety: 'injury' }), next('Start with music')] }), row(3, { notes: [next('She was crying', { safety: 'distress' })] })]); expect(rememberFor(d, t).ideas.map(i => i.body)).toEqual(['Start with music']); });
  it('up to three children whose newest note on a skill was "needs practice", never Engagement, never a safety line', () => {
    const child = (id: string, v: SkillValue, day: number, name = 'Balance', o = {}) => row(day, { notes: [skill(v, name, { student: id, student_name: id, ...o })] });
    const d = classDays([child('a', 'work', 1), child('b', 'work', 2), child('c', 'work', 3), child('d', 'work', 4), child('e', 'up', 5), child('f', 'work', 6, 'Engagement'), child('g', 'work', 7, 'Balance', { safety: 'injury' })]);
    expect(rememberFor(d, t).children.map(c => c.student)).toEqual(['d', 'c', 'b']);
  });
  it('M7 (P358) a child who left the class takes no place', () => {
    const d = classDays([1, 2, 3].map(i => row(i, { notes: [skill('work'), skill('work', 'Balance', { student: DEV, student_name: 'Dev' })] }))), here = new Set([DEV]);
    expect(rememberFor(d, t, here).children.map(c => c.student)).toEqual([DEV]); expect(needsAttention(d, t, here).map(c => c.student)).toEqual([DEV]);
  });
  it('last time at an activity: the newest line there of an earlier class', () => {
    const at = (body: string, o = {}) => note({ section: 'class', student: null, activity_key: 'own:beam walk', activity_name: 'Beam walk', body, ...o });
    const d = classDays([row(1, { notes: [at('Beam walk worked well')] }), row(2, { notes: [at('Unsure at first', { section: 'student', student: RIA, student_name: 'Ria Rao' })] }), row(3, { notes: [at('Today')] })]);
    expect(lastTime(d, 'own:beam walk', t, 's3')).toBe('Last time: Ria, unsure at first'); expect(lastTime(d.slice(0, 1), 'own:beam walk', t)).toBe('Last time: worked well'); expect(lastTime(d, 'own:other', t)).toBeNull();
  });
});

describe('words on the right page', () => {
  const kids = [{ id: RIA, name: 'Ria Rao' }, { id: DEV, name: 'Dev Shah' }, { id: 'm1', name: 'Mira S' }, { id: 'm2', name: 'Mira K' }];
  it('a child\'s page shows no other child, not in the exact words either', () => {
    const c = forChildPage(note({ body: 'Shared with Dev', quote: 'Ria shared the ball with Dev Shah, and Mira clapped' }), kids, RIA, t);
    expect(c.body).toBe('Shared with a classmate'); expect(c.quote).toBe('Ria shared the ball with a classmate, and a classmate clapped');
  });
  it('a name in another spelling or script is not shown either', () => { const c = forChildPage(note({ body: 'Fine', quote: 'Ria played with Meera and देव' }), kids, RIA, t); expect(c.quote ?? '').not.toMatch(/Meera|देव/); });
  it('a first name two children share stays on the page of either', () => expect(forChildPage(note({ student: 'm1', body: 'Brave', quote: 'Mira was brave' }), kids, 'm1', t).quote).toBe('Mira was brave'));
  it('two children of one first name: the initial goes with the name (P350)', () => {
    const list = [{ id: 'aarav', name: 'Aarav' }, { id: 'm1', name: 'Mira S' }, { id: 'm2', name: 'Mira K' }], say = (quote: string, own = 'aarav') => forChildPage(note({ body: 'x', quote }), list, own, t).quote;
    expect(say('Aarav helped Mira S up')).toBe('Aarav helped a classmate up'); expect(say('Mira K. and Aarav ran')).toBe('A classmate and Aarav ran'); expect(say('Mira S was brave', 'm1')).toBe('Mira S was brave'); expect(say('Mira K was brave', 'm1')).toBe('A classmate was brave');
  });
  it('an ordinary word that is also a name stays (15029)', () => {
    const list = [{ id: 'mira', name: 'Mira Shah' }, { id: 'rose', name: 'Rose Dias' }, { id: 'joy', name: 'Joy Sen' }], say = (quote: string) => forChildPage(note({ body: 'x', quote }), list, 'mira', t).quote;
    expect(say('Mira drew a rose and will try again')).toBe('Mira drew a rose and will try again'); expect(say('A joy to teach')).toBe('A joy to teach');
    expect(say('Mira played with Rose')).toBe('Mira played with a classmate'); expect(say('Rose helped Mira')).toBe('A classmate helped Mira');
  });
  it('a child who joined later is covered by today\'s list', () => expect(forChildPage(note({ body: 'x', quote: 'Zoya helped Ria' }), [...kids, { id: 'z', name: 'Zoya' }], RIA, t).quote).toBe('A classmate helped Ria'));
  it('for a parent: no safety line, nothing that names another child', () => {
    const list = [note({ body: 'Kept her balance' }), note({ body: 'Fell and cried', safety: 'injury' }), note({ body: 'Held hands with Dev' })];
    expect(toParent(list, kids, RIA).map(x => x.body)).toEqual(['Kept her balance']);
  });
  it('H5 (P358) for a parent: no classmate in another spelling, script, or who has left', () => {
    const list = [{ id: RIA, name: 'Ria Rao' }, { id: 'a', name: 'Aarav' }, { id: 'me', name: 'Meera' }, { id: 'z', name: 'Zoya', left: true }];
    expect(toParent(['Helped Arav', 'Helped आरव', 'Helped Mira', 'Helped Zoya', 'Helped zoya up', 'Kept her balance'].map(body => note({ body })), list, RIA).map(n => n.body)).toEqual(['Kept her balance']);
  });
  it('says where a line came from', () => {
    expect(sourceOf(note({ source: 'said', at_seconds: 65 }), t)).toBe('You said · 1:05'); expect(sourceOf(note({ source: 'wrote' }), t)).toBe('You wrote'); expect(sourceOf(note({ source: 'added' }), t)).toBe('You added');
    expect(sourceOf(note({ source: 'ai_idea' }), t)).toBe('Idea you added'); expect(sourceOf(note({ source: 'said', edited: true }), t)).toBe('You said, then edited'); expect(sourceOf({ source: 'said', edited: false, at: null, mine: false }, t)).toBe('The coach said');
  });
});

describe('what is new after saving', () => {
  it('at most three, patterns only, what needs help first', () => {
    const was = days('ww'), now = days('www'); expect(newAcross(was, now, t).map(x => [x.about, x.line])).toEqual([['Ria, balance', 'needed practice in 3 classes']]);
    expect(newAcross(now, now, t)).toEqual([]); expect(newAcross(days('w'), days('wu'), t)).toEqual([]);
  });
  it('a theme that came up in a third class', () => {
    const d = (k: number) => classDays(Array.from({ length: k }, (_, i) => row(i + 1, { reflections: [you('Timing')] })));
    expect(newAcross(d(2), d(3), t)).toEqual([{ kind: 'you', about: 'You', line: 'timing came up in 3 classes' }]);
  });
});
it('childClasses: how many classes noted the child', () => expect(childClasses(childNotes(days('w-u'), RIA))).toBe(3));

describe('which class waits for its review', () => {
  const c = (id: string, endsAt: string, o = {}) => ({ id, endsAt, over: true, cancelled: false, ...o }), now = new Date('2026-12-28T12:00:00Z');
  it('ended within 7 days, not reviewed by this coach, the newest two', () => {
    const list = [c('s20', '2026-12-20T11:59:00Z'), c('s21', '2026-12-21T12:00:00Z'), c('s24', '2026-12-24T11:00:00Z'), c('s26', '2026-12-26T11:00:00Z'), c('s27', '2026-12-27T11:00:00Z', { cancelled: true }), c('s28', '2026-12-28T13:00:00Z', { over: false })];
    expect(waitingReviews(list, [], now).map(x => x.id)).toEqual(['s26', 's24']);
    const rows = [row(26, { review: review() }), row(24, { mine: false, review: review() }), row(21, { notes: [note()] })]; expect(waitingReviews(list, rows, now).map(x => x.id)).toEqual(['s24', 's21']); expect(ownRow(rows, 's24')).toBeNull(); expect(ownRow(rows, 's21')?.review).toBeNull();
  });
  it('kept for next class about one child; a shared first name only with the whole name', () => {
    const next = (body: string) => note({ section: 'next', student: null, body }), d = classDays([row(1, { notes: [next('Give Ria more time'), next('Give Mira a turn'), next('Give Mira S a turn'), next('Give Riana a turn')] })]), kids = [{ id: RIA, name: 'Ria Rao' }, { id: 'm1', name: 'Mira S' }, { id: 'm2', name: 'Mira K' }];
    expect(nextFor(d, kids[0], kids).map(n => n.body)).toEqual(['Give Ria more time']); expect(nextFor(d, kids[1], kids).map(n => n.body)).toEqual(['Give Mira S a turn']);
  });
});

describe('names found on a child’s page by a fresh reader (P355)', () => {
  const kids = [{ id: 'mira', name: 'Mira Shah' }, { id: 'rose', name: 'Rose Dias' }, { id: 'joy', name: 'Joy Sen' }, { id: 'iris', name: 'Iris Rao' }, { id: 'diya', name: 'Diya Nair', left: true }, { id: 'tara', name: 'Tara Bose', left: true }, { id: 'jay', name: 'Jay Kaul', left: true }], on = (quote: string, own = 'mira', list = kids) => forChildPage(note({ body: 'x', quote }), list, own, t).quote;
  it.each(['Shared paint with diya', 'Painted with tara', 'Was pushed by jay', 'She played with joy', 'Shared with rose', 'She pushed iris', 'Sat near Rose', 'Gave the ball to joy'])('a name that is also a word, where a person stands: %s', w => expect(on(w)).toMatch(/a classmate$/));
  it.each(['Mira drew a rose', 'It was a joy to teach', 'Jumped for joy', 'Drew the iris and a rose'])('a word stays a word: %s', w => expect(on(w)).toBe(w));
  it('a name nobody knows is not shown beside the child’s own; alone it is what the coach called this child', () => { expect(on('Mira helped Rehu up')).toBe('Mira helped a classmate up'); expect(on('Golu was brave')).toBe('Golu was brave'); expect(on('She helped Golu')).toBe('She helped a classmate'); expect(on('The Sock Race was fun')).toBe('The Sock Race was fun'); });
  it('kept for next class: only where this child, and nobody else, is meant', () => {
    const d = (body: string) => classDays([row(1, { notes: [note({ section: 'next', student: null, body })] })]), says = (body: string, child: { id: string; name: string }, list: { id: string; name: string }[]) => nextFor(d(body), child, list).length;
    const a = { id: 'a', name: 'Aarav' }, b = { id: 'b', name: 'Aarav Shah' }, m = { id: 'm', name: 'Mira' }, n = { id: 'n', name: 'Mira' }, w = { id: 'w', name: 'Will' }, j = { id: 'j', name: 'Joy' };
    expect([says('Give Aarav Shah more paper', a, [a, b]), says('Give Aarav Shah more paper', b, [a, b]), says('Give Aarav more paper', a, [a, b])]).toEqual([0, 1, 0]); expect([says('Give Mira more paper', m, [m, n]), says('Give Mira more paper', n, [m, n])]).toEqual([0, 0]);
    expect([says('We will draw', w, [w, j]), says('More joy', j, [w, j]), says('Give Will a turn', w, [w, j])]).toEqual([0, 0, 1]); expect([says('Give Arav a turn', a, [a, m]), says('आरव को और समय दो', a, [a, m])]).toEqual([1, 1]);
  });
});

describe('names in Hindi letters, and children this phone does not list (P358)', () => {
  const kids = [{ id: 'rehan', name: 'Rehan' }, { id: 'neil', name: 'Neil' }, { id: 'myra', name: 'Myra' }], lines = ['Helped नील today', 'मायरा ने रेहान को मारा', 'Joined in with Zoya', 'Helped Neil', 'नील के साथ खेला', 'Played with zoya'];
  it.each(lines)('never to another parent: %s', body => expect(toParent([note({ body })], everyone(kids, classDays([row(1, { notes: [note({ student: 'zoya', student_name: 'Zoya' })] })])), 'rehan')).toEqual([]));
  it.each(lines)('nor on the child’s page: %s', quote => { const shown = forChildPage(note({ body: 'x', quote }), everyone(kids, classDays([row(1, { notes: [note({ student: 'zoya', student_name: 'Zoya' })] })])), 'rehan', t).quote ?? ''; expect(shown).not.toMatch(/नील|मायरा|Zoya|Neil/i); });
  it('the child’s own name in Hindi stays', () => { expect(forChildPage(note({ body: 'x', quote: 'रेहान ने अच्छा खेला' }), kids, 'rehan', t).quote).toBe('रेहान ने अच्छा खेला'); expect(toParent([note({ body: 'आज अच्छा खेला' }), note({ body: 'Kept his balance' })], kids, 'rehan')).toHaveLength(2); });
  it('everybody a line was kept about is known, once, as one who may have left', () => expect(everyone(kids, classDays([row(1, { notes: [note({ student: 'zoya', student_name: 'Zoya' }), note({ student: 'neil', student_name: 'Neil' })] })])).map(k => [k.id, !!k.left])).toEqual([['rehan', false], ['neil', false], ['myra', false], ['zoya', true]]));
  it('next class: "I will" is nobody; "Dev S" is "Dev S."', () => {
    const d = (body: string) => classDays([row(1, { notes: [note({ section: 'next', student: null, body })] })]), list = [{ id: 'will', name: 'Will' }, { id: 'd1', name: 'Dev S.' }, { id: 'd2', name: 'Dev K.' }];
    expect(nextFor(d('Next time I will start with music'), list[0], list)).toEqual([]); expect(nextFor(d('Give Dev S more time'), list[1], list)).toHaveLength(1); expect(nextFor(d('Give Dev S more time'), list[2], list)).toEqual([]);
  });
  it('an owner reads what the coach said', () => { expect(coveredLine(2, t)).toContain('you said'); expect(coveredLine(2, t, false)).toBe('In 2 classes where the coach said the aim was reached or partly reached'); });
});

describe('Hindi, Marathi and mixed speech on a child’s page (P358, second reading)', () => {
  const kids = ['Rehan Khan', 'Neil Shah', 'Myra Sen', 'Diya Patel', 'Mira Das', 'Kabir Sen', 'Tara Bose', 'Dev Nair', 'Sam Roy', 'Jia Mehta', 'Advik More'].map((name, i) => ({ id: `k${i}`, name })), page = (body: string, list = kids) => forChildPage(note({ body, quote: body }), list, 'k0', t).body, sent = (body: string, list = kids) => toParent([note({ body })], list, 'k0').length;
  const heard = ['नील', 'मायरा', 'दिया', 'मीरा', 'कबीर', 'तारा', 'देव', 'सैम'], says = (h: string) => [`Helped ${h} today`, `${h} ने रेहान को मारा`, `रेहान ने ${h} की मदद की`, `आज रेहान ${h} के साथ खेला`, `रेहान और ${h} खुश थे`, `रेहान ${h}ला मदत केली`, `आज ${h} बहुत खुश था`];
  it.each(heard)('%s in no sentence', h => { for (const s of says(h)) { expect(page(s), s).not.toContain(h); expect(sent(s), s).toBe(0); } });
  it.each(['रेहान ने बहुत अच्छा किया', 'रेहान ने balance अच्छा किया', 'Rehan ने अच्छा किया', 'आज रेहान ने नई चीज़ सीखी', 'रेहान ने ध्यान दिया', 'रेहान ने मेरी मदद की', 'रेहानला मदत केली'])('an ordinary word stays: %s', s => { expect(page(s)).toBe(s); expect(sent(s)).toBe(1); });
  it.each(['रेहान ने मेरी की मदद की', 'रेहान और मेरी ने मदद की', 'मेरी मदद की', 'रेहान ने मेरी को गेंद दी', 'रेहान ने ध्यान से दिया को देखा', 'रेहान ने दिया पर ध्यान दिया', 'रेहान ने ध्यान दिया को दिया', 'रेहान ध्यान दिया', 'रेहान के साथ दिया', 'रेहान ने ध्यान दिया दिया ने भी'])('Mary and Diya, not "my" and "gave" (P445): %s', s => expect(sent(s)).toBe(0));
  it('"more" beside a child called More: the page keeps the word; to a parent THE rule of the app, which the database shares, stops it as before', () => { for (const s of ['Asked for more paint', 'Practised थोड़ा more']) { expect(page(s)).toBe(s); expect(sent(s)).toBe(0); } });
  it('a child of another class at the start of the line, whom this phone does not know', () => { for (const s of ['Zoya pushed him', 'Zoya helped her up']) { expect(page(s)).toMatch(/^A classmate/); expect(sent(s)).toBe(0); } expect(page('Golu was brave')).toBe('Golu was brave'); expect(sent('Golu was brave')).toBe(0); expect(sent('Shared the paint')).toBe(1); });
});

// P314 and P358, 28 Dec 2026: names in odd spellings, on no list, in small letters, in Hindi or that are words passed the filter for parents.
describe('a line starts a message to a parent only when nothing in it may be another child’s name', () => {
  const K = ['Mira Shah', 'Aarav Patil', 'Kabir Sethi', 'Vihaan Nair', 'Ishaan Vora', 'Zoya Ali', 'Shaurya Rao'].map(name => ({ id: name, name })), goes = (body: string, own = 'Mira Shah') => toParent([note({ body })], K, own).length > 0;
  const NAMES = ['Aarv', 'Aarab', 'Aaru', 'Kaber', 'Vivaan', 'Bihaan', 'Isaan', 'Shauria', 'Zubin', 'zubin', 'Prince', 'ज़ुबिन', 'aarv', 'Salman', 'Anna', 'bihaan'];
  it('a name that is a verb, with a capital: never', () => { for (const w of ['Shared the ball with Diya', 'Khush thi jab Diya ne taali bajayi', 'Danced while Khushi watched']) expect(goes(w), w).toBe(false); });
  it.each(NAMES)('%s: never', x => { for (const w of [`Shared the ball with ${x}`, `Danced while ${x} watched`, `Slower than ${x}`, `Helped ${x} finish`, `Played with ${x} today`, `Was brave when ${x} jumped`, `Khush thi jab ${x} ne taali bajayi`, `${x} ko ball di`, `${x} ke saath kheli`, `And ${x} ran fast`, `Sat next to ${x}`, `Gave ${x} a turn`]) expect(goes(w), w).toBe(false); });
  it.each(['Shared the crayons nicely', 'Played with crayons', 'Worked with scissors and glue', 'Danced with confidence', 'Ran to the wall', 'Helped with the mats', 'Tried a cartwheel for the first time', 'Read English well', 'Was here on Monday', 'Jumped higher than last week', 'Took turns with a partner', 'Built a tower with blocks', 'Listened to music', 'Accha gaya', 'Practice chahiye', 'Mira was calm', 'Mira’s balance was better', 'Needs practice with left-to-right flow', 'अच्छा गाया', 'अभ्यास चाहिए', 'गेंद को पकड़ा'])('ordinary words still go: %s', w => expect(goes(w), w).toBe(true));
  // P358's own sentences (after 49afb7181).
  it.each([[['खुशी वर्मा'],'ने खुशी से बात की','खुशी'],[['खुशी वर्मा'],'ने खुशी से सीखा','खुशी'],[['खुशी वर्मा'],'ने खुशी से गेंद ली','खुशी'],[['खुशी वर्मा'],'खुशी से आगे दौड़ा','खुशी'],[['खुशी वर्मा'],'ने खुशी से माफी मांगी','खुशी'],[['Khushi Verma'],'ne khushi se baat ki','khushi'],[['Khushi Verma'],'ne khushi se ball li','khushi'],[['Khushi Verma'],'ne Khushi se baat ki','Khushi'],[['Khushi Verma'],'khushi se tez daudta hai','khushi'],[['शांति राव'],'ने शांति से पूछा','शांति'],[['Shanti Rao'],'ne shanti se poocha','shanti'],[['दिया राव'],'ने रंग दिया और मीरा से लिया','दिया'],[['दिया राव'],'दिया के साथ खेला','दिया'],[['दिया राव'],'ने कहा दिया अच्छी है','दिया'],[['दिया राव'],'ने देखा दिया और हंसा','दिया'],[['Diya Rao'],'ne dekha diya aur hansa','diya'],[['Kiya Rao'],'ne bulaya kiya','kiya'],[[],'Danced with Zubin','Zubin'],[[],'Shared paint with zubin','zubin'],[[],'Helped tara finish','tara'],[[],'Was calmer than Zoyaa','Zoyaa'],[[],'Sat by Zubin','Zubin'],[[],'Laughed at zubin’s joke','zubin'],[[],'Built a tower, zubin held it','zubin'],[[],'Zubin gave a high five','Zubin'],[[],'Worked together with little zubin','zubin'],[[],'Played zubin’s game','zubin'],[[],'Sang along when tara sang','tara'],[[],'Likes zubin','zubin'],[[],'Fought with zubin','zubin'],[[],'Got a hug from tara','tara'],[[],'Stood between tara and me','tara'],[[],'Was teased by zubin','zubin'],[[],'Asked zubin for help','zubin'],[[],'ज़ुबिन के साथ खेला','ज़ुबिन'],[[],'ने ज़ुबिन को गेंद दी','ज़ुबिन'],[[],'ज़ुबिन से तेज़ दौड़ा','ज़ुबिन'],[[],'zubin se tez dauda','zubin'],[[],'Beat zubin at chess','zubin']] as [string[], string, string][])('a person is meant: %s: %s', (list, body) => { const all = ['Rehan Khan', ...list].map(name => ({ id: name, name })); expect(toParent([note({ body })], all, 'Rehan Khan')).toEqual([]); });
  it.each(['Balanced for ten seconds without help','Danced beautifully today','Was brave and calm','Drew a house with a red roof','Mixed blue and yellow to make green','Held the plank longer than last week','Listened well and helped clean up','Needs more practice with the forward roll','Sang the chorus in tune','Joined in well','Followed steps with confidence','Played the C major scale','Did the Surya Namaskar slowly','Learned the first eight counts','Was shy at first, then joined in','Kept the rhythm with claps','Worked on fine motor skills','Tried the cartwheel twice','Coloured inside the lines','Made a robot with Lego','ने अच्छा किया','बहुत खुश था','ने नया गाना सीखा','bahut accha khela','ne khushi se khela','Shared the crayons with a classmate','Asked good questions','Practised breathing in and out','Improved balance on the beam','Used scissors with care','Spoke clearly in front of everyone','Finished the puzzle before time','Jumped with both feet','Learnt a Bharatanatyam mudra','Played the Yankee Doodle tune','Drew a Warli figure','Did well in Kathak spins','Remembered the Hindi poem','Enjoyed the Diwali craft','Was gentle with the younger kids'])('a coach’s ordinary line goes: %s', body => { expect(toParent([note({ body })], [{ id: 'Rehan Khan', name: 'Rehan Khan' }], 'Rehan Khan')).toHaveLength(1); });
  // P314's reviewer (round 13): the words of a subject, numbers and family.
  it.each(['Kept balance on the beam for ten seconds', 'Held the plank for thirty seconds', 'Ready for level two', 'Drew a picture for grandma', 'Will give him a chance next time', 'Helped build the cone stairway', 'Gave snack', 'We may try the beam again on Monday', 'Needs more practice with front kick', 'Needs more practice with forward roll', 'Needs more practice with crow walk', 'Needs more practice with cobra pose', 'Needs more practice with open strings', 'Needs more practice with origami', 'Practised Kapalbhati', 'Practised Surya Namaskar', 'Practised Adavu', 'Practised Kata', 'Practised Freestyle', 'Learned Raag Yaman today', 'Made a Rangoli with five colours'])('the words of a subject go: %s', body => { expect(toParent([note({ body })], [{ id: 'Rehan Khan', name: 'Rehan Khan' }], 'Rehan Khan')).toHaveLength(1); });
  it.each(['Took the ball from Zubin', 'Was on the team of Zubin', 'Zubin and she built a tower', 'Zubin gave a turn', 'Shared the ball with sam', 'Danced with mina', 'Played with swara', 'Helped surya finish', 'Got a hug from Swara', 'Got a hug from Forest', 'Danced with Harmony', 'Gave the ball to Hunter'])('a name still does not: %s', body => { expect(toParent([note({ body })], [{ id: 'Rehan Khan', name: 'Rehan Khan' }], 'Rehan Khan')).toEqual([]); });
});
