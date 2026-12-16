// Requirement 15.07 scheduled push (D-V4P-L7-02): the server-side rule must give exactly the app's dueReminders output, and the push text
// must carry no child content. Fictional data only.
import { describe, expect, it } from 'vitest';
import { dueReminders, type CoachReminders } from '../../src/classes/coachReminders';
import { pushBody, serverDueReminders } from '../../supabase/functions/coach-reminders/rule';

const TZ = 'Asia/Kolkata';
const cls = (id: string, at: string, status: 'scheduled' | 'completed' | 'cancelled' = 'scheduled', rev = 0) => ({ id, batch_id: 'b1', starts_at: at, ends_at: at, room: '', status, attendance_revision: rev });
const ALL: CoachReminders = { beforeClass: true, endOfDay: true, holiday: true };
const OFF: CoachReminders = { beforeClass: false, endOfDay: false, holiday: false };
const names = { b1: 'Little Strokes' };
const cases: [string, Date, ReturnType<typeof cls>[], string[], number][] = [
  ['30 minutes before a class', new Date('2026-12-14T10:30:00Z'), [cls('s1', '2026-12-14T11:00:00Z')], [], 0],
  ['class too far away', new Date('2026-12-14T09:00:00Z'), [cls('s1', '2026-12-14T11:00:00Z')], [], 0],
  ['cancelled class', new Date('2026-12-14T10:30:00Z'), [cls('s1', '2026-12-14T11:00:00Z', 'cancelled')], [], 0],
  ['evening wrap-up with drafts', new Date('2026-12-14T13:00:00Z'), [cls('s2', '2026-12-14T09:00:00Z')], [], 3],
  ['evening, nothing pending', new Date('2026-12-14T13:00:00Z'), [cls('s2', '2026-12-14T09:00:00Z', 'completed', 1)], [], 0],
  ['holiday on a class day', new Date('2026-12-14T04:00:00Z'), [cls('s3', '2026-12-14T11:00:00Z')], ['2026-12-14'], 0],
  ['holiday but no class', new Date('2026-12-14T04:00:00Z'), [], ['2026-12-14'], 0],
];

describe('serverDueReminders mirrors dueReminders', () => {
  for (const [name, now, sessions, holidayDates, drafts] of cases) {
    it(`same output: ${name}`, () => {
      const input = { sessions, now, timezone: TZ, holidayDates, batchNames: names, drafts };
      expect(serverDueReminders(ALL, input)).toEqual(dueReminders(ALL, input));
    });
  }
  it('nothing is due while every toggle is off', () => {
    for (const [, now, sessions, holidayDates, drafts] of cases) expect(serverDueReminders(OFF, { sessions, now, timezone: TZ, holidayDates, batchNames: names, drafts })).toEqual([]);
  });
});

describe('push body privacy', () => {
  it('names the batch and a time or a count only', () => {
    const [r] = serverDueReminders(ALL, { sessions: [cls('s1', '2026-12-14T11:00:00Z')], now: new Date('2026-12-14T10:30:00Z'), timezone: TZ, holidayDates: [], batchNames: names });
    expect(pushBody(r)).toEqual({ title: 'Parent Plus', body: 'Little Strokes starts at 16:30.', url: '/coach', tag: 'beforeClass:s1' });
  });
  it('drops anything that looks like a child or family detail and falls back to a generic line', () => {
    const r = { kind: 'beforeClass' as const, key: 'beforeClass:s1', text: 'Aarav Sharma (parent: Meera) starts at 16:30.' };
    const b = pushBody(r, { allowedBatchNames: ['Little Strokes'] });
    expect(b.body).toBe('You have a reminder in Parent Plus.');
  });
});
