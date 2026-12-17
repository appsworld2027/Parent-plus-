// QA-DEF-6315/6317: the parent's receipts read (rows of the actively linked child only; malformed rows dropped; not installed -> null).
import { describe, expect, it } from 'vitest';
import { loadParentReceipts, loadParentInvoices } from '../src/parent/fees';

const link = (n: number, active = true) => ({ academy_id: `a${n}`, student_id: `s${n}`, active });
const rec = (n: number, extra: Record<string, unknown> = {}) => ({ payment_id: `p${n}-0000-0000`, invoice_id: `i${n}`, student_id: `s${n}`, academy_id: `a${n}`, academy_name: 'Fictional Studio', billing_month: '2026-12-01', amount_paise: 50000, method: 'cash', paid_on: '2026-12-02', recorded_at: '2026-12-02T10:00:00Z', ...extra });
const client = (r: { data: unknown; error: unknown }) => { const calls: string[] = []; return { calls, rpc: (fn: string) => { calls.push(fn); return Promise.resolve(r); } }; };

describe('loadParentReceipts', () => {
  it('keeps only payments of an ACTIVE link, asks list_parent_fee_receipts once', async () => {
    const c = client({ data: [rec(1), rec(2), rec(9)], error: null });
    const out = await loadParentReceipts(c as never, [link(1), link(2, false)]);
    expect(out!.map(r => r.payment_id)).toEqual(['p1-0000-0000']); expect(c.calls).toEqual(['list_parent_fee_receipts']);
  });
  it('drops malformed rows (non-positive or fractional amount, bad day, missing id) and keeps a null method', async () => {
    const c = client({ data: [rec(1, { amount_paise: 0 }), rec(1, { amount_paise: 1.5 }), rec(1, { billing_month: 'x' }), rec(1, { payment_id: '' }), rec(1, { method: null, paid_on: null })], error: null });
    const out = (await loadParentReceipts(c as never, [link(1)]))!;
    expect(out.length).toBe(1); expect(out[0].method).toBeNull(); expect(out[0].paid_on).toBeNull();
  });
  it('no active link asks nothing; failure throws; not installed returns null', async () => {
    const c = client({ data: [], error: null });
    expect(await loadParentReceipts(c as never, [link(1, false)])).toEqual([]); expect(c.calls).toEqual([]);
    await expect(loadParentReceipts(client({ data: null, error: { code: '500' } }) as never, [link(1)])).rejects.toThrow();
    expect(await loadParentReceipts(client({ data: null, error: { code: 'PGRST202' } }) as never, [link(1)])).toBeNull();
  });
});

describe('loadParentInvoices carries the invoice total and what is paid (QA-DEF-6317)', () => {
  const inv = (extra: Record<string, unknown> = {}) => ({ invoice_id: 'i1', student_id: 's1', academy_id: 'a1', academy_name: 'Fictional Studio', billing_month: '2026-12-01', due_on: '2026-12-10', balance_paise: 100000, open_claim: false, ...extra });
  it('reads amount_paise, paid_paise and credit_paise; an older server without them gives null total, 0 paid, 0 credit', async () => {
    const withTotals = await loadParentInvoices(client({ data: [inv({ amount_paise: 150000, paid_paise: 50000, credit_paise: 0 })], error: null }) as never, [link(1)]);
    expect(withTotals![0]).toMatchObject({ amount_paise: 150000, paid_paise: 50000, credit_paise: 0 });
    const old = await loadParentInvoices(client({ data: [inv()], error: null }) as never, [link(1)]);
    expect(old![0]).toMatchObject({ amount_paise: null, paid_paise: 0, credit_paise: 0 });
  });
  it('a nonsense total (negative, fractional, smaller than what is paid plus balance is NOT trusted) falls back to unknown', async () => {
    const out = await loadParentInvoices(client({ data: [inv({ amount_paise: -1, paid_paise: 1.5 })], error: null }) as never, [link(1)]);
    expect(out![0]).toMatchObject({ amount_paise: null, paid_paise: 0 });
  });
});
