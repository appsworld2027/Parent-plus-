// Requirement 15.07 (opt-in coach reminders, prototype `notifications` screen; D-V4P-L7-02): three toggles, all OFF until the coach turns them on,
// stored on this device only. The reminder text never carries a child's or family's detail. Fictional data only.
import { describe, expect, it } from 'vitest';
import { DEFAULT_REMINDERS, dueReminders, loadReminders, remindersKey, saveReminders, type ReminderKV } from '../../src/classes/coachReminders';

const mem = (init: Record<string, string> = {}, failRead = false, failWrite = false): ReminderKV & { data: Record<string, string> } => {
  const data = { ...init };
  return { data, getItem: async k => { if (failRead) throw new Error('x'); return data[k] ?? null; }, setItem: async (k, v) => { if (failWrite) throw new Error('x'); data[k] = v; }, removeItem: async k => { delete data[k]; } };
};
const TZ = 'Asia/Kolkata';
const NOW = new Date('2026-12-14T10:30:00Z'); // 16:00 India, Monday
const cls = (id: string, at: string, status: 'scheduled' | 'completed' | 'cancelled' = 'scheduled') => ({ id, batch_id: 'b1', starts_at: at, ends_at: at, room: '', status, attendance_revision: 0 });

describe('settings store (device only, fail closed)', () => {
  it('everything is off by default', async () => {
    expect(DEFAULT_REMINDERS).toEqual({ beforeClass: false, endOfDay: false, holiday: false });
    expect(await loadReminders(mem(), 'a1')).toEqual(DEFAULT_REMINDERS);
  });
  it('saves and loads per academy', async () => {
    const kv = mem();
    expect(await saveReminders(kv, 'a1', { beforeClass: true, endOfDay: false, holiday: true })).toEqual({ ok: true });
    expect(await loadReminders(kv, 'a1')).toEqual({ beforeClass: true, endOfDay: false, holiday: true });
    expect(await loadReminders(kv, 'a2')).toEqual(DEFAULT_REMINDERS);
    expect(Object.keys(kv.data)).toEqual([remindersKey('a1')]);
  });
  it('damaged or unreadable storage means everything stays off', async () => {
    expect(await loadReminders(mem({ [remindersKey('a1')]: '{nope' }), 'a1')).toEqual(DEFAULT_REMINDERS);
    expect(await loadReminders(mem({ [remindersKey('a1')]: JSON.stringify({ beforeClass: 'yes', endOfDay: 1 }) }), 'a1')).toEqual(DEFAULT_REMINDERS);
    expect(await loadReminders(mem({}, true), 'a1')).toEqual(DEFAULT_REMINDERS);
  });
  it('a failed write is reported, never silent', async () => {
    const r = await saveReminders(mem({}, false, true), 'a1', DEFAULT_REMINDERS);
    expect(r.ok).toBe(false);
  });
});

describe('dueReminders', () => {
  const upcoming = cls('s1', '2026-12-14T11:00:00Z'); // 16:30 India, 30 minutes away
  const base = { sessions: [upcoming], now: NOW, timezone: TZ, holidayDates: [] as string[], batchNames: { b1: 'Little Strokes' } };
  it('nothing is due while every toggle is off', () => {
    expect(dueReminders(DEFAULT_REMINDERS, { ...base, holidayDates: ['2026-12-14'] })).toEqual([]);
  });
  it('before class: a scheduled class starting within 30 minutes, once, with batch name and time only', () => {
    const r = dueReminders({ ...DEFAULT_REMINDERS, beforeClass: true }, base);
    expect(r).toEqual([{ kind: 'beforeClass', key: 'beforeClass:s1', text: 'Little Strokes starts at 16:30.' }]);
    expect(dueReminders({ ...DEFAULT_REMINDERS, beforeClass: true }, { ...base, sessions: [cls('s2', '2026-12-14T12:00:00Z')] })).toEqual([]);
    expect(dueReminders({ ...DEFAULT_REMINDERS, beforeClass: true }, { ...base, sessions: [cls('s3', '2026-12-14T11:00:00Z', 'cancelled')] })).toEqual([]);
    expect(dueReminders({ ...DEFAULT_REMINDERS, beforeClass: true }, { ...base, sessions: [cls('s4', '2026-12-14T10:00:00Z')] })).toEqual([]);
  });
  it('end of day: after 18:00 local, only when classes still need attendance or drafts wait', () => {
    const late = new Date('2026-12-14T13:00:00Z'); // 18:30 India
    const on = { ...DEFAULT_REMINDERS, endOfDay: true };
    expect(dueReminders(on, { ...base, now: late, sessions: [{ ...cls('s5', '2026-12-14T10:00:00Z', 'completed'), attendance_revision: 0 }], drafts: 2 }))
      .toEqual([{ kind: 'endOfDay', key: 'endOfDay:2026-12-14', text: '1 class needs attendance. 2 feedback drafts to finish.' }]);
    expect(dueReminders(on, { ...base, now: NOW, sessions: [], drafts: 2 })).toEqual([]);
    expect(dueReminders(on, { ...base, now: late, sessions: [], drafts: 0 })).toEqual([]);
  });
  it('holiday: a class today that falls on a holiday date', () => {
    const on = { ...DEFAULT_REMINDERS, holiday: true };
    expect(dueReminders(on, { ...base, holidayDates: ['2026-12-14'] })).toEqual([{ kind: 'holiday', key: 'holiday:2026-12-14', text: 'You have a class today and it is on your holiday list.' }]);
    expect(dueReminders(on, { ...base, holidayDates: ['2026-12-15'] })).toEqual([]);
  });
  it('no text contains a child or family detail, whatever the batch is called', () => {
    const all = { beforeClass: true, endOfDay: true, holiday: true };
    const r = dueReminders(all, { ...base, now: new Date('2026-12-14T13:00:00Z'), drafts: 1, holidayDates: ['2026-12-14'], sessions: [upcoming, cls('s5', '2026-12-14T10:00:00Z', 'completed')] });
    expect(r.map(x => x.kind).sort()).toEqual(['endOfDay', 'holiday']);
    expect(JSON.stringify(r)).not.toMatch(/child|parent|family|student|\d{10}/i);
  });
});
