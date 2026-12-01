import { describe, expect, it } from 'vitest';
import type { Invoice } from '../src/fees/model';
import { billableForMonth, filterFeeRows, invoiceChip, invoiceTitle, monthChips, monthHeadline, rowSubtitle } from '../src/fees/v3';

// Fictional data only. Today in these tests is 27 Nov 2026 (V3 prototype: Oct / Nov / Dec chips).
const TODAY = '2026-11-27';
let n = 0;
function inv(over: Partial<Invoice> = {}): Invoice {
  n += 1;
  return { id: `i${n}`, academy_id: 'a', enrolment_id: `e${n}`, billing_month: '2026-11-01', due_on: '2026-11-10', amount_paise: 250000,
    paid_paise: 0, balance_paise: 250000, excess_paise: 0, test_paise: 0, student_name: `Child ${n}`, batch_name: 'Clay Juniors',
    created_at: '2026-11-01T00:00:00Z', created_by: null, voided_at: null, voided_by: null, void_reason: null, ...over };
}
const paid = (over: Partial<Invoice> = {}) => inv({ paid_paise: 250000, balance_paise: 0, ...over });
const part = (over: Partial<Invoice> = {}) => inv({ paid_paise: 100000, balance_paise: 150000, ...over });
const due = (over: Partial<Invoice> = {}) => inv({ due_on: '2026-12-10', ...over });
const voided = (over: Partial<Invoice> = {}) => inv({ voided_at: '2026-11-05T00:00:00Z', void_reason: 'x', ...over });

describe('month chips (10.2-F1)', () => {
  it('shows previous, current and next month with short names', () => {
    expect(monthChips(TODAY)).toEqual([{ month: '2026-10', label: 'Oct' }, { month: '2026-11', label: 'Nov' }, { month: '2026-12', label: 'Dec' }]);
  });
  it('rolls over the year in both directions', () => {
    expect(monthChips('2026-12-03').map(c => c.month)).toEqual(['2026-11', '2026-12', '2027-01']);
    expect(monthChips('2027-01-31').map(c => [c.month, c.label])).toEqual([['2026-12', 'Dec'], ['2027-01', 'Jan'], ['2027-02', 'Feb']]);
  });
});

describe('invoice status chip', () => {
  it('Paid, Overdue, Due and Voided', () => {
    expect(invoiceChip(paid(), TODAY)).toBe('Paid');
    expect(invoiceChip(inv(), TODAY)).toBe('Overdue');
    expect(invoiceChip(part(), TODAY)).toBe('Overdue');
    expect(invoiceChip(due(), TODAY)).toBe('Due');
    expect(invoiceChip(voided(), TODAY)).toBe('Voided');
  });
  it('due today is Due, not Overdue (boundary)', () => {
    expect(invoiceChip(inv({ due_on: TODAY }), TODAY)).toBe('Due');
    expect(invoiceChip(inv({ due_on: '2026-11-26' }), TODAY)).toBe('Overdue');
  });
  it('a voided invoice with a leftover balance is still Voided', () => {
    expect(invoiceChip(voided({ balance_paise: 5 }), TODAY)).toBe('Voided');
  });
});

describe('collected-of-total headline (10.1-F1)', () => {
  it('sums non-voided invoices; Due and Overdue are balances by state', () => {
    const h = monthHeadline([paid(), part(), inv(), due(), voided()], TODAY);
    expect(h.total).toBe(250000 * 4);
    expect(h.collected).toBe(250000 + 100000);
    expect(h.due).toBe(250000);
    expect(h.overdue).toBe(150000 + 250000);
    expect(h.percent).toBe(Math.round((350000 / 1000000) * 100));
  });
  it('is zero and 0 percent when nothing is invoiced (no divide by zero)', () => {
    expect(monthHeadline([], TODAY)).toEqual({ collected: 0, total: 0, due: 0, overdue: 0, percent: 0 });
  });
  it('caps collected at the invoice amount when overpaid', () => {
    const h = monthHeadline([paid({ paid_paise: 300000, excess_paise: 50000 })], TODAY);
    expect(h.collected).toBe(250000); expect(h.percent).toBe(100);
  });
  it('ignores voided invoices entirely', () => {
    expect(monthHeadline([voided({ paid_paise: 100000 })], TODAY).total).toBe(0);
  });
});

describe('filters (10.2-F3)', () => {
  const month = [paid({ id: 'p' }), inv({ id: 'o' }), due({ id: 'd' }), voided({ id: 'v' })];
  const otherMonthOverdue = inv({ id: 'old', billing_month: '2026-10-01', due_on: '2026-10-10', student_name: 'Old Child' });
  const ids = (rows: Invoice[]) => rows.map(r => r.id);
  it('All shows every invoice of the month including voided', () => {
    expect(ids(filterFeeRows('All', month, [otherMonthOverdue], TODAY))).toEqual(['p', 'o', 'd', 'v']);
  });
  it('Paid, Due and Voided filter the month by chip', () => {
    expect(ids(filterFeeRows('Paid', month, [], TODAY))).toEqual(['p']);
    expect(ids(filterFeeRows('Due', month, [], TODAY))).toEqual(['d']);
    expect(ids(filterFeeRows('Voided', month, [], TODAY))).toEqual(['v']);
  });
  it('Overdue means overdue across ALL months (K3: V3 wins)', () => {
    expect(ids(filterFeeRows('Overdue', month, [otherMonthOverdue, month[1]], TODAY)).sort()).toEqual(['o', 'old']);
  });
  it('Overdue never includes paid, voided or not-yet-due invoices even if passed in', () => {
    expect(filterFeeRows('Overdue', month, [month[0], month[2], month[3]], TODAY)).toEqual([]);
  });
});

describe('row text (10.2-F2)', () => {
  it('"batch · month · amount"', () => { expect(rowSubtitle(paid())).toBe('Clay Juniors · 2026-11 · ₹2,500'); });
  it('adds the balance only when part paid', () => {
    expect(rowSubtitle(part())).toBe('Clay Juniors · 2026-11 · ₹2,500 · balance ₹1,500');
    expect(rowSubtitle(inv())).toBe('Clay Juniors · 2026-11 · ₹2,500');
  });
  it('invoice title is "Student · YYYY-MM"', () => { expect(invoiceTitle(paid({ student_name: 'Ria' }))).toBe('Ria · 2026-11'); });
});

describe('monthly invoices screen (10.2-F1)', () => {
  const context = {
    students: [{ id: 's1', name: 'Ria', archived_at: null }, { id: 's2', name: 'Aarav', archived_at: null }, { id: 's3', name: 'Gone', archived_at: '2026-01-01' }],
    batches: [{ id: 'b1', name: 'Clay', monthly_fee_paise: 250000, archived_at: null }, { id: 'b2', name: 'Free', monthly_fee_paise: 0, archived_at: null }],
    enrolments: [
      { id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-01-01', ends_on: null },
      { id: 'e2', student_id: 's2', batch_id: 'b1', starts_on: '2026-01-01', ends_on: null },
      { id: 'e3', student_id: 's3', batch_id: 'b1', starts_on: '2026-01-01', ends_on: null },
      { id: 'e4', student_id: 's1', batch_id: 'b2', starts_on: '2026-01-01', ends_on: null },
    ],
  } as never;
  it('lists enrolments with a fee that have no live invoice, with a total', () => {
    const r = billableForMonth(context, [], '2026-12');
    expect(r.rows.map(x => x.id)).toEqual(['e1', 'e2']);
    expect(r.total).toBe(500000);
  });
  it('skips enrolments that already have a non-voided invoice, but not voided ones', () => {
    const existing = [inv({ enrolment_id: 'e1', billing_month: '2026-12-01' }), voided({ enrolment_id: 'e2', billing_month: '2026-12-01' })];
    expect(billableForMonth(context, existing, '2026-12').rows.map(x => x.id)).toEqual(['e2']);
  });
  it('is empty for an invalid month', () => { expect(billableForMonth(context, [], 'nope').rows).toEqual([]); });
});
