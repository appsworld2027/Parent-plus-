// What a child's page takes from the memory (V6.6-CHG-49): the classes that are this child's, the class a moment belongs to, and the lesson a skill comes up in.
import { describe, expect, it } from 'vitest';
import type { ClassDay } from '../src/v6/memory';
import { comesUpIn, daysOf, lastBegun, nextClass } from '../src/v6/students/childPage';

const day = (session: string, batch: string, about: string[] = []) => ({ session, batch, className: batch, startsAt: '', endsAt: '', reviewed: true, reviews: [], mine: true, notes: about.map(student => ({ section: 'student', student })) }) as unknown as ClassDay;
const s = (id: string, batch_id: string, starts_at: string, status = 'scheduled') => ({ id, batch_id, starts_at, ends_at: starts_at.replace('T10', 'T11'), status });
const NOW = Date.parse('2026-12-23T12:00:00Z'), all = [s('old', 'b1', '2026-12-21T10:00:00Z'), s('off', 'b1', '2026-12-23T10:00:00Z', 'cancelled'), s('other', 'b2', '2026-12-23T10:30:00Z'), s('next', 'b1', '2026-12-25T10:00:00Z'), s('later', 'b1', '2026-12-28T10:00:00Z')];
describe('the classes of a child', () => {
  it('are those of the classes they are in, and any other date something was noted about them', () => expect(daysOf([day('1', 'b1'), day('2', 'b2'), day('3', 'b2', ['k1']), day('4', 'b3', ['k2'])], 'k1', ['b1']).map(d => d.session)).toEqual(['1', '3']));
  it('a moment belongs to their last class that began, never to a cancelled one or to another group’s', () => { expect(lastBegun(all, ['b1'], NOW)?.id).toBe('old'); expect(lastBegun(all, ['b2'], NOW)?.id).toBe('other'); expect(lastBegun(all, [], NOW)).toBeNull(); });
  it('the next one is the soonest to come', () => { expect(nextClass(all, ['b1'], NOW)?.id).toBe('next'); expect(nextClass(all, ['b2'], NOW)).toBeNull(); });
});
it('a skill comes up in the next lesson only where the course says that lesson looks for it', () => {
  const plan = { title: 'From shapes to characters', observe: ['line control', 'Confidence'] }; expect(comesUpIn('confidence', plan)).toBe('From shapes to characters'); expect(comesUpIn('Focus', plan)).toBeNull(); expect(comesUpIn('Focus', null)).toBeNull();
});
