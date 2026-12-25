import { describe, expect, it } from 'vitest';
import { unwellPlan } from '../../../../src/classes/unwell';
import { changeNotice } from '../../../../src/classes/scheduleNotice';
import type { ClassSession } from '../../../../src/classes/model';

const tz = 'Asia/Kolkata', now = new Date('2026-12-01T00:00:00Z');
const s = (id: string, batch: string, startsAt: string, status: ClassSession['status'] = 'scheduled'): ClassSession =>
  ({ id, batch_id: batch, starts_at: startsAt, ends_at: startsAt, room: '', status, attendance_revision: 0 });
const names = { b1: 'Clay Club', b2: 'Sketch Hour', b3: 'Pottery' };
const HEALTH = /fever|doctor|hospital|\bill(ness)?\b|sick|covid|injur|surgery|medical|diagnos|migraine|flu\b/i;

describe('S-33 I cannot teach today', () => {
  const today = [s('1', 'b1', '2026-12-03T05:00:00Z'), s('2', 'b2', '2026-12-03T09:00:00Z'), s('3', 'b3', '2026-12-03T11:00:00Z'), s('4', 'b1', '2026-12-03T12:00:00Z'), s('x', 'b1', '2026-12-04T05:00:00Z')];
  it('S-33 every class left today is picked in one plan, other days untouched', () => {
    expect(unwellPlan(today, '2026-12-03', names, tz, now).sessions.map(x => x.id)).toEqual(['1', '2', '3', '4']);
  });
  it('S-33 classes already held or cancelled today are not cancelled again', () => {
    const list = [{ ...today[0], attendance_revision: 1 }, { ...today[1], status: 'cancelled' as const }, today[2]];
    expect(unwellPlan(list, '2026-12-03', names, tz, now).sessions.map(x => x.id)).toEqual(['3']);
  });
  it('S-33 one notice per batch, none sent by the plan itself (the coach sends it), and no health reason', () => {
    const p = unwellPlan(today, '2026-12-03', names, tz, now);
    expect(p.notices.map(n => n.batchId).sort()).toEqual(['b1', 'b2', 'b3']);
    for (const n of p.notices) { expect(n.message).not.toMatch(HEALTH); expect(n.message).toMatch(/unavailable/); }
  });
  it('S-33 an optional note is the coach\'s own words; default wording alone never states a condition', () => {
    expect(unwellPlan(today, '2026-12-03', names, tz, now, '').notices[0].message).not.toMatch(HEALTH);
  });
  it('S-33 nothing left today: plain message, no notice', () => {
    const p = unwellPlan(today, '2026-12-09', names, tz, now);
    expect(p.sessions).toEqual([]); expect(p.notices).toEqual([]); expect(p.empty).toBe('No classes left to cancel today.');
  });
});

describe('S-34 rain cancels a class', () => {
  const cls = (extra = {}): any => ({ id: 'c', batch_id: 'b1', starts_at: '2026-12-03T10:30:00.000Z', ends_at: '2026-12-03T11:30:00.000Z', room: 'R', status: 'scheduled', attendance_revision: 0, ...extra });
  const draft = (extra = {}): any => ({ id: 'c', batch: 'b1', startDate: '2026-12-03', startTime: '16:00', endDate: '2026-12-03', endTime: '17:00', room: 'R', status: 'scheduled', ...extra });
  it('S-34 cancel produces exactly one notice with the reason, to send in app', () => {
    const n = changeNotice(cls(), draft({ status: 'cancelled' }), 'Clay Club', cls().starts_at, tz, now, 'Heavy rain');
    expect(n).toEqual({ batchId: 'b1', message: 'Class update: Clay Club on Thu 3 Dec at 4 PM India time is cancelled. Heavy rain' });
  });
  it('S-34 saving the cancelled class again creates no second notice', () => {
    expect(changeNotice(cls({ status: 'cancelled' }), draft({ status: 'cancelled' }), 'Clay Club', cls().starts_at, tz, now)).toBeNull();
  });
  it('S-34 restore sends one "on again" notice, never a second cancel notice', () => {
    const n = changeNotice(cls({ status: 'cancelled' }), draft(), 'Clay Club', cls().starts_at, tz, now);
    expect(n!.message).toMatch(/is on again\.$/); expect(n!.message).not.toMatch(/cancelled/);
    expect(changeNotice(cls(), draft(), 'Clay Club', cls().starts_at, tz, now)).toBeNull();
  });
  it('S-34 a class already past sends no notice', () => {
    expect(changeNotice(cls({ starts_at: '2026-11-20T10:30:00.000Z' }), draft({ status: 'cancelled' }), 'Clay Club', '2026-11-20T10:30:00.000Z', tz, now)).toBeNull();
  });
});
