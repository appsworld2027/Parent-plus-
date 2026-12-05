// S-30 oracle (independent). Requirement: pack row S-30, prototype v4 views `inv` and `reverse`.
// "Part payment and receipt reversal: original kept, balance recalculated, reason required."
import { describe, expect, it } from 'vitest';
import { readText } from '../../helpers';
import { A, U, moneyDb } from './_fixture';

describe('S-30 part payment and reversal (database)', () => {
  const m = moneyDb();
  it('S-30 T1 a part payment of Rs 500 on Rs 1,200 leaves Rs 700; a second of Rs 700 clears it to zero', async () => {
    await m.pay(50000);
    expect(await m.balance()).toEqual({ balance: 70000, paid: 50000, credit: 0 });
    await m.pay(70000);
    expect(await m.balance()).toEqual({ balance: 0, paid: 120000, credit: 0 });
    expect(await m.receipts()).toBe(2);
  });
  it('S-30 T2 reversing the Rs 500 receipt keeps the original row, restores Rs 1,200 and records reason, actor and time', async () => {
    const p = await m.pay(50000);
    await m.reverse(p, 'Cheque bounced');
    expect(await m.receipts()).toBe(1);
    expect(await m.balance()).toEqual({ balance: 120000, paid: 0, credit: 0 });
    const original = await m.one('select amount_paise::int a from public.fee_payments where id=$1', [p]);
    expect(original.a).toBe(50000);
    const h = await m.one('select reason, reversed_by, reversed_at is not null as stamped from public.fee_payment_reversals where payment_id=$1', [p]);
    expect(h).toEqual({ reason: 'Cheque bounced', reversed_by: U.coach, stamped: true });
    const detail = (await m.one('select public.get_fee_invoice($1,$2) as d', [A.academy, A.invoice])).d;
    expect(detail.payments).toHaveLength(1);
    expect(detail.payments[0].reversal.reason).toBe('Cheque bounced');
  });
  it('S-30 T3 a reversal without a reason (empty, spaces, null) is refused and the receipt stays live', async () => {
    const p = await m.pay(50000);
    for (const reason of ['', '   ', '\n\t']) expect(await m.accepted('select public.reverse_manual_fee_payment($1,$2,$3,$4)', [A.academy, p, m.rid(), reason])).toBe(false);
    expect(await m.accepted('select public.reverse_manual_fee_payment($1,$2,$3,$4)', [A.academy, p, m.rid(), null])).toBe(false);
    expect(Number((await m.one('select count(*)::int n from public.fee_payment_reversals')).n)).toBe(0);
    expect((await m.balance()).balance).toBe(70000);
  });
  it('S-30 T4 a receipt cannot be reversed twice; the first reason is kept; the same retry is accepted once', async () => {
    const p = await m.pay(50000); const req = m.rid();
    await m.reverse(p, 'Entered twice', req);
    expect(await m.accepted('select public.reverse_manual_fee_payment($1,$2,$3,$4)', [A.academy, p, m.rid(), 'A second reason'])).toBe(false);
    await m.reverse(p, 'Entered twice', req);
    expect(Number((await m.one('select count(*)::int n from public.fee_payment_reversals where payment_id=$1', [p])).n)).toBe(1);
    expect((await m.one('select reason from public.fee_payment_reversals where payment_id=$1', [p])).reason).toBe('Entered twice');
  });
  it('S-30 T5 reversing one of two receipts recalculates only that part (500 + 300 paid, reverse 300, balance 700)', async () => {
    await m.pay(50000); const second = await m.pay(30000);
    expect((await m.balance()).balance).toBe(40000);
    await m.reverse(second, 'Wrong child');
    expect(await m.balance()).toEqual({ balance: 70000, paid: 50000, credit: 0 });
  });
  it('S-30 T6 a receipt above the balance, a zero or negative receipt, and a future date are refused', async () => {
    await m.pay(50000);
    const rec = (amt: number, date: string) => m.accepted('select public.record_manual_fee_payment($1,$2,$3,$4::bigint,$5::date,$6,$7)', [A.academy, A.invoice, m.rid(), amt, date, 'upi', 'r']);
    expect(await rec(70001, '2026-11-05')).toBe(false);
    expect(await rec(0, '2026-11-05')).toBe(false);
    expect(await rec(-100, '2026-11-05')).toBe(false);
    expect(await rec(100, '2099-01-01')).toBe(false);
    expect(await m.balance()).toEqual({ balance: 70000, paid: 50000, credit: 0 });
  });
  it('S-30 T7 only the invoice owner reverses: a parent, a stranger and the other academy owner are refused', async () => {
    const p = await m.pay(50000);
    for (const u of [U.parent, U.stranger, U.otherCoach]) { await m.as(u); expect(await m.accepted('select public.reverse_manual_fee_payment($1,$2,$3,$4)', [A.academy, p, m.rid(), 'Not mine'])).toBe(false); }
    await m.as(U.coach);
    expect((await m.balance()).balance).toBe(70000);
  });
  it('S-30 T8 receipts are append-only: the coach role cannot edit or delete a receipt or its reversal directly', async () => {
    const p = await m.pay(50000); await m.reverse(p, 'Bounced');
    expect(await m.accepted('update public.fee_payments set amount_paise=1 where id=$1', [p])).toBe(false);
    expect(await m.accepted('delete from public.fee_payments where id=$1', [p])).toBe(false);
    expect(await m.accepted('delete from public.fee_payment_reversals where payment_id=$1', [p])).toBe(false);
    expect(await m.accepted(`update public.fee_payment_reversals set reason='changed' where payment_id=$1`, [p])).toBe(false);
    expect(await m.receipts()).toBe(1);
  });
});

describe('S-30 screen copy (prototype view `reverse`)', () => {
  const screen = readText('src/fees/FeesScreen.tsx');
  it('S-30 T9 the reverse screen says a reversal is not a refund and the original is kept, and demands a reason', () => {
    expect(screen).toContain('A reversal is not a refund. The original is kept.');
    expect(screen).toMatch(/Reason \(required\)|A reason is required/);
  });
});
