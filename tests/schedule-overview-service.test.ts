// Schedule overview read (weekly rhythm + missing attendance): one range query, fails loudly, never invents rows.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeSupabase, type Call } from './support/fakeSupabase';

const holder = vi.hoisted(() => ({ client: null as unknown }));
vi.mock('../src/auth/client', () => ({ get supabase() { return holder.client; } }));
vi.mock('../src/diagnostics', () => ({ diagnostics: { record: () => ({ reference: 'ref-1' }) } }));
import { loadScheduleOverview } from '../src/classes/service';

function use(handler: (call: Call) => { data?: unknown[]; error?: unknown }) { const f = fakeSupabase(handler); holder.client = f.client; return f; }

describe('loadScheduleOverview', () => {
  beforeEach(() => { holder.client = null; });
  it('SCH-10 throws when the client is unavailable', async () => { await expect(loadScheduleOverview('a', '2026-12-01T06:00:00Z')).rejects.toThrow('Client unavailable'); });
  it('SCH-11 reads one academy-scoped window of class sessions (30 days back, 30 days ahead) and returns the rows', async () => {
    const f = use(() => ({ data: [{ id: 's1' }] }));
    const rows = await loadScheduleOverview('acad', '2026-12-01T06:00:00Z');
    expect(rows).toEqual([{ id: 's1' }]); expect(f.calls).toHaveLength(1);
    const call = f.calls[0];
    expect(call.table).toBe('class_sessions');
    expect(call.filters).toContainEqual(['eq', 'academy_id', 'acad']);
    expect(call.filters).toContainEqual(['gte', 'starts_at', '2026-11-01T06:00:00.000Z']);
    expect(call.filters).toContainEqual(['lt', 'starts_at', '2026-12-31T06:00:00.000Z']);
  });
  it('SCH-12 a read error is thrown, never turned into an empty list', async () => {
    use(() => ({ error: { message: 'boom' } }));
    await expect(loadScheduleOverview('a', '2026-12-01T06:00:00Z')).rejects.toMatchObject({ message: 'boom' });
  });
});
