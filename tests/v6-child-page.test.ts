// What a child's page takes from the memory (V6.6-CHG-49): the classes that are this child's, the class a moment belongs to, and the lesson a skill comes up in.
import { describe, expect, it } from 'vitest';
import type { ClassDay } from '../src/v6/memory';
import { withoutNote, comesUpIn, daysOf, everyoneIn, lastBegun, nextClass } from '../src/v6/students/childPage';

const day = (session: string, batch: string, about: string[] = []) => ({ session, batch, className: batch, startsAt: '', endsAt: '', reviewed: true, reviews: [], mine: true, notes: about.map(student => ({ section: 'student', student })) }) as unknown as ClassDay;
const s = (id: string, batch_id: string, starts_at: string, status = 'scheduled') => ({ id, batch_id, starts_at, ends_at: starts_at.replace('T10', 'T11'), status });
const NOW = Date.parse('2026-12-23T12:00:00Z'), all = [s('old', 'b1', '2026-12-21T10:00:00Z'), s('off', 'b1', '2026-12-23T10:00:00Z', 'cancelled'), s('other', 'b2', '2026-12-23T10:30:00Z'), s('next', 'b1', '2026-12-25T10:00:00Z'), s('later', 'b1', '2026-12-28T10:00:00Z')];
const stay = (batch_id: string, starts_on = '2026-01-01', ends_on: string | null = null) => ({ batch_id, starts_on, ends_on }), day10 = (iso: string) => iso.slice(0, 10);
describe('the classes of a child', () => {
  it('a class held before they joined, or after they left, is not theirs', () => { expect(lastBegun(all, [stay('b1', '2026-12-23')], NOW, day10)).toBeNull(); expect(lastBegun(all, [stay('b1', '2026-12-21')], NOW, day10)?.id).toBe('old'); expect(lastBegun(all, [stay('b1', '2026-01-01', '2026-12-20')], NOW, day10)).toBeNull(); });
  it('are those of the classes they are in, and any other date something was noted about them', () => expect(daysOf([day('1', 'b1'), day('2', 'b2'), day('3', 'b2', ['k1']), day('4', 'b3', ['k2'])], 'k1', ['b1']).map(d => d.session)).toEqual(['1', '3']));
  it('a moment belongs to their last class that began, never to a cancelled one or to another group’s', () => { expect(lastBegun(all, [stay('b1')], NOW, day10)?.id).toBe('old'); expect(lastBegun(all, [stay('b2')], NOW, day10)?.id).toBe('other'); expect(lastBegun(all, [], NOW, day10)).toBeNull(); });
  it('the next one is the soonest to come', () => { expect(nextClass(all, ['b1'], NOW)?.id).toBe('next'); expect(nextClass(all, ['b2'], NOW)).toBeNull(); });
});
it('a skill comes up in the next lesson only where the course says that lesson looks for it', () => {
  const plan = { title: 'From shapes to characters', observe: ['line control', 'Confidence'] }; expect(comesUpIn('confidence', plan)).toBe('From shapes to characters'); expect(comesUpIn('Focus', plan)).toBeNull(); expect(comesUpIn('Focus', null)).toBeNull();
});
it('a child who is no longer on an invited coach’s list is still known by the lines kept about them, so another child’s page does not name them', () => {
  const rows = [{ notes: [{ student: 'k9', student_name: 'Rohan' }, { student: 'k1', student_name: 'Old name' }, { student: null, student_name: null }] }] as unknown as Parameters<typeof everyoneIn>[1], all = everyoneIn([{ id: 'k1', name: 'Aarav' }], rows);
  expect(all).toEqual([{ id: 'k1', name: 'Aarav' }, { id: 'k9', name: 'Rohan', left: true }]);
});
it('a recording with this child that has no line on the page is kept without a note; another child in its title is not named', () => {
  const all = [{ id: 'c1', title: 'Circle', students: [{ id: 'k1' }] }, { id: 'c2', title: 'With Kabir', students: [{ id: 'k1' }, { id: 'k2' }] }, { id: 'c3', title: 'Other', students: [{ id: 'k2' }] }];
  expect(withoutNote(all, 'k1', new Set(['c1', null]), s => s.replace('Kabir', 'a classmate')).map(r => r.title)).toEqual(['With a classmate']);
});
