import { describe, expect, it, vi } from 'vitest';
const invoke = vi.fn(async (..._a: unknown[]) => ({ data: null, error: null }));
vi.mock('../src/auth/client', () => ({ supabase: { functions: { invoke: (...a: unknown[]) => invoke(...a) } } }));
import { notifyFamilies } from '../src/today/pushNotify';
import { announcementProblem } from '../src/today/announcementRules';
import { announcementsForChild } from '../src/parent/announcements';
describe('class announcements rules', () => {
  it('CA-03/04 blank and over-long text are refused', () => {
    expect(announcementProblem('  ')).not.toBeNull();
    expect(announcementProblem('x'.repeat(501))).not.toBeNull();
    expect(announcementProblem('x'.repeat(500))).toBeNull();
  });
  it('CA-06 shows a child only their announcements, newest first', () => {
    const rows = [{ id: '1', child_id: 'a', batch_name: 'B', body: 'old', created_at: '2026-11-01T00:00:00Z' }, { id: '2', child_id: 'a', batch_name: 'B', body: 'new', created_at: '2026-11-02T00:00:00Z' }, { id: '3', child_id: 'b', batch_name: 'B', body: 'x', created_at: '2026-11-03T00:00:00Z' }];
    expect(announcementsForChild(rows, 'a').map(r => r.id)).toEqual(['2', '1']);
  });
  it('C9.2 push request carries no coach text or batch name', async () => {
    await (notifyFamilies as (...a: unknown[]) => Promise<void>)('11111111-1111-1111-1111-111111111111', 'Aarav has a fever');
    expect(invoke).toHaveBeenCalledTimes(1);
    const [fn, opts] = invoke.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(fn).toBe('notify-batch');
    expect(opts.body).toEqual({ batch_id: '11111111-1111-1111-1111-111111111111' });
  });
});
