import { describe, expect, it } from 'vitest';
import { noticeKey, unwellPlan, UNWELL_NOTE_LIMIT } from '../src/classes/unwell';
import type { ClassSession } from '../src/classes/model';
const tz = 'Asia/Kolkata';
const s = (id: string, batch: string, startsAt: string, status: ClassSession['status'] = 'scheduled'): ClassSession =>
  ({ id, batch_id: batch, starts_at: startsAt, ends_at: startsAt, room: '', status, attendance_revision: 0 });
const now = new Date('2026-12-01T00:00:00Z');
const names = { b1: 'Clay Club', b2: 'Sketch Hour' };
const list = [s('1', 'b1', '2026-12-03T11:30:00Z'), s('2', 'b2', '2026-12-03T12:30:00Z'), s('3', 'b1', '2026-12-04T11:30:00Z'), s('4', 'b1', '2026-12-03T05:00:00Z', 'cancelled')];
describe('coach-unwell notice (UN-01..06)', () => {
  it('UN-01 picks only scheduled upcoming classes on that academy day', () =>
    expect(unwellPlan(list, '2026-12-03', names, tz, now).sessions.map(x => x.id)).toEqual(['1', '2']));
  it('UN-01 a past date lists nothing', () => expect(unwellPlan(list, '2026-11-20', names, tz, now).sessions).toEqual([]));
  it('UN-01 a class that already has saved attendance is never cancelled', () =>
    expect(unwellPlan([{ ...list[0], attendance_revision: 2 }, list[1]], '2026-12-03', names, tz, now).sessions.map(x => x.id)).toEqual(['2']));
  it('UN-02 one notice per batch with a next action', () => {
    const p = unwellPlan([...list, s('5', 'b1', '2026-12-03T13:30:00Z')], '2026-12-03', names, tz, now);
    expect(p.notices.map(n => n.batchId).sort()).toEqual(['b1', 'b2']);
    for (const n of p.notices) { expect(n.message).toMatch(/unavailable/i); expect(n.message).toMatch(/make-up date/i); expect(n.message).toMatch(/reply/i); }
  });
  it('UN-04 no classes: no notice and a plain message', () => {
    const p = unwellPlan(list, '2026-12-10', names, tz, now); expect(p.notices).toEqual([]); expect(p.empty).toBe('No classes left to cancel today.');
  });
  it('UN-05 optional note is trimmed and limited', () => {
    const p = unwellPlan(list, '2026-12-03', names, tz, now, ` ${'x'.repeat(500)} `);
    expect(p.notices[0].message).toContain('x'.repeat(UNWELL_NOTE_LIMIT)); expect(p.notices[0].message).not.toContain('x'.repeat(UNWELL_NOTE_LIMIT + 1));
  });
  it('UN-05 default wording gives no health detail', () => expect(unwellPlan(list, '2026-12-03', names, tz, now).notices[0].message).not.toMatch(/fever|doctor|hospital|illness/i));
  it('UN-06 notice carries only batch name, date and time', () => {
    const n = unwellPlan(list, '2026-12-03', names, tz, now).notices.find(x => x.batchId === 'b1')!;
    expect(n.message).toContain('Clay Club'); expect(n.message).not.toContain('b1');
  });
  it('UN-03 review: after a partial cancel, the notice for only the cancelled classes can be composed', () => {
    const all = unwellPlan(list, '2026-12-03', names, tz, now), onlyFirst = unwellPlan([all.sessions[0]], '2026-12-03', names, tz, now);
    expect(all.notices).toHaveLength(2); expect(onlyFirst.notices.map(n => n.batchId)).toEqual(['b1']);
  });
  it('UN-03 the plan names each class to cancel', () => expect(unwellPlan(list, '2026-12-03', names, tz, now).sessions.every(x => x.status === 'scheduled')).toBe(true));
});

describe('coach note health filter', () => {
  it('keeps a note about paint or scolding, drops a real health word', async () => {
    const { noHealthDetail } = await import('../src/classes/unwell');
    expect(noHealthDetail('Bring paint and an apron')).toBe('Bring paint and an apron');
    expect(noHealthDetail('I have a cold')).toBe('');
  });
});

describe('W2-T8 notice idempotency key', () => {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  it('W2-T8 the same batch, day and text always give the same key (a retry cannot send twice)', () => {
    expect(noticeKey('b1', '2026-12-03', 'Class update')).toMatch(uuid);
    expect(noticeKey('b1', '2026-12-03', 'Class update')).toBe(noticeKey('b1', '2026-12-03', 'Class update'));
  });
  it('W2-T8 a different batch, day or text gives a different key', () => {
    const k = noticeKey('b1', '2026-12-03', 'Class update');
    expect([noticeKey('b2', '2026-12-03', 'Class update'), noticeKey('b1', '2026-12-04', 'Class update'), noticeKey('b1', '2026-12-03', 'Other')].every(x => x !== k)).toBe(true);
  });
});
