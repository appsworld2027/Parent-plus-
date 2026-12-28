// A message to a parent that starts from a class review (V6.6-CHG-52): only that child's own kept lines, and never over words the coach began. Fictional children.
import { describe, expect, it } from 'vitest';
import type { ClassMemoryRow, NoteLineOut } from '../src/contracts/classReview';
import { shipped as t } from '../src/library';
import { createForms, type Written } from '../src/v6/students/formStore';
import { emptyForm } from '../src/v6/students/model';
import { afterClass, begun, startFrom, wordsFrom } from '../src/v6/students/fromReview';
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
  it('the newest two that are over and not reviewed by this coach', () => expect(afterClass(all, [], [], NOW).waiting.map(x => x.id)).toEqual(['s1', 's2']));
  it('a staff coach’s class is not the owner’s to review', () => expect(afterClass([...all, c('x', '2026-12-23T11:30:00Z', { batchId: 'theirs' })], [], ['theirs'], NOW).waiting.map(x => x.id)).toEqual(['s1', 's2']));
  it('a colleague’s review does not count as mine, and is not in my earlier reviews', () => { const got = afterClass(all, [row([], { mine: false, coach_id: 'c2' })], [], NOW); expect(got.waiting[0].id).toBe('s1'); expect(got.reviews).toEqual([]); });
  it('with nothing waiting, the newest review', () => { const got = afterClass([all[2]], [row([line('Calm')]), row([], { session_id: 's0', starts_at: '2026-12-16T10:30:00Z' })], [], NOW); expect(got.waiting).toEqual([]); expect(got.reviews.map(d => d.session)).toEqual(['s1', 's0']); });
  it('moments alone are no review', () => expect(afterClass(all, [row([line('Calm')], { review: null })], [], NOW).reviews).toEqual([]));
});
describe('which part is open', () => {
  it('After class first; a class, a child or a review asks for To parents; the asked one wins', () => { forgetPane(); expect(paneOf({})).toBe('rev'); for (const k of ['batch', 'session', 'student', 'review']) expect(paneOf({ [k]: 'x' })).toBe('msg'); expect(paneOf({ session: 'x', pane: 'rev' })).toBe('rev'); });
  it('what the coach chose stays, also on the way back to the same screen, until sign-out', () => {
    const here = { session: 'x' }; choosePane('rev', here); expect(paneOf(here)).toBe('rev'); expect(paneOf({ session: 'x' })).toBe('msg'); choosePane('msg', {}); expect(paneOf({})).toBe('msg'); forgetPane(); expect(paneOf({})).toBe('rev');
  });
});
