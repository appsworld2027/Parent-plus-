import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { loadAttendanceWindow } from '../src/today/todayTilesService';
import { attendanceMetric } from '../src/today/todayTiles';
import { fakeSupabase } from './support/fakeSupabase';

const now = new Date('2026-12-01T06:00:00Z');
const oneClass = [{ id: 's1', starts_at: '2026-11-20T10:00:00Z', status: 'scheduled' }];
describe('loadAttendanceWindow', () => {
  it('reads 30 days of this academy only', async () => {
    const { client, calls } = fakeSupabase(c => c.table === 'class_sessions' ? { data: oneClass } : { data: [{ session_id: 's1', status: 'present' }] });
    const w = await loadAttendanceWindow('acad', now, client);
    expect(attendanceMetric(w, now).value).toBe('100%');
    expect(calls[0].filters).toContainEqual(['eq', 'academy_id', 'acad']);
    expect(calls[0].filters).toContainEqual(['gte', 'starts_at', '2026-10-31T18:30:00.000Z']);
    expect(calls[1].filters).toContainEqual(['eq', 'academy_id', 'acad']);
  });
  it('a failed marks read throws (tile will say Not available)', async () => {
    const { client } = fakeSupabase(c => c.table === 'class_sessions' ? { data: oneClass } : { error: new Error('boom') });
    await expect(loadAttendanceWindow('acad', now, client)).rejects.toThrow('boom');
  });
  it('a failed sessions read throws', async () => {
    const { client } = fakeSupabase(() => ({ error: new Error('down') }));
    await expect(loadAttendanceWindow('acad', now, client)).rejects.toThrow('down');
  });
  it('no classes gives an empty window (No data, not an error)', async () => {
    const { client } = fakeSupabase(() => ({ data: [] }));
    expect(attendanceMetric(await loadAttendanceWindow('acad', now, client), now).value).toBe('No data');
  });
  it('a possibly truncated class list is refused rather than totalled', async () => {
    const rows = Array.from({ length: 1000 }, (_, i) => ({ id: `s${i}`, starts_at: '2026-11-20T10:00:00Z', status: 'scheduled' }));
    const { client } = fakeSupabase(() => ({ data: rows }));
    await expect(loadAttendanceWindow('acad', now, client)).rejects.toThrow('Too many classes');
  });
  it('more than 1000 marks are paged, none dropped', async () => {
    const { client } = fakeSupabase(c => c.table === 'class_sessions' ? { data: oneClass }
      : { data: Array.from({ length: c.offset === 0 ? 1000 : 5 }, () => ({ session_id: 's1', status: 'present' })) });
    expect((await loadAttendanceWindow('acad', now, client)).marks).toHaveLength(1005);
  });
  it('window starts at academy-local midnight 30 days ago (19:00 UTC is already the next day in India)', async () => {
    const late = new Date('2026-12-01T19:00:00Z'); // Dec 2, 00:30 IST -> start Nov 2 00:00 IST = 2026-11-01T18:30Z
    const { client, calls } = fakeSupabase(() => ({ data: [] }));
    await loadAttendanceWindow('acad', late, client);
    expect(calls[0].filters).toContainEqual(['gte', 'starts_at', '2026-11-01T18:30:00.000Z']);
  });
  it('marks paging sorts by the full key (session_id, student_id)', async () => {
    const { client, calls } = fakeSupabase(c => c.table === 'class_sessions' ? { data: oneClass } : { data: [] });
    await loadAttendanceWindow('acad', now, client);
    const orders = calls[1].filters.filter(f => f[0] === 'order').map(f => f[1]);
    expect(orders).toEqual(['session_id', 'student_id']);
  });
  it('with a ties-shuffling database, paging by the full key gives the right percentage', async () => {
    // 1500 marks for one class: 750 present, 750 absent, distinct students. A backend that breaks ties arbitrarily
    // (reversing tie order every call) duplicates/drops rows across pages unless the sort key is unique.
    const all = Array.from({ length: 1500 }, (_, i) => ({ session_id: 's1', student_id: `st${String(i).padStart(4, '0')}`, status: i < 750 ? 'present' : 'absent' }));
    let call = 0;
    const client = { from: (table: string) => {
      const cols: string[] = []; let from = 0, to = 0;
      const b: any = { select: () => b, eq: () => b, gte: () => b, lte: () => b, limit: () => b, in: () => b, order: (c: string) => { cols.push(c); return b; }, range: (f: number, t: number) => { from = f; to = t; return b; } };
      b.then = (resolve: any) => {
        if (table === 'class_sessions') return Promise.resolve({ data: oneClass, error: null }).then(resolve);
        call += 1;
        const rows = [...all].sort((a, z) => cols.includes('student_id') ? a.student_id.localeCompare(z.student_id) : 0);
        const ordered = cols.includes('student_id') ? rows : (call % 2 ? rows : rows.reverse());
        return Promise.resolve({ data: ordered.slice(from, to + 1).map(({ session_id, status }) => ({ session_id, status })), error: null }).then(resolve);
      };
      return b;
    } };
    const w = await loadAttendanceWindow('acad', now, client);
    expect(w.marks).toHaveLength(1500);
    expect(attendanceMetric(w, now).value).toBe('50%');
  });
});
