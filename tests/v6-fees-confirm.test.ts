// V6-SCR-47 "Confirm paid": money is recorded at most once and never claimed on a failure.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { createPendingFees } from '../src/fees/pending';
import type { StudentFee } from '../src/fees/summary';
import { feeFailure } from '../src/fees/service';
import { isConfirm, needsClass, paidOperation, sendPaid } from '../src/v6/growth/feesConfirm';

const row = (over: Partial<StudentFee> = {}): StudentFee => ({ enrolment: 'e1', studentId: 'k1', student: 'Kabir', batchId: 'b1', batch: 'Beginners', expected: 200000, collected: 0, pending: 200000, invoice: null, voided: false, archived: false, ...over });
const storage = () => { const m = new Map<string, string>(); return { m, getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); }, removeItem: async (k: string) => { m.delete(k); } }; };
const pending = { version: 1 as const, owner: 'u1', academy: 'a1', operation: paidOperation(row(), 'r1', '2026-12', '2026-12-21', 'upi') };
describe('confirm paid', () => {
  it('records what is left of the fee, today, by the way the coach says (QA-DEF-14606)', () => expect(paidOperation(row({ pending: 50000, invoice: { id: 'i1' } as never }), 'r1', '2026-12', '2026-12-21', 'cash')).toEqual({ kind: 'collection', id: 'r1', enrolment: 'e1', month: '2026-12-01', invoice: 'i1', fee: 200000, amount: 50000, date: '2026-12-21', method: 'cash', reference: '' }));
  it('saved: written down before it is sent, forgotten after', async () => {
    const s = storage(), run = vi.fn(async () => { expect(s.m.size).toBe(1); return 'i1'; });
    expect(await sendPaid(pending, createPendingFees(s), run)).toBe('saved'); expect(s.m.size).toBe(0);
  });
  it('a lost answer stays written down, and the same request goes again', async () => {
    const s = storage(), store = createPendingFees(s), run = vi.fn().mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce('i1');
    expect(await sendPaid(pending, store, run)).toBe('unsure'); const kept = await store.read('u1', 'a1'); expect(kept).toEqual(pending);
    expect(await sendPaid(kept!, store, run)).toBe('saved'); expect(run.mock.calls[1]).toEqual(run.mock.calls[0]);
  });
  it.each(['40001', 'P0409'])('a refusal by the database (%s) is not a payment and does not block the next one', async code => {
    const s = storage(); expect(await sendPaid(pending, createPendingFees(s), async () => { throw { code }; })).toBe('rejected'); expect(s.m.size).toBe(0); expect(feeFailure({ code }, 'other')).toContain('The fee or balance changed.');
  });
  it('nothing is sent when it cannot be written down, or while another payment is unanswered', async () => {
    const run = vi.fn(), s = storage(), store = createPendingFees(s);
    expect(await sendPaid(pending, { ...store, save: async () => { throw new Error('full'); } }, run)).toBe('not-kept');
    await store.save(pending); expect(await sendPaid({ ...pending, operation: { ...pending.operation, id: 'r2' } }, store, run)).toBe('not-kept'); expect(run).not.toHaveBeenCalled();
  });
  it('only a payment is repeated from this screen; a reversal, void or new invoice left by the full records is not', () => {
    expect(isConfirm(pending)).toBe(true);
    for (const operation of [{ kind: 'reverse', id: 'r', invoice: 'i', payment: 'p', reason: 'x' }, { kind: 'void', id: 'r', invoice: 'i', reason: 'x' }, { kind: 'invoice', id: 'r', enrolment: 'e', month: '2026-12-01', due: '2026-12-31', amount: 1 }] as const) expect(isConfirm({ ...pending, operation }), operation.kind).toBe(false);
  });
  it('the class is shown only where a name repeats', () => { const a = row(), b = row({ enrolment: 'e2' }), c = row({ student: 'Diya' }); expect([needsClass([a, b, c], a), needsClass([a, b, c], c)]).toEqual([true, false]); });
});
