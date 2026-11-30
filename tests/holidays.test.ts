// G9 own holidays rules and service (HD-01..HD-03, HD-05, HD-07). Fictional data only.
import { describe, expect, it } from 'vitest';
import { checkHoliday, sortHolidays, addHoliday, removeHoliday, loadHolidayDates, type RpcLike } from '../src/holidays/rules';
import { fakeSupabase } from './support/fakeSupabase';
const rpc = (r: { data?: unknown; error?: unknown } | 'throw') => { const calls: [string, unknown][] = []; const c: RpcLike & { calls: typeof calls } = { calls, rpc: async (n, a) => { calls.push([n, a]); if (r === 'throw') throw new Error('offline'); return { data: r.data ?? null, error: (r.error as any) ?? null }; } }; return c; };
describe('own holiday rules', () => {
  it('HD-02 name 1..60 and a real calendar date', () => {
    expect(checkHoliday('2026-12-24', 'School trip')).toBeNull(); expect(checkHoliday('2026-12-24', 'x'.repeat(60))).toBeNull();
    expect(checkHoliday('2026-12-24', '  ')).toContain('name'); expect(checkHoliday('2026-12-24', 'x'.repeat(61))).toContain('60'); expect(checkHoliday('2026-12-24', '😀'.repeat(60))).toBeNull();
    for (const d of ['0000-01-01', '1999-12-31', '2101-01-01', '2026-02-30', '2026-13-01', '24-12-2026', '', '2026-12-24T10:00']) expect(checkHoliday(d, 'ok')).toContain('YYYY-MM-DD');
  });
  it('HD-01 list is in date order', () => { expect(sortHolidays([{ id: 'b', on_date: '2026-12-30', name: 'B' }, { id: 'a', on_date: '2026-12-02', name: 'A' }]).map(r => r.id)).toEqual(['a', 'b']); });
  it('HD-01 add sends trimmed fields; invalid never reaches the database', async () => {
    const c = rpc({ data: 'h1' }); expect(await addHoliday(c, 'a', { date: '2026-12-24', name: ' Diwali break ' })).toEqual({ ok: true, id: 'h1' });
    expect(c.calls[0]).toEqual(['add_academy_holiday', { target_academy: 'a', on_in: '2026-12-24', name_in: 'Diwali break' }]);
    const b = rpc({}); expect((await addHoliday(b, 'a', { date: '2026-02-30', name: 'x' })).ok).toBe(false); expect((await addHoliday(b, 'a', { date: '2026-12-24', name: '' })).ok).toBe(false); expect(b.calls).toHaveLength(0);
  });
  it('HD-03 remove calls the function once; failures readable', async () => { const c = rpc({ data: true }); expect((await removeHoliday(c, 'h1')).ok).toBe(true); expect(c.calls[0]).toEqual(['remove_academy_holiday', { target_holiday: 'h1' }]); });
  it('HD-07 errors, throws and null client are readable', async () => { for (const x of [() => addHoliday(rpc({ error: { message: 'dup' } }), 'a', { date: '2026-12-24', name: 'x' }), () => removeHoliday(rpc('throw'), 'h'), () => removeHoliday(null, 'h')]) { const r = await x(); expect(r.ok).toBe(false); if (!r.ok) expect(r.reason.length).toBeGreaterThan(5); } });
  it('HD-04 loadHolidayDates reads only this academy and returns dates', async () => {
    const { client, calls } = fakeSupabase(c => ({ data: c.offset === 0 ? [{ id: '1', on_date: '2026-12-24' }, { id: '2', on_date: '2026-12-31' }] : [] }));
    expect(await loadHolidayDates(client as any, 'acad')).toEqual(['2026-12-24', '2026-12-31']); expect(calls.every(c => c.filters.some(f => f[0] === 'eq' && f[1] === 'academy_id' && f[2] === 'acad'))).toBe(true);
  });
});
