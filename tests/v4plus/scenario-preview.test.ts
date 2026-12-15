// Scheduling (module 4) requirement 4.10: schedule scenario preview. Shows new weekly load and conflicts without saving.
// Pure; fictional fixtures only.
import { describe, expect, it } from 'vitest';
import { previewChange as preview, type ScheduleChange } from '../../src/classes/previewChange';
import { ananya, MWF, NOW, session, TZ, weekly } from './fixtures';

// Narrow to the success shape (a failure fails the test with its message).
const previewChange = (i: typeof input, c: ScheduleChange) => { const p = preview(i, c); if (!p.ok) throw new Error(p.error); return p; };
const input = { batches: ananya.batches, sessions: ananya.sessions, now: NOW, timezone: TZ, holidays: [] };

describe('4.10 schedule scenario preview', () => {
  it('moving a batch onto another batch shows the new conflict; weekly load unchanged', () => {
    const p = previewChange(input, { kind: 'move_batch', batchId: 'a2', toTime: '16:00' });
    expect(p.ok).toBe(true);
    expect(p.before).toEqual({ weeklySessions: 9, weeklyHours: 9 });
    expect(p.after).toEqual({ weeklySessions: 9, weeklyHours: 9 });
    expect(p.newConflicts.map(c => c.batchIds)).toEqual([['a1', 'a2']]);
    expect(p.saved).toBe(false);
    expect(p.note).toBe('Preview only. Nothing changes until you save.');
  });
  it('moving a day: Friday classes of one batch to Saturday', () => {
    const p = previewChange(input, { kind: 'move_batch', batchId: 'a3', fromWeekday: 5, toWeekday: 6 });
    expect(p.after).toEqual({ weeklySessions: 9, weeklyHours: 9 });
    expect(p.newConflicts).toEqual([]);
    expect(p.days.after).toEqual(p.days.before.map((n, d) => d === 5 ? n - 1 : d === 6 ? n + 1 : n));
  });
  it('adding a day adds its classes; removing one takes them away', () => {
    expect(previewChange(input, { kind: 'add_day', batchId: 'a1', weekday: 2 }).after).toEqual({ weeklySessions: 10, weeklyHours: 10 });
    expect(previewChange(input, { kind: 'add_day', batchId: 'a1', weekday: 2, time: '07:00', minutes: 90 }).after).toEqual({ weeklySessions: 10, weeklyHours: 10.5 });
    expect(previewChange(input, { kind: 'remove_day', batchId: 'a3', weekday: 5 }).after).toEqual({ weeklySessions: 8, weeklyHours: 8 });
  });
  it('fails plainly for an unknown batch or a bad time; never mutates input', () => {
    const before = JSON.stringify(input.sessions);
    expect(preview(input, { kind: 'move_batch', batchId: 'zz', toTime: '10:00' })).toMatchObject({ ok: false, error: 'That batch has no upcoming classes to preview.' });
    expect(preview(input, { kind: 'move_batch', batchId: 'a1', toTime: '25:00' })).toMatchObject({ ok: false, error: 'Choose a time between 00:00 and 23:59.' });
    expect(preview(input, { kind: 'add_day', batchId: 'a1', weekday: 9 })).toMatchObject({ ok: false, error: 'Choose a day of the week.' });
    expect(JSON.stringify(input.sessions)).toBe(before);
  });
  it('an overlap that already exists is not new; past and same-batch overlaps never count (P147 mutations)', () => {
    const clash = { ...input, sessions: [...ananya.sessions.filter(x => x.batch_id !== 'a2'), ...weekly('a2', MWF, '16:00')] };
    const p = previewChange(clash, { kind: 'remove_day', batchId: 'a3', weekday: 5 });
    expect(p.conflictsAfter.map(c => c.batchIds)).toEqual([['a1', 'a2']]);
    expect(p.newConflicts).toEqual([]);
    const past = [session('a1', '2026-12-07', '16:00'), session('a3', '2026-12-07', '16:00')];
    const same = [session('a1', '2026-12-15', '16:00'), session('a1', '2026-12-15', '16:30')];
    expect(previewChange({ ...input, sessions: [...ananya.sessions, ...past, ...same] }, { kind: 'remove_day', batchId: 'a3', weekday: 5 }).conflictsBefore).toEqual([]);
  });
  it('adding a day the batch already has says so (P147 LOW)', () => {
    expect(preview(input, { kind: 'add_day', batchId: 'a1', weekday: 3 })).toEqual({ ok: false, error: 'That batch already has classes on this day.' });
  });
  it('refuses a bad class length, an unknown change and an empty move (QA on #465)', () => {
    for (const minutes of [-60, 0, Number.NaN, 9, 241, 45.5])
      expect(preview(input, { kind: 'add_day', batchId: 'a1', weekday: 2, minutes }), String(minutes)).toEqual({ ok: false, error: 'Choose a class length between 10 and 240 minutes.' });
    expect(preview(input, { kind: 'teleport', batchId: 'a1' } as unknown as ScheduleChange)).toEqual({ ok: false, error: 'That change cannot be previewed.' });
    expect(preview(input, { kind: 'move_batch', batchId: 'a1' })).toEqual({ ok: false, error: 'Choose a new day or time to preview.' });
    expect(preview(input, { kind: 'move_batch', batchId: 'a1', fromWeekday: 1 })).toEqual({ ok: false, error: 'Choose a new day or time to preview.' });
  });
});
