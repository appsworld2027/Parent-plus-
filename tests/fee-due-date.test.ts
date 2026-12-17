// QA-DEF-6348/6349 (Q70-D12, FLOW-01): an invoice is never born overdue. PROVISIONAL rule D-V4P-FEE-DUE: current month due = max(10th, today + 7 days).
import { describe, expect, it } from 'vitest';
import { invoiceDueDate } from '../src/fees/model';
describe('invoiceDueDate', () => {
  it('after the 10th of the current month: today + 7 days (never already overdue)', () => {
    expect(invoiceDueDate('2026-12', '2026-12-17')).toBe('2026-12-24');
    expect(invoiceDueDate('2026-12', '2026-12-11')).toBe('2026-12-18');
  });
  it('crosses a month end', () => { expect(invoiceDueDate('2026-12', '2026-12-28')).toBe('2027-01-04'); });
  it('on or before the 3rd the 10th still wins', () => {
    expect(invoiceDueDate('2026-12', '2026-12-01')).toBe('2026-12-10');
    expect(invoiceDueDate('2026-12', '2026-12-03')).toBe('2026-12-10');
    expect(invoiceDueDate('2026-12', '2026-12-04')).toBe('2026-12-11');
  });
  it('another month keeps the 10th; bad input falls back to the 10th', () => {
    expect(invoiceDueDate('2027-01', '2026-12-17')).toBe('2027-01-10');
    expect(invoiceDueDate('2026-11', '2026-12-17')).toBe('2026-11-10');
    expect(invoiceDueDate('2026-12', 'x')).toBe('2026-12-10');
  });
});
