// Pure rules for docs/product/fee-receipts (FR-02..07). Fictional data only.
import { describe, expect, it } from 'vitest';
import { balanceAfter, canReceipt, forFamily, receiptNumber, receiptText } from '../src/fees/receipt';
import type { Invoice } from '../src/fees/model';

const invoice = { student_name: 'Fictional Ria', batch_name: 'Fictional Clay Class', billing_month: '2026-11-01' } as never;
const pay = (id: string, extra = {}) => ({ id, amount_paise: 250000, source: 'manual', mode: 'live', paid_on: '2026-11-20', method: 'upi', reference: 'UPI123',
  recorded_at: '2026-11-20T10:00:00Z', recorded_by: null, reversal: null, ...extra }) as never;
describe('fee receipts', () => {
  it('FR-02/07 shows every field with ₹ grouping', () => {
    const t = receiptText('Fictional Academy', invoice, pay('11111111-2222-3333-4444-555555555555'));
    expect(t).toContain('Fictional Academy — Fee receipt'); expect(t).toContain('Receipt no: RCPT-11111111');
    expect(t).toContain('Student: Fictional Ria'); expect(t).toContain('Batch: Fictional Clay Class'); expect(t).toContain('Fee month: 2026-11');
    expect(t).toContain('Amount received: ₹2,500'); expect(t).toContain('Date: 2026-11-20'); expect(t).toContain('Method: UPI'); expect(t).toContain('Reference: UPI123');
  });
  it('FR-03 no reference line when empty or null', () => {
    for (const reference of ['', null]) { const t = receiptText('A', invoice, pay('aaaaaaaa-0000', { reference })); expect(t).not.toContain('Reference'); expect(t).not.toContain('undefined'); }
  });
  it('FR-04/05 reversed and TEST payments get no receipt; live does', () => {
    expect(canReceipt(pay('a1', { reversal: { reason: 'x', reversed_at: 'y', reversed_by: 'z' } }))).toBe(false);
    expect(canReceipt(pay('a2', { mode: 'test' }))).toBe(false);
    expect(canReceipt(pay('a3'))).toBe(true);
  });
  it('FR-06 distinct payments distinct numbers; stable per payment', () => {
    const a = pay('aaaaaaaa-1111'), b = pay('bbbbbbbb-1111');
    expect(receiptNumber(a)).not.toBe(receiptNumber(b)); expect(receiptNumber(a)).toBe(receiptNumber(a));
  });
});

// QA-DEF-6316: a receipt says what is still owed after that payment.
describe('QA-DEF-6316 balance after', () => {
  const inv = { student_name: 'Fictional Ria', batch_name: 'Fictional Clay Class', billing_month: '2026-11-01', amount_paise: 100000 } as never;
  const cash = pay('aaaaaaaa-1', { amount_paise: 40000, recorded_at: '2026-11-20T10:00:00Z', method: 'cash' });
  const upi = pay('bbbbbbbb-1', { amount_paise: 60000, recorded_at: '2026-11-21T10:00:00Z' });
  const list = [upi, cash]; // newest first, as the screen loads them
  it('each receipt shows the balance left after that payment, in time order', () => {
    expect(balanceAfter(inv, list, cash)).toBe(60000); expect(balanceAfter(inv, list, upi)).toBe(0);
    expect(receiptText('A', inv, cash, 'Asia/Kolkata', balanceAfter(inv, list, cash))).toContain('Balance after this payment: ₹600');
    expect(receiptText('A', inv, upi, 'Asia/Kolkata', balanceAfter(inv, list, upi))).toContain('Balance after this payment: ₹0');
  });
  it('reversed and test payments do not count; the balance never goes below zero; no balance line when not given', () => {
    const rev = pay('cccccccc-1', { amount_paise: 30000, recorded_at: '2026-11-19T10:00:00Z', reversal: { reason: 'x', reversed_at: 'y', reversed_by: 'z' } });
    const test = pay('dddddddd-1', { amount_paise: 30000, recorded_at: '2026-11-19T11:00:00Z', mode: 'test' });
    expect(balanceAfter(inv, [upi, cash, rev, test], cash)).toBe(60000);
    expect(balanceAfter(inv, [pay('eeeeeeee-1', { amount_paise: 150000 })], pay('eeeeeeee-1', { amount_paise: 150000 }))).toBe(0);
    expect(receiptText('A', inv, cash)).not.toContain('Balance after');
  });
  it('QA-DEF-6316 balance after compares real instants, not strings: offsets and fractional seconds order correctly', () => {
    const inv = { amount_paise: 50000 } as never;
    // 15:30+05:30 is 10:00Z, so it is EARLIER than 10:30Z although the text sorts later; ".5Z" is later than "Z" in the same second although '.' sorts first.
    const early = pay('a0000000-0000', { amount_paise: 20000, recorded_at: '2026-12-05T15:30:00+05:30' });
    const late = pay('b0000000-0000', { amount_paise: 30000, recorded_at: '2026-12-05T10:30:00Z' });
    expect(balanceAfter(inv, [late, early], early)).toBe(30000); expect(balanceAfter(inv, [late, early], late)).toBe(0);
    const whole = pay('c0000000-0000', { amount_paise: 10000, recorded_at: '2026-12-05T10:00:00Z' });
    const frac = pay('d0000000-0000', { amount_paise: 15000, recorded_at: '2026-12-05T10:00:00.5Z' });
    expect(balanceAfter(inv, [frac, whole], whole)).toBe(40000); expect(balanceAfter(inv, [frac, whole], frac)).toBe(25000);
    // the same instant: the id breaks the tie, so each payment counts once
    const t1 = pay('e0000000-0000', { amount_paise: 1000, recorded_at: '2026-12-05T10:00:00Z' }); const t2 = pay('f0000000-0000', { amount_paise: 2000, recorded_at: '2026-12-05T10:00:00.000Z' });
    expect(balanceAfter(inv, [t2, t1], t1)).toBe(49000); expect(balanceAfter(inv, [t2, t1], t2)).toBe(47000);
  });
});
describe('a receipt never says another child’s name (V6-R-26, QA-DEF-13319)', () => {
  const inv: Invoice = { ...(invoice as Invoice), batch_name: 'Mira and Kabir' }, kids = [{ name: 'Mira' }, { name: 'Kabir' }];
  it('a class named after its children is "Your class"; another keeps its name; without the list it is not guessed', () => {
    const line = (i: Invoice, students: { name: string }[] | null) => receiptText('A', forFamily(i, students), pay('aaaaaaaa-0000')).split('\n')[3];
    expect(line(inv, kids)).toBe('Batch: Your class'); expect(line({ ...inv, batch_name: 'Beginners' }, kids)).toBe('Batch: Beginners'); expect(line({ ...inv, batch_name: 'Beginners' }, null)).toBe('Batch: Your class');
  });
});
