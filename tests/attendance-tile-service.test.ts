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
    expect(calls[0].filters).toContainEqual(['gte', 'starts_at', '2026-11-01T06:00:00.000Z']);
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
});
