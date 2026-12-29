// A message to a parent that starts from a class review (V6.6-CHG-52): only that child's own kept lines, and never over words the coach began. Fictional children.
import { describe, expect, it } from 'vitest';
import type { ClassMemoryRow, NoteLineOut } from '../src/contracts/classReview';
import { shipped as t } from '../src/library';
import { createForms, type Written } from '../src/v6/students/formStore';
import { emptyForm } from '../src/v6/students/model';
import { afterClass, begun, heldFrom, linesFrom, startFrom, wordsFrom } from '../src/v6/students/fromReview';
import { choosePane, forgetPane, paneOf } from '../src/v6/students/feedbackPane';

let n = 0;
const kids = [{ id: 'reh', name: 'Rehan Shah' }, { id: 'anu', name: 'Anusha' }, { id: 'arv', name: 'Aarav' }, { id: 'old', name: 'Kabir', left: true }];
const line = (body: string, o: Partial<NoteLineOut> = {}): NoteLineOut => ({ id: `n${++n}`, section: 'student', student: 'reh', student_name: 'Rehan', activity_key: null, activity_name: null, worked: null, body, source: 'said', quote: null, at_seconds: null, edited: false, safety: null, capture: null, created_at: `2026-12-01T10:00:${String(n % 60).padStart(2, '0')}Z`, skills: [], ...o });
const row = (notes: NoteLineOut[], o: Partial<ClassMemoryRow> = {}): ClassMemoryRow => ({ session_id: 's1', batch_id: 'b1', class_name: 'Beginners', starts_at: '2026-12-23T10:30:00Z', ends_at: '2026-12-23T11:30:00Z', cancelled: false, coach_id: 'me', coach_name: 'Asha', mine: true, notes, reflections: [], done: [],
  review: { id: 'r1', revision: 1, mode: 'voice', seconds: 40, aim: null, pace: null, topic: null, course: null, course_month: null, course_week: null, lesson: null, saved_at: '2026-12-23T12:00:00Z' }, ...o });
const words = (rows: ClassMemoryRow[], child = 'reh', session = 's1') => wordsFrom(rows, session, child, kids, t);

describe('the words', () => {
  it('are the child’s lines in the order they were kept, as V6.6 writes them', () => expect(words([row([line('More willing to try.'), line('Asked for help')])])).toBe('Rehan: more willing to try. Rehan: asked for help.'));
  it('a line that begins with the child’s own name is not named twice; I and capitals stay', () => { expect(words([row([line('Rehan walked the beam alone')])])).toBe('Rehan walked the beam alone.'); expect(words([row([line('I saw real focus'), line('ABC song sung well')])])).toBe('Rehan: I saw real focus. Rehan: ABC song sung well.'); });
  it.each([['another child', 'Helped Anusha with the mat'], ['another spelling', 'Worked with Arav'], ['Hindi letters', 'आरव के साथ खेला'], ['one who left', 'Copied Kabir']])('leave out a line that names %s', (_, body) => expect(words([row([line(body), line('Calm today')])])).toBe('Rehan: calm today.'));
  it('leave out a line with a safety word, another child’s line, the class, next class and the coach’s own', () => expect(words([row([line('Hurt a knee', { safety: 'injury' as never }), line('Quick', { student: 'anu' }), line('Good energy', { section: 'class', student: null }), line('More time for Rehan', { section: 'next', student: null })], { reflections: [{ id: 'y', body: 'Too long', theme: null, source: 'said', quote: null, at_seconds: null, capture: null, created_at: '' }] })])).toBe(''));
  it('are of the coach’s own review of that date: not a colleague’s, not another day’s, not one that is not saved', () => {
    const theirs = row([line('Theirs')], { coach_id: 'c2', mine: false }), other = row([line('Older')], { session_id: 's0' });
    expect(words([theirs, other])).toBe(''); expect(words([theirs, row([line('Mine')]), other])).toBe('Rehan: mine.'); expect(words([row([line('Only a moment')], { review: null })])).toBe(''); expect(words([])).toBe('');
  });
});
describe('the form', () => {
  const fresh = (): Written => ({ form: emptyForm('reh'), openedFor: 'reh' });
  it('opens in Type with them, once', () => { const w = startFrom(fresh(), 'reh', 's1', 'Rehan: calm.'); expect(w.form).toMatchObject({ mode: 'type', who: 'reh', text: 'Rehan: calm.' }); const cleared = { ...w, form: { ...w.form, text: '' } }; expect(startFrom(cleared, 'reh', 's1', 'Rehan: calm.')).toBe(cleared); });
  it('is the plain one when nothing was kept', () => { const w = fresh(); expect(startFrom(w, 'reh', 's1', '')).toBe(w); });
  it('is never put over what the coach began; untouched words of an earlier review give way', () => {
    const mine = { ...fresh(), form: { ...emptyForm('reh'), skills: ['Focus'] } }; expect(startFrom(mine, 'reh', 's1', 'Rehan: calm.')).toBe(mine);
    const first = startFrom(fresh(), 'reh', 's1', 'Rehan: calm.'); expect(startFrom(first, 'reh', 's2', 'Rehan: brave.').form.text).toBe('Rehan: brave.'); expect(startFrom(first, 'reh', 's2', '').form.text).toBe('');
    const changed = { ...first, form: { ...first.form, text: 'Rehan: calm and kind.' } }; expect(startFrom(changed, 'reh', 's2', 'Rehan: brave.')).toBe(changed);
  });
  it('words begun for that child by a tap on the name count as begun; those for another child do not', () => {
    const store = createForms({ getItem: async () => null, setItem: async () => undefined, removeItem: async () => undefined } as never), put = (who: string) => store.keep('u', 'a', 'b', { form: { ...emptyForm(who), mode: 'type', text: 'Began' }, openedFor: '' });
    put('reh'); expect(begun(store.written, 'u', 'a', 'b', 'reh').form.text).toBe('Began'); put('anu'); expect(begun(store.written, 'u', 'a', 'b', 'reh').form).toEqual(emptyForm('reh'));
  });
});
describe('After class: which classes', () => {
  const NOW = new Date('2026-12-23T12:00:00Z'), c = (id: string, endsAt: string, o = {}) => ({ id, batchId: 'b1', name: 'Beginners', startsAt: endsAt, endsAt, over: true, cancelled: false, ...o });
  const all = [c('s3', '2026-12-18T11:00:00Z'), c('s2', '2026-12-21T11:00:00Z'), c('s1', '2026-12-23T11:00:00Z')];
  it('the newest two that are over and not reviewed by this coach', () => expect(afterClass(all, [], { theirs: [], joinedAt: null }, NOW).waiting.map(x => x.id)).toEqual(['s1', 's2']));
  it('a staff coach’s class is not the owner’s to review', () => expect(afterClass([...all, c('x', '2026-12-23T11:30:00Z', { batchId: 'theirs' })], [], { theirs: ['theirs'], joinedAt: null }, NOW).waiting.map(x => x.id)).toEqual(['s1', 's2']));
  it('a colleague’s review does not count as mine, and is not in my earlier reviews', () => { const got = afterClass(all, [row([], { mine: false, coach_id: 'c2' })], { theirs: [], joinedAt: null }, NOW); expect(got.waiting[0].id).toBe('s1'); expect(got.reviews).toEqual([]); });
  it('with nothing waiting, the newest review', () => { const got = afterClass([all[2]], [row([line('Calm')]), row([], { session_id: 's0', starts_at: '2026-12-16T10:30:00Z' })], { theirs: [], joinedAt: null }, NOW); expect(got.waiting).toEqual([]); expect(got.reviews.map(d => d.session)).toEqual(['s1', 's0']); });
  it('moments alone are no review', () => expect(afterClass(all, [row([line('Calm')], { review: null })], { theirs: [], joinedAt: null }, NOW).reviews).toEqual([]));
});
describe('which part is open', () => {
  it('After class first; a class, a child or a review asks for To parents; the asked one wins', () => { forgetPane(); expect(paneOf({})).toBe('rev'); for (const k of ['batch', 'session', 'student', 'review']) expect(paneOf({ [k]: 'x' })).toBe('msg'); expect(paneOf({ session: 'x', pane: 'rev' })).toBe('rev'); });
  it('what the coach chose stays, also on the way back to the same screen, until sign-out', () => {
    const here = { session: 'x' }; choosePane('rev', here); expect(paneOf(here)).toBe('rev'); expect(paneOf({ session: 'x' })).toBe('msg'); choosePane('msg', {}); expect(paneOf({})).toBe('msg'); forgetPane(); expect(paneOf({})).toBe('rev');
  });
});
describe('what a fresh reader broke (P355, 28 Dec 2026)', () => {
  const memory = () => { let kept: string | null = null; return { getItem: async () => kept, setItem: async (_: string, v: string) => { kept = v; }, removeItem: async () => { kept = null; } }; };
  const typed = (who: string, text: string): Written => ({ form: { ...emptyForm(who), mode: 'type', text }, openedFor: who });
  const fromS1 = (text = 'Mira: cried less.') => startFrom({ form: emptyForm('m1'), openedFor: 'm1' }, 'm1', 's1', text);
  it('a review’s words, changed or not, stay with their child when another chip is chosen, and are there on the way back', () => {
    for (const text of ['Mira: cried less.', 'Mira: cried at first, then tried again.']) {
      const store = createForms(memory()), first = fromS1(); store.keep('u', 'a', 'b', { ...first, form: { ...first.form, text } });
      expect(store.turnTo('u', 'a', 'b', 'm2').form).toMatchObject({ who: 'm2', mode: 'type', text: '' }); store.keep('u', 'a', 'b', typed('m2', 'For her')); expect(store.turnTo('u', 'a', 'b', 'm1').form).toMatchObject({ who: 'm1', text }); expect(store.turnTo('u', 'a', 'b', 'm2').form.text).toBe('For her');
      expect(store.turnTo('u', 'a', 'b', 'm1').form.text).toBe(text); expect(store.turnTo('u', 'a', 'b', '').form).toMatchObject({ who: '', text: '' });
    }
  });
  it('words that did not come from a review go along, as before', () => { const store = createForms(memory()); store.keep('u', 'a', 'b', typed('m1', 'My own words')); expect(store.turnTo('u', 'a', 'b', 'm2').form).toMatchObject({ who: 'm2', text: 'My own words' }); });
  it('own words begun under a review with only held lines go along too, and the review stays with its child (P454)', () => {
    const store = createForms(memory()), from = { review: 's1', child: 'm1', text: '' }; store.keep('u', 'a', 'b', { ...typed('m1', 'My own words'), from }); const there = store.turnTo('u', 'a', 'b', 'm2'); expect(there.form).toMatchObject({ who: 'm2', text: 'My own words' }); expect(there.from).toBeUndefined();
    expect(store.turnTo('u', 'a', 'b', 'm1')).toMatchObject({ form: { who: 'm1', text: 'My own words' }, from });
  });
  it('a review that had only held lines fills an empty message once it has a line for it (P454)', () => { const empty = { ...typed('m1', ''), from: { review: 's1', child: 'm1', text: '' } }; expect(startFrom(empty, 'm1', 's1', 'Mira: calm.').form.text).toBe('Mira: calm.'); expect(startFrom(empty, 'm1', 's1', '')).toBe(empty); });
  it('the same review, opened for another child, gives that child’s words', () => expect(startFrom({ ...fromS1(), form: { ...fromS1().form, who: 'm2' } }, 'm2', 's1', 'Mira: brave.').form).toMatchObject({ who: 'm2', text: 'Mira: brave.' }));
  it('untouched words follow the review; not known, they stay', () => { expect(startFrom(fromS1(), 'm1', 's1', 'Mira: calm.').form.text).toBe('Mira: calm.'); expect(startFrom(fromS1(), 'm1', 's1', '').form.text).toBe(''); expect(startFrom(fromS1(), 'm1', 's1', null).form.text).toBe('Mira: cried less.'); });
  it('what was written for another child, or the whole group, comes back', async () => {
    const store = createForms(memory()); store.keep('u', 'a', 'b', typed('anu', 'Long words')); begun(store.written, 'u', 'a', 'b', 'reh'); expect(store.written('u', 'a', 'b', 'anu').form.text).toBe('Long words');
    store.keep('u', 'a', 'b', typed('', 'For all')); begun(store.written, 'u', 'a', 'b', 'reh'); store.forget('u', 'a', 'b'); expect(store.written('u', 'a', 'b').form.text).toBe(''); expect(store.written('u', 'a', 'b', '', true).form.text).toBe('For all');
  });
  it('a cleared message stays cleared after a reload, and nobody is asked about it at sign-out', async () => {
    const phone = memory(), store = createForms(phone), w = fromS1(); store.keep('u', 'a', 'b', { ...w, form: { ...w.form, text: '' } }); await store.settled(); expect(await store.any()).toBe(false);
    const again = createForms(phone); await again.restore('u', 'a'); expect(startFrom(begun(again.written, 'u', 'a', 'b', 'm1'), 'm1', 's1', 'Mira: cried less.').form.text).toBe('');
  });
  it('a message that was sent is not filled in again', () => { const store = createForms(memory()); store.keep('u', 'a', 'b', fromS1()); store.forget('u', 'a', 'b'); expect(store.used('u', 'a', 's1', 'm1')).toBe(true); expect(store.used('u', 'a', 's1', 'm2')).toBe(false); });
  it('a voice note that was heard is not thrown away', () => { const heard = { ...typed('reh', ''), voice: { draft: {}, transcript: 'x', settled: {} } } as unknown as Written; expect(startFrom(heard, 'reh', 's1', 'Rehan: calm.')).toBe(heard); });
  const two = [{ id: 'm1', name: 'Mira Shah' }, { id: 'm2', name: 'Mira Kapoor' }], say = (body: string) => wordsFrom([row([line(body, { student: 'm1', student_name: 'Mira Shah' }), line('Calm today', { student: 'm1', student_name: 'Mira Shah' })])], 's1', 'm1', two, t);
  it.each(['Worked with Mira', 'Better than the other Mira', 'Mira K pushed the ball'])('two children with one first name: "%s" is left out', body => expect(say(body)).toBe('Mira: calm today.'));
  it('her own line stays', () => expect(say('Mira was brave')).toBe('Mira was brave. Mira: calm today.'));
  it('a line about an injury is left out also when nothing marked it', () => expect(words([row([line('Fell and hurt his knee'), line('Calm today')])])).toBe('Rehan: calm today.'));
  it('"Rehan’s balance" names him once', () => expect(words([row([line('Rehan’s balance is better')])])).toBe('Rehan’s balance is better.'));
});
it('an invited coach is not offered classes from before they joined; whose classes they are not known, none', () => {
  const c = (id: string, at: string) => ({ id, batchId: 'b1', name: 'B', startsAt: at, endsAt: at, over: true, cancelled: false }), all = [c('old', '2026-12-20T11:00:00Z'), c('new', '2026-12-22T11:00:00Z')], now = new Date('2026-12-23T12:00:00Z');
  expect(afterClass(all, [], { theirs: [], joinedAt: '2026-12-21T00:00:00Z' }, now).waiting.map(x => x.id)).toEqual(['new']); expect(afterClass(all, [], null, now).waiting).toEqual([]);
});
it.each(['Helped नील today', 'Helped सैम today', 'Shared with Niel'])('a classmate in Hindi letters or another spelling is left out: "%s"', body => {
  const all = [{ id: 'arv', name: 'Aarav' }, { id: 'neil', name: 'Neil' }, { id: 'sam', name: 'Sam' }], mine = (b: string) => line(b, { student: 'arv', student_name: 'Aarav' });
  expect(wordsFrom([row([mine(body), mine('Balanced well')])], 's1', 'arv', all, t)).toBe('Aarav: balanced well.');
});
describe('nothing is left out without a word (P438, 29 Dec 2026)', () => {
  const held = (rows: ClassMemoryRow[], child = 'reh', all = kids) => heldFrom(rows, 's1', child, all, t).map(h => [h.line, h.word]);
  it('a held line is given with the word that is asked about, written as it would stand in the message', () => expect(held([row([line('Helped Zubin up'), line('Calm today')])])).toEqual([['Rehan: helped Zubin up.', 'Zubin']]));
  it('each kept line about the child is in the message or held, never neither and never both', () => {
    const bodies = ['Calm today', 'Helped Anusha with the mat', 'Worked with Arav', 'आरव के साथ खेला', 'Copied Kabir', 'Rehan waited for his turn', 'Zubin was faster'], { sent, held } = linesFrom([row(bodies.map(b => line(b)))], 's1', 'reh', kids, t);
    expect(sent.length + held.length).toBe(bodies.length); expect(new Set([...sent, ...held].map(x => x.id)).size).toBe(bodies.length); expect(sent.map(x => x.line)).toEqual(['Rehan: calm today.', 'Rehan waited for his turn.']);
  });
  it('two children of one first name: the line that may mean the other one asks about the name', () => { const two = [{ id: 'm1', name: 'Mira Shah' }, { id: 'm2', name: 'Mira Kapoor' }]; expect(held([row([line('Better than the other Mira', { student: 'm1', student_name: 'Mira Shah' })])], 'm1', two)).toEqual([['Mira: better than the other Mira.', 'Mira']]); });
  it('a line about harm, marked or not, is given apart, so that the coach learns of it: never in the message and never one to add (P445)', () => {
    const { sent, held, harm } = linesFrom([row([line('Calm today'), line('Pushed the others', { safety: 'injury' as never }), line('Zubin fell and hurt his knee'), line('Zubin won')])], 's1', 'reh', kids, t);
    expect(harm.map(l => l.line)).toEqual(['Pushed the others', 'Zubin fell and hurt his knee']); expect(sent.map(l => l.line)).toEqual(['Rehan: calm today.']); expect(held.map(l => l.word)).toEqual(['Zubin']);
    expect(linesFrom([row([line('Hurt his knee', { student: 'anu' }), line('Hurt his knee', { section: 'class', student: null })])], 's1', 'reh', kids, t).harm).toEqual([]); expect(linesFrom([row([line('Hurt his knee')], { review: null })], 's1', 'reh', kids, t).harm).toEqual([]);
  });
  it('a line about harm is not offered here, marked or not; nor one of another child, the class or a review that is not saved', () => { expect(held([row([line('Zubin bit him', { safety: 'injury' as never }), line('Zubin fell and hurt his knee'), line('Zubin won', { student: 'anu' }), line('Zubin won', { section: 'class', student: null })])])).toEqual([]); expect(held([row([line('Zubin won')], { review: null })])).toEqual([]); });
});
