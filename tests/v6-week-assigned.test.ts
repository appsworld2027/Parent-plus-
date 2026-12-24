// An invited coach has nothing of their own to save: Building counts the classes they were given, never "0 classes".
import { expect, test } from 'vitest';
import { assignedWeek } from '../src/v6/week/assigned';

const now = new Date('2026-12-23T04:00:00Z');
const session = (batch_id: string, starts_at: string, status = 'scheduled') => ({ batch_id, starts_at, status });
test('the classes given, and their sessions a week', async () => {
  const read = {
    batches: async () => [{ id: 'b1' }, { id: 'b2' }, { id: 'old', archived_at: '2026-01-01' }],
    sessionsFrom: async () => [session('b1', '2026-12-23T10:00:00Z'), session('b2', '2026-12-25T10:00:00Z'), session('b1', '2026-12-30T10:00:00Z'), session('other', '2026-12-24T10:00:00Z')],
  };
  expect(await assignedWeek(read, now, 'Asia/Kolkata')).toEqual({ classes: 2, sessions: 2, failed: 0, error: null });
});
test('a cancelled class is not a weekly session', async () => {
  const read = { batches: async () => [{ id: 'b1' }], sessionsFrom: async () => [session('b1', '2026-12-23T10:00:00Z'), session('b1', '2026-12-24T10:00:00Z', 'cancelled')] };
  expect(await assignedWeek(read, now, 'Asia/Kolkata')).toMatchObject({ sessions: 1 });
});
test('a read that fails is a failure, not an empty week', async () => {
  await expect(assignedWeek({ batches: async () => { throw new Error('offline'); }, sessionsFrom: async () => [] }, now, 'Asia/Kolkata')).rejects.toThrow('offline');
});
test('a cancelled class is not one of the week (review P267 on #776)', async () => {
  const read = { batches: async () => [{ id: 'b1' }], sessionsFrom: async () => [{ batch_id: 'b1', starts_at: '2026-12-23T10:00:00Z', status: 'cancelled' }, { batch_id: 'b1', starts_at: '2026-12-25T10:00:00Z', status: 'scheduled' }] };
  expect(await assignedWeek(read, now, 'Asia/Kolkata')).toEqual({ classes: 1, sessions: 1, failed: 0, error: null });
});
// QA-DEF-13488: the screen before says "N sessions a week"; Building must say the same number, whatever this week's dates are.
test('weekly classes are counted, not the dates left in seven days', async () => {
  const read = { batches: async () => [{ id: 'b1' }], sessionsFrom: async () => [
    session('b1', '2026-12-23T10:00:00Z', 'cancelled'), session('b1', '2026-12-30T10:00:00Z'), // Wednesday, off this week only
    session('b1', '2026-12-25T10:00:00Z'), session('b1', '2027-01-01T10:00:00Z'), // Friday, both weeks: one class a week
    session('b1', '2027-01-09T10:00:00Z'), // beyond the two weeks read
  ] };
  expect(await assignedWeek(read, now, 'Asia/Kolkata')).toMatchObject({ sessions: 2 });
});
test('a clock change inside the two weeks does not count a class twice', async () => {
  const read = { batches: async () => [{ id: 'b1' }], sessionsFrom: async () => [session('b1', '2027-03-26T17:00:00Z'), session('b1', '2027-04-02T16:00:00Z')] };
  expect(await assignedWeek(read, new Date('2027-03-25T00:00:00Z'), 'Europe/London')).toMatchObject({ sessions: 1 });
});
