// Loader for G6 cards: pages past 1000 rows, scopes every read to the academy, fails closed (CK-05, RP-05).
import { describe, expect, it } from 'vitest';
import { fakeSupabase } from './support/fakeSupabase';
import { pagedRows, loadAttendanceData } from '../src/reports/data';

// Real column names (supabase/migrations/202611110001_coach_foundation.sql): attendance has NO id; its key is (session_id, student_id).
const COLUMNS: Record<string, string[]> = { attendance: ['academy_id', 'session_id', 'student_id', 'batch_id', 'status', 'updated_at'] };
describe('report data loader', () => {
  it('HIGH-1 attendance read uses only real columns and orders by its real key', async () => {
    const { client, calls } = fakeSupabase(c => ({ data: c.table === 'class_sessions' ? [{ id: 's1', batch_id: 'b', starts_at: '2026-11-01T00:00:00Z', status: 'completed' }] : [] }));
    await loadAttendanceData(client as any, 'acad', '2026-10-01T00:00:00Z');
    const a = calls.find(c => c.table === 'attendance')!; const sel = String(a.filters.find(f => f[0] === 'select')![1]).split(',');
    for (const col of sel) expect(COLUMNS.attendance).toContain(col);
    const ord = a.filters.filter(f => f[0] === 'order').map(f => f[1]); expect(ord).toEqual(['session_id', 'student_id']);
  });
  it('CK-05 pages until a short page and scopes by academy', async () => {
    const { client, calls } = fakeSupabase(c => ({ data: Array.from({ length: c.offset === 0 ? 500 : c.offset === 500 ? 500 : 7 }, (_, i) => ({ id: `${c.offset}-${i}` })) }));
    const rows = await pagedRows(client as any, 'students', 'id', 'acad');
    expect(rows.length).toBe(1007); expect(calls.length).toBe(3); expect(calls.every(c => c.filters.some(f => f[0] === 'eq' && f[1] === 'academy_id' && f[2] === 'acad'))).toBe(true);
  });
  it('RP-05 an error on any page rejects (nothing partial is shown)', async () => {
    const { client } = fakeSupabase(c => c.offset === 0 ? { data: Array.from({ length: 500 }, (_, i) => ({ id: i })) } : { error: { message: 'x' } });
    await expect(pagedRows(client as any, 'students', 'id', 'acad')).rejects.toBeTruthy();
  });
  it('CK-05 attendance data: marks fetched in chunks of 100 sessions, empty sessions skip the marks read', async () => {
    const sess = Array.from({ length: 230 }, (_, i) => ({ id: `s${i}`, batch_id: 'b', starts_at: '2026-11-01T00:00:00Z', status: 'completed' }));
    const { client, calls } = fakeSupabase(c => c.table === 'class_sessions' ? { data: c.offset === 0 ? sess : [] } : c.table === 'attendance' ? { data: [{ session_id: 's0', student_id: 'a', status: 'absent' }] } : { data: [] });
    const d = await loadAttendanceData(client as any, 'acad', '2026-10-01T00:00:00Z');
    expect(d.sessions.length).toBe(230); expect(calls.filter(c => c.table === 'attendance').length).toBe(3); expect(d.marks.length).toBe(3);
    const none = fakeSupabase(() => ({ data: [] })); const e = await loadAttendanceData(none.client as any, 'acad', '2026-10-01T00:00:00Z');
    expect(e.marks).toEqual([]); expect(none.calls.some(c => c.table === 'attendance')).toBe(false);
  });
});
