// G5a follow-up rules and service (FU-01..05, 07). Fictional data only.
import { describe, expect, it } from 'vitest';
import { OUTCOMES, checkTitle, isOverdue, sortOpen, addFollowup, closeFollowup, type Followup, type RpcLike } from '../src/followups/rules';
const rpc = (r: { data?: unknown; error?: unknown } | 'throw') => { const calls: [string, unknown][] = []; const c: RpcLike & { calls: typeof calls } = { calls, rpc: async (n, a) => { calls.push([n, a]); if (r === 'throw') throw new Error('offline'); return { data: r.data ?? null, error: (r.error as any) ?? null }; } }; return c; };
const f = (id: string, due: string | null, at: string): Followup => ({ id, title: id, kind: 'other', student_id: null, due_on: due, status: 'open', outcome: null, created_at: at });
describe('followup rules', () => {
  it('FU-02 title 1..120 after trimming', () => { expect(checkTitle('  ')).toContain('Enter'); expect(checkTitle('x'.repeat(121))).toContain('120'); expect(checkTitle('x'.repeat(120))).toBeNull(); expect(checkTitle(' Call parent ')).toBeNull(); });
  it('FU-03 the outcome list is fixed', () => { expect(OUTCOMES).toEqual(['Paid, recorded', 'Parent replied', 'Done', 'No longer needed']); });
  it('FU-04 overdue only when due before today; ordering overdue, due soon, undated', () => {
    expect(isOverdue(f('a', '2026-11-29', 'x'), '2026-11-30')).toBe(true); expect(isOverdue(f('a', '2026-11-30', 'x'), '2026-11-30')).toBe(false); expect(isOverdue(f('a', null, 'x'), '2026-11-30')).toBe(false);
    const rows = [f('undated-late', null, '2026-11-03'), f('future', '2026-12-05', '2026-11-01'), f('overdue-2', '2026-11-20', '2026-11-02'), f('overdue-1', '2026-11-10', '2026-11-04'), f('undated-early', null, '2026-11-01')];
    expect(sortOpen(rows, '2026-11-30').map(r => r.id)).toEqual(['overdue-1', 'overdue-2', 'future', 'undated-early', 'undated-late']);
  });
  it('FU-01 addFollowup trims, sends optional fields, returns id; invalid never reaches the database', async () => {
    const c = rpc({ data: 'f1' }); expect(await addFollowup(c, 'a', { title: ' Call Fictional Ria ', kind: 'parent', student: 's1', due: '2026-12-01' })).toEqual({ ok: true, id: 'f1' });
    expect(c.calls[0]).toEqual(['add_followup', { target_academy: 'a', title_in: 'Call Fictional Ria', kind_in: 'parent', student_in: 's1', due_in: '2026-12-01' }]);
    const bad = rpc({}); expect((await addFollowup(bad, 'a', { title: '', kind: 'other', student: null, due: null })).ok).toBe(false); expect(bad.calls).toHaveLength(0);
    expect((await addFollowup(bad, 'a', { title: 'x', kind: 'other', student: null, due: '2026-13-45' })).ok).toBe(false);
  });
  it('FU-03 closeFollowup requires a listed outcome and never reaches the database otherwise', async () => {
    const c = rpc({ data: true }); expect((await closeFollowup(c, 'f1', 'Done')).ok).toBe(true); expect(c.calls[0]).toEqual(['close_followup', { target_followup: 'f1', outcome_in: 'Done' }]);
    expect((await closeFollowup(c, 'f1', 'whatever' as never)).ok).toBe(false); expect(c.calls).toHaveLength(1);
  });
  it('FU-07 failures, throws and null client are readable', async () => {
    for (const x of [() => addFollowup(rpc({ error: { message: 'x' } }), 'a', { title: 'x', kind: 'other', student: null, due: null }), () => closeFollowup(rpc('throw'), 'f', 'Done'), () => closeFollowup(null, 'f', 'Done')]) { const r = await x(); expect(r.ok).toBe(false); if (!r.ok) expect(r.reason.length).toBeGreaterThan(5); }
  });
});
