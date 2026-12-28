// 10-V6.6-CHANGES 4.1 and V6-GAP-29: which class a recording belongs to before the coach says anything, and who is offered first. Fictional names only.
import { describe, expect, it } from 'vitest';
import type { ClassMemoryRow } from '../src/contracts/classReview';
import { classesOf } from '../src/v6/classes/model';
import { agreementOf, askedClass, atOnce, defaultClass, fromToday, inOrder, steady } from '../src/v6/record/check/around';

const NOW = new Date('2026-12-23T11:50:00Z'), H = 3_600_000;
const cls = (id: string, startsIn: number, more: object = {}) => { const s = NOW.getTime() + startsIn * H, e = s + H; return { id, cancelled: false, begun: s <= NOW.getTime(), over: e <= NOW.getTime(), session: { starts_at: new Date(s).toISOString(), ends_at: new Date(e).toISOString() }, ...more }; };
const reviewed = (id: string) => ({ session_id: id, mine: true, review: { id: 'r' } }) as unknown as ClassMemoryRow;
const pick = (all: ReturnType<typeof cls>[], rows: ClassMemoryRow[] = []) => defaultClass(all, rows, NOW, 'Asia/Kolkata')?.id ?? null;

describe('the class of a recording', () => {
  it('the one running now, also when one finished just before', () => { expect(pick([cls('was', -1.2), cls('now', -0.5), cls('next', 1)])).toBe('now'); });
  it('of two that run, the one that began last; an ended one is not running', () => { expect(pick([cls('a', -0.9), cls('b', -0.2)])).toBe('b'); expect(pick([cls('a', -0.9), cls('b', -0.2, { over: true })])).toBe('a'); });
  it('else the one just finished today, reviewed or not', () => { expect(pick([cls('old', -48), cls('today', -2)], [reviewed('today')])).toBe('today'); });
  it('else the last one without a review, ended in the last seven days', () => { expect(pick([cls('a', -72), cls('b', -48), cls('c', 5)], [reviewed('b')])).toBe('a'); expect(pick([cls('a', -8 * 24)])).toBeNull(); });
  it('all of them reviewed: the newest', () => { expect(pick([cls('a', -72), cls('b', -48)], [reviewed('a'), reviewed('b')])).toBe('b'); });
  it('never a cancelled one, and none is none', () => { expect(pick([cls('a', -0.5, { cancelled: true }), cls('b', -2, { cancelled: true })])).toBeNull(); expect(pick([])).toBeNull(); expect(pick([cls('n', 2)])).toBeNull(); });
});
it('a class that was named stays, "no class" stays no class, and only a recording that says nothing gets one', () => { expect(askedClass({ class: { sessionId: 's', batchId: 'b' } })).toBe('s'); expect(askedClass({ class: null })).toBeNull(); expect(askedClass({})).toBeUndefined(); });
it('who is offered: those who were there or came late, then the others; nobody marked yet: as they are', () => {
  const kids = ['a', 'b', 'c', 'd'].map(id => ({ id })); expect(inOrder(kids, { a: 'absent', b: 'present', c: 'excused', d: 'late' }).map(k => k.id)).toEqual(['b', 'd', 'a', 'c']); expect(inOrder(kids, {}).map(k => k.id)).toEqual(['a', 'b', 'c', 'd']);
});
it('an agreement that could not be read is not a yes; a photo and a video are asked apart', () => {
  const rows = [{ student_id: 'a', photos: true, videos: false, sharing: false, ai_notes: false }]; expect(agreementOf(rows, 'photo', 'a')).toBe('yes'); expect(agreementOf(rows, 'video', 'a')).toBe('no'); expect(agreementOf(rows, 'photo', 'b')).toBe('no'); expect(agreementOf(null, 'photo', 'a')).toBe('unknown');
});

it('what Home keeps is enough for a class, its children and its lesson (15037)', () => {
  const session = { id: 's1', batch_id: 'b1', starts_at: '2026-12-23T11:00:00Z', ends_at: '2026-12-23T12:00:00Z', status: 'scheduled', room: 'Hall' }, enrolments = [{ id: 'e1', batch_id: 'b1', student_id: 'k1', starts_on: '2026-01-01', ends_on: null }];
  const rows = fromToday({ timezone: 'Asia/Kolkata', batches: [{ id: 'b1', name: 'Beginners' }], sessions: [session], runs: [], everyone: [{ id: 'k1', name: 'Aarav' }, { id: 'k9', name: 'Old Friend', left: true }], teach: { timezone: 'Asia/Kolkata', batches: [], students: [{ id: 'k1', age_years: 7, archived_at: null }], enrolments, sessions: [session], style: 'exam' } } as never);
  const [c] = classesOf(rows, NOW); expect(c).toMatchObject({ id: 's1', batchId: 'b1', name: 'Beginners', begun: true, over: false, students: [{ id: 'k1', name: 'Aarav' }] }); expect(rows.students.map(s => [s.id, s.age_years, !!s.archived_at])).toEqual([['k1', 7, false], ['k9', null, true]]); expect(rows.style).toBe('exam');
});

describe('opened with what Home knows, renewed behind it (slow phone, 28 Dec)', () => {
  const kid = (id: string) => ({ id, name: id, shown: id }), around = (kids: string[], more: object = {}) => ({ class: { sessionId: 's1', batchId: 'b1', name: 'Beginners', startsAt: '', reviewed: false }, kids: kids.map(kid), activities: [{ key: 'a', name: 'A' }], skills: ['x'], pack: 'p', fromReview: false, ...more });
  it('the class running now, or finished today, needs no memory; any other one does', () => { const one = (...all: ReturnType<typeof cls>[]) => atOnce(all, NOW, 'Asia/Kolkata')?.id ?? null; expect(one(cls('now', -0.5))).toBe('now'); expect(one(cls('today', -2))).toBe('today'); expect(one(cls('a', -72))).toBeNull(); });
  it('no chip changes its place: who is new stands last, who is gone is gone', () => { expect(steady(around(['c', 'a', 'b']), around(['a', 'b', 'c', 'd'])).kids.map(k => k.id)).toEqual(['c', 'a', 'b', 'd']); expect(steady(around(['c', 'a', 'b']), around(['a', 'c'])).kids.map(k => k.id)).toEqual(['c', 'a']); });
  it('what the coach tapped stays there to be seen', () => { const next = around(['a'], { activities: [{ key: 'z', name: 'Z' }], skills: ['y'] }); expect(steady(around(['a']), next, { activity: 'a', skills: ['x'] })).toMatchObject({ activities: [{ key: 'z' }, { key: 'a' }], skills: ['y', 'x'] }); expect(steady(around(['a']), next)).toEqual(next); });
  it('another class is another class', () => { const next = around(['b', 'a'], { class: { sessionId: 's2', batchId: 'b2', name: 'Two', startsAt: '', reviewed: false } }); expect(steady(around(['a', 'b']), next, { activity: 'a', skills: ['x'] })).toBe(next); expect(steady(null, next)).toBe(next); });
});
