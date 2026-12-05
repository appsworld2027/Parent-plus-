// S-33 / S-34 notice wording oracle (independent). Requirement: pack rows S-33, S-34; 04-child-family-journeys row 9
// "Reason about coach health never shared"; prototype v4 view `unwell`.
import { describe, expect, it } from 'vitest';
import { cancelNote } from '../../../../src/classes/cancel';
import type { ClassSession } from '../../../../src/classes/model';
import { changeNotice } from '../../../../src/classes/scheduleNotice';
import { unwellPlan } from '../../../../src/classes/unwell';
import { blocked, readText } from '../../helpers';

const tz = 'Asia/Kolkata';
const s = (id: string, batch: string, startsAt: string): ClassSession => ({ id, batch_id: batch, starts_at: startsAt, ends_at: startsAt, room: '', status: 'scheduled', attendance_revision: 0 });
const names = { b1: 'Clay Club', b2: 'Sketch Hour' };
const day = [s('1', 'b1', '2026-12-03T05:00:00Z'), s('2', 'b2', '2026-12-03T09:00:00Z'), s('3', 'b1', '2026-12-03T12:00:00Z')];

describe('S-33 no health reason reaches families', () => {
  it('S-33 U1 at 13:30 India time only the class that has not started is picked ("every class left today")', () => {
    const p = unwellPlan(day, '2026-12-03', names, tz, new Date('2026-12-03T08:00:00Z'));
    expect(p.sessions.map(x => x.id)).toEqual(['2', '3']);
  });
  it('S-33 U2 a note that names no condition is passed on in the coach\'s words', () => {
    const p = unwellPlan(day, '2026-12-03', names, tz, new Date('2026-12-03T00:00:00Z'), 'Back on Monday');
    for (const n of p.notices) expect(n.message).toContain('Back on Monday');
  });
  blocked('P42', 'S-33 U3 whatever health detail the coach types (migraine, stomach bug, dengue, not feeling well, sprained ankle) never appears in a family notice', async () => {
    const notes = ['Down with a migraine', 'Stomach bug, back Monday', 'Dengue, resting', 'Not feeling well today', 'Sprained my ankle'];
    for (const note of notes) {
      const p = unwellPlan(day, '2026-12-03', names, tz, new Date('2026-12-03T00:00:00Z'), note);
      for (const n of p.notices) expect(n.message, `note "${note}" leaked`).not.toContain(note);
    }
  }, 'V1');
  blocked('P42', 'S-33 U4 cancelling one class with the prototype reason "Coach unwell" does not put that reason in the family notice', async () => {
    const before = s('c', 'b1', '2026-12-03T10:30:00.000Z');
    const after = { id: 'c', batch: 'b1', startDate: '2026-12-03', startTime: '16:00', endDate: '2026-12-03', endTime: '17:00', room: '', status: 'cancelled' } as never;
    const n = changeNotice(before, after, 'Clay Club', before.starts_at, tz, new Date('2026-12-01T00:00:00Z'), cancelNote('Coach unwell'));
    expect(n!.message).not.toMatch(/unwell/i);
  }, 'V1');
  blocked('P42', 'S-33 U5 the whole-day cancel stores a neutral reason ("Coach unavailable" in the prototype), not "Coach unwell"', async () => {
    const card = readText('src/classes/UnwellCard.tsx');
    expect(card).not.toMatch(/cancelClass\([^)]*unwell/i);
  }, 'V1');
  blocked('P42', 'S-33 U6 with nothing left today the screen says "No classes left to cancel today." (prototype copy)', async () => {
    const p = unwellPlan(day, '2026-12-09', names, tz, new Date('2026-12-03T00:00:00Z'));
    expect(p.sessions).toEqual([]);
    expect(p.empty).toBe('No classes left to cancel today.');
  }, 'V1');
});
