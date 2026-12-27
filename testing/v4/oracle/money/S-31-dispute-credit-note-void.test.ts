// S-31 oracle (independent). Requirement: pack row S-31, prototype v4 view `inv` (Corrections): A.dispute, A.credit, A.void.
// "Dispute opened; credit note of an amount not above balance; void only when all receipts reversed."
import { creditInput } from '../../../../src/fees/money';
import { shipped } from '../../../../src/library';
import { describe, expect, it } from 'vitest';
import { readText } from '../../helpers';
import { A, U, moneyDb } from './_fixture';

describe('S-31 dispute, credit note and void (database)', () => {
  const m = moneyDb();
  const credit = (paise: number, reason: string, req = m.rid()) => m.one('select public.issue_fee_credit_note($1,$2,$3::bigint,$4,$5) as id', [A.academy, A.invoice, paise, reason, req]);
  const creditOk = (paise: number, reason: string) => m.accepted('select public.issue_fee_credit_note($1,$2,$3::bigint,$4,$5)', [A.academy, A.invoice, paise, reason, m.rid()]);
  const dispute = (state: string, reason: string) => m.accepted('select public.set_fee_invoice_dispute($1,$2,$3,$4)', [A.academy, A.invoice, state, reason]);

  it('S-31 T1 a dispute needs a reason; with one it is Open, changes no money, and resolving also needs a reason', async () => {
    await m.pay(50000);
    expect(await dispute('Open', '')).toBe(false);
    expect(await dispute('Open', '   ')).toBe(false);
    expect(await dispute('Open', 'Missed two classes')).toBe(true);
    expect((await m.one('select state, reason from public.fee_invoice_disputes where invoice_id=$1', [A.invoice]))).toEqual({ state: 'Open', reason: 'Missed two classes' });
    expect(await m.balance()).toEqual({ balance: 70000, paid: 50000, credit: 0 });
    expect(await dispute('Resolved', '')).toBe(false);
    expect(await dispute('Resolved', 'Agreed a credit')).toBe(true);
    expect((await m.one('select state from public.fee_invoice_disputes where invoice_id=$1', [A.invoice])).state).toBe('Resolved');
  });
  it('S-31 T2 boundary: with Rs 700 left, a credit note of Rs 700 is accepted and one rupee over (Rs 701) is refused', async () => {
    await m.pay(50000);
    expect(await creditOk(70100, 'Goodwill')).toBe(false);
    expect(await m.balance()).toEqual({ balance: 70000, paid: 50000, credit: 0 });
    expect(await creditOk(70000, 'Goodwill')).toBe(true);
    expect(await m.balance()).toEqual({ balance: 0, paid: 50000, credit: 70000 });
  });
  it('S-31 T3 a credit note needs a reason and a positive amount; nothing due means no credit', async () => {
    expect(await creditOk(1000, '')).toBe(false);
    expect(await creditOk(1000, '   ')).toBe(false);
    expect(await creditOk(0, 'Zero')).toBe(false);
    expect(await creditOk(-500, 'Negative')).toBe(false);
    expect(await m.balance()).toEqual({ balance: 120000, paid: 0, credit: 0 });
    await credit(120000, 'Whole fee waived');
    expect(await creditOk(1, 'Nothing is left')).toBe(false);
  });
  it('S-31 T4 a retried credit note (same request) lowers the balance once, not twice', async () => {
    const req = m.rid();
    const a = await credit(20000, 'Goodwill', req); const b = await credit(20000, 'Goodwill', req);
    expect(b.id).toBe(a.id);
    expect(await m.balance()).toEqual({ balance: 100000, paid: 0, credit: 20000 });
  });
  it('S-31 T5 void is refused while a receipt is live and needs a reason; after the receipt is reversed it succeeds', async () => {
    const p = await m.pay(50000);
    expect(await m.accepted('select public.void_fee_invoice($1,$2,$3)', [A.academy, A.invoice, 'Wrong child'])).toBe(false);
    await m.reverse(p, 'Entered twice');
    expect(await m.accepted('select public.void_fee_invoice($1,$2,$3)', [A.academy, A.invoice, ' '])).toBe(false);
    expect((await m.one('select voided_at is not null v from public.fee_invoices where id=$1', [A.invoice])).v).toBe(false);
    expect(await m.accepted('select public.void_fee_invoice($1,$2,$3)', [A.academy, A.invoice, 'Wrong child'])).toBe(true);
    expect((await m.one('select voided_at is not null v, void_reason r from public.fee_invoices where id=$1', [A.invoice]))).toEqual({ v: true, r: 'Wrong child' });
  });
  it('S-31 T6 a voided invoice owes nothing: no new receipt, credit note, dispute or I paid is accepted', async () => {
    await m.one('select public.void_fee_invoice($1,$2,$3)', [A.academy, A.invoice, 'Issued in error']);
    expect(await m.accepted('select public.record_manual_fee_payment($1,$2,$3,100::bigint,$4::date,$5,$6)', [A.academy, A.invoice, m.rid(), '2026-11-05', 'cash', 'r'])).toBe(false);
    expect(await creditOk(100, 'x')).toBe(false);
    expect(await dispute('Open', 'x')).toBe(false);
    await m.as(U.parent);
    expect(await m.accepted('select public.claim_fee_paid($1,$2)', [A.invoice, m.rid()])).toBe(false);
  });
  it('S-31 T7 reconciliation does not count a voided invoice as expected or still to collect', async () => {
    await m.one('select public.void_fee_invoice($1,$2,$3)', [A.academy, A.invoice, 'Issued in error']);
    const r = (await m.one('select public.fee_reconciliation($1,$2::date) as r', [A.academy, '2026-11-01'])).r;
    expect(r.outstanding_paise).toBe(0);
    expect(r.expected_paise).toBe(0);
  });
  it('S-31 T7b the invoice balance of a voided invoice is Rs 0 (prototype: bal() returns 0 when voided), so no screen can show it as owing', async () => {
    await m.one('select public.void_fee_invoice($1,$2,$3)', [A.academy, A.invoice, 'Issued in error']);
    expect((await m.balance()).balance).toBe(0);
  });
  it('S-31 T8 a credit note after a receipt cannot let later receipts exceed what remains', async () => {
    await credit(100000, 'Fee waived');
    const rec = (amt: number) => m.accepted('select public.record_manual_fee_payment($1,$2,$3,$4::bigint,$5::date,$6,$7)', [A.academy, A.invoice, m.rid(), amt, '2026-11-05', 'cash', 'r']);
    expect(await rec(20001)).toBe(false);
    expect(await rec(20000)).toBe(true);
    expect((await m.balance()).balance).toBe(0);
  });
  it('S-31 T9 another academy owner and a parent cannot issue a credit note, void or open a dispute', async () => {
    for (const u of [U.otherCoach, U.parent, U.stranger]) {
      await m.as(u);
      expect(await creditOk(100, 'x')).toBe(false);
      expect(await m.accepted('select public.void_fee_invoice($1,$2,$3)', [A.academy, A.invoice, 'x'])).toBe(false);
      expect(await dispute('Open', 'x')).toBe(false);
    }
    await m.as(U.coach);
    expect(await m.balance()).toEqual({ balance: 120000, paid: 0, credit: 0 });
  });
});

describe('S-31 screen copy (prototype Corrections)', () => {
  it('S-31 T10 the credit refusal says "Credit cannot exceed the balance." and a missing reason says "A reason is required."', () => {
    // The words live in the wording library since 24 Dec 2026 (QA-DEF-13359): what is said is checked, not where it is written.
    expect(creditInput('2', 'x', 100)).toEqual({ ok: false, message: 'Credit cannot exceed the balance.' });
    expect(creditInput('1', ' ', 100)).toEqual({ ok: false, message: 'A reason is required.' });
    expect(readText('src/fees/FeesScreen.tsx')).toContain("wrong('void', t('feerecords.reverse-first'))"); expect(shipped('feerecords.reverse-first')).toBe('Reverse every receipt before voiding.');
  });
});
