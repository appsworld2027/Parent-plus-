// S-29 oracle (independent). Requirement: pack row S-29 and prototype v4 view `upi`.
// "UPI link opens with the right amount; parent taps I paid; coach confirms once; double confirm creates one receipt."
import { describe, expect, it } from 'vitest';
import { upiLink } from '../../../../src/fees/upiLink';
import { readText } from '../../helpers';
import { A, U, moneyDb } from './_fixture';

const q = (link: string) => new URL(link.replace(/^upi:\/\//, 'https://')).searchParams;
const base = { vpa: 'coach@examplebank', payee: 'Oracle Studio', amountPaise: 120000, note: 'Pottery 2026-11' };

describe('S-29 UPI link format (prototype: upi://pay?pa=&pn=&am=&tn=)', () => {
  it('S-29 T1 link for Rs 1,200 carries payee address, name, amount with two decimals and the note', () => {
    const link = upiLink(base)!;
    expect(link.startsWith('upi://pay?')).toBe(true);
    expect(q(link).get('pa')).toBe('coach@examplebank');
    expect(q(link).get('pn')).toBe('Oracle Studio');
    expect(q(link).get('am')).toBe('1200.00');
    expect(q(link).get('tn')).toBe('Pottery 2026-11');
  });
  it('S-29 T2 amounts are rupees with exactly two decimals (1 paisa, 70,000 paise, 119,999 paise)', () => {
    expect(q(upiLink({ ...base, amountPaise: 1 })!).get('am')).toBe('0.01');
    expect(q(upiLink({ ...base, amountPaise: 70000 })!).get('am')).toBe('700.00');
    expect(q(upiLink({ ...base, amountPaise: 119999 })!).get('am')).toBe('1199.99');
  });
  it('S-29 T3 no link at all for a bad VPA, a zero or negative amount, or a blank payee', () => {
    for (const vpa of ['coach', 'coach@', '@bank', 'co ach@bank', '']) expect(upiLink({ ...base, vpa })).toBeNull();
    for (const amountPaise of [0, -1, -120000]) expect(upiLink({ ...base, amountPaise })).toBeNull();
    expect(upiLink({ ...base, payee: '  ' })).toBeNull();
  });
  it('S-29 T4 a hostile note or payee cannot add or replace the amount or the payee address', () => {
    const link = upiLink({ ...base, payee: 'Studio&am=1', note: 'x&am=1&pa=thief@bank' })!;
    expect(q(link).getAll('am')).toEqual(['1200.00']);
    expect(q(link).getAll('pa')).toEqual(['coach@examplebank']);
  });
  it('S-29 T5 a long note is shortened to the 50 characters UPI allows and the amount survives', () => {
    const link = upiLink({ ...base, note: 'n'.repeat(120) })!;
    expect(q(link).get('tn')!.length).toBeLessThanOrEqual(50);
    expect(q(link).get('am')).toBe('1200.00');
  });
});

describe('S-29 screens carry the prototype copy', () => {
  const card = readText('src/fees/UpiPayCard.tsx');
  it('S-29 T6 parent button, coach button and the two honest messages use the prototype words', () => {
    expect(card).toContain('I have paid');
    expect(card).toContain('Confirm receipt');
    expect(card).toContain('Receipt recorded once.');
    expect(card).toContain('Plain UPI link. The app never moves money and never marks anything paid on its own.');
  });
});

describe('S-29 I paid and the single receipt (database)', () => {
  const m = moneyDb();
  it('S-29 T7 the family sees the SERVER balance in the pay target; after a Rs 500 part payment it is Rs 700 and the note holds no child name', async () => {
    await m.one('select public.set_academy_payment_settings($1,$2,$3)', [A.academy, 'coach@examplebank', 'Oracle Studio']);
    await m.as(U.parent);
    const full = (await m.one('select public.get_fee_payment_target($1) as t', [A.invoice])).t;
    expect(full.amount_paise).toBe(120000);
    expect(full.vpa).toBe('coach@examplebank');
    expect(full.note).toBe('Pottery 2026-11');
    expect(full.note.length).toBeLessThanOrEqual(50);
    expect(JSON.stringify(full)).not.toContain('Oracle Child');
    await m.as(U.coach); await m.pay(50000);
    await m.as(U.parent);
    expect((await m.one('select public.get_fee_payment_target($1) as t', [A.invoice])).t.amount_paise).toBe(70000);
  });
  it('S-29 T8 tapping I paid creates no receipt and changes no balance (the app never marks anything paid)', async () => {
    await m.claim();
    expect(await m.receipts()).toBe(0);
    expect(await m.balance()).toEqual({ balance: 120000, paid: 0, credit: 0 });
  });
  it('S-29 T9 I paid, then confirm twice with different request ids: exactly one receipt of Rs 1,200, balance zero', async () => {
    const c = await m.claim();
    const first = await m.confirm(c); const second = await m.confirm(c); const third = await m.confirm(c);
    expect(second).toBe(first); expect(third).toBe(first);
    expect(await m.receipts()).toBe(1);
    expect(await m.balance()).toEqual({ balance: 0, paid: 120000, credit: 0 });
    expect((await m.one('select method, amount_paise::int a from public.fee_payments where id=$1', [first]))).toMatchObject({ method: 'upi', a: 120000 });
  });
  it('S-29 T10 a second I paid tap by the family is the same claim, not a second one', async () => {
    const a = await m.claim(); const b = await m.claim();
    expect(b).toBe(a);
    expect(Number((await m.one('select count(*)::int n from public.fee_payment_claims')).n)).toBe(1);
  });
  it('S-29 T11 only the coach confirms; a parent, a stranger and another academy owner cannot, and no receipt appears', async () => {
    const c = await m.claim();
    for (const u of [U.parent, U.stranger, U.otherCoach]) { await m.as(u); expect(await m.accepted('select public.confirm_upi_claim($1,$2,$3)', [A.academy, c, m.rid()])).toBe(false); }
    expect(await m.receipts()).toBe(0);
  });
  it('S-29 T12 a stranger and another family cannot say paid for this invoice or read its pay target', async () => {
    for (const u of [U.stranger, U.otherParent]) {
      await m.as(u);
      expect(await m.accepted('select public.claim_fee_paid($1,$2)', [A.invoice, m.rid()])).toBe(false);
      expect(await m.accepted('select public.get_fee_payment_target($1)', [A.invoice])).toBe(false);
    }
  });
  it('S-29 T13 if the coach already recorded the full amount by hand, confirming the claim cannot add a second receipt', async () => {
    const c = await m.claim(); await m.pay(120000);
    await m.accepted('select public.confirm_upi_claim($1,$2,$3)', [A.academy, c, m.rid()]);
    expect(await m.receipts()).toBe(1);
    expect(await m.balance()).toEqual({ balance: 0, paid: 120000, credit: 0 });
  });
  it('S-29 T14 re-confirming an old claim after its receipt was reversed does not create a second receipt', async () => {
    const c = await m.claim(); const p = await m.confirm(c);
    await m.reverse(p, 'Money did not arrive');
    await m.confirm(c);
    expect(await m.receipts()).toBe(1);
    expect((await m.balance()).balance).toBe(120000);
  });
  it('S-29 T15 nothing is due after payment, so another I paid is refused; no card or bank column is stored', async () => {
    const c = await m.claim(); await m.confirm(c);
    await m.as(U.parent);
    expect(await m.accepted('select public.claim_fee_paid($1,$2)', [A.invoice, m.rid()])).toBe(false);
    const cols = (await m.db.query<{ column_name: string }>(`select column_name from information_schema.columns where table_schema='public' and table_name in ('academy_payment_settings','fee_payment_claims','fee_payments')`)).rows.map(r => r.column_name);
    expect(cols.filter(n => /card|cvv|ifsc|account_no|bank_acc|pan\b/.test(n))).toEqual([]);
  });
});
