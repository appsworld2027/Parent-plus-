// S-16 loadOwnSlots: reads the coach's private lessons for a date range and maps them to OwnSlot. Fails closed (never an empty week on error).
import { describe, expect, it } from 'vitest';
import { loadOwnSlots, type OwnSlotClient } from '../src/classes/ownSlots';

type Call = { table: string; select: string; filters: [string, string, unknown][]; order?: string; limit?: number };
function fakeClient(result: { data: unknown; error: unknown } | Error, calls: Call[] = []): OwnSlotClient {
  return { from(table: string) {
    const call: Call = { table, select: '', filters: [] }; calls.push(call);
    const b = {
      select(cols: string) { call.select = cols; return b; },
      eq(col: string, v: unknown) { call.filters.push(['eq', col, v]); return b; },
      gte(col: string, v: unknown) { call.filters.push(['gte', col, v]); return b; },
      lte(col: string, v: unknown) { call.filters.push(['lte', col, v]); return b; },
      order(col: string) { call.order = col; return b; },
      limit(n: number) { call.limit = n; return result instanceof Error ? Promise.reject(result) : Promise.resolve(result); },
    };
    return b;
  } } as unknown as OwnSlotClient;
}

describe('S-16 loadOwnSlots', () => {
  it('maps rows to OwnSlot with HH:MM times and queries only this academy and range', async () => {
    const calls: Call[] = [];
    const res = await loadOwnSlots(fakeClient({ data: [{ id: 'l1', lesson_date: '2035-03-10', start_time: '16:30:00', end_time: '17:30:00', place: 'Lake Park' }], error: null }, calls), 'academy-1', '2035-03-09', '2035-03-16');
    expect(res).toEqual({ ok: true, slots: [{ id: 'l1', date: '2035-03-10', start: '16:30', end: '17:30', place: 'Lake Park' }] });
    expect(calls[0].table).toBe('coach_private_lessons');
    expect(calls[0].filters).toEqual([['eq', 'academy_id', 'academy-1'], ['gte', 'lesson_date', '2035-03-09'], ['lte', 'lesson_date', '2035-03-16']]);
  });
  it('an empty range is ok with no slots', async () => {
    expect(await loadOwnSlots(fakeClient({ data: [], error: null }), 'a', '2035-03-09', '2035-03-16')).toEqual({ ok: true, slots: [] });
  });
  it('a database error, a thrown error, a missing client or bad dates fail closed', async () => {
    expect(await loadOwnSlots(fakeClient({ data: null, error: { message: 'relation does not exist' } }), 'a', '2035-03-09', '2035-03-16')).toEqual({ ok: false });
    expect(await loadOwnSlots(fakeClient(new Error('offline')), 'a', '2035-03-09', '2035-03-16')).toEqual({ ok: false });
    expect(await loadOwnSlots(null, 'a', '2035-03-09', '2035-03-16')).toEqual({ ok: false });
    expect(await loadOwnSlots(fakeClient({ data: [], error: null }), 'a', 'not-a-date', '2035-03-16')).toEqual({ ok: false });
    expect(await loadOwnSlots(fakeClient({ data: [], error: null }), 'a', '2035-03-16', '2035-03-09')).toEqual({ ok: false });
  });
  it('a malformed row fails closed instead of showing a wrong week', async () => {
    expect(await loadOwnSlots(fakeClient({ data: [{ id: 'l1', lesson_date: '2035-03-10', start_time: null, end_time: '17:30:00', place: 'Lake Park' }], error: null }), 'a', '2035-03-09', '2035-03-16')).toEqual({ ok: false });
  });
  it('more rows than the limit fails closed (never a silently cut week)', async () => {
    const rows = Array.from({ length: 201 }, (_, i) => ({ id: `l${i}`, lesson_date: '2035-03-10', start_time: '10:00:00', end_time: '11:00:00', place: 'P' }));
    expect(await loadOwnSlots(fakeClient({ data: rows, error: null }), 'a', '2035-03-09', '2035-03-16')).toEqual({ ok: false });
  });
});
