// S-30 v4 copy: receipt form and reversal messages (prototype v4 views `inv` and `reverse`). Fictional data only.
import { describe, expect, it } from 'vitest';
import { receiptProblem, reverseReasonProblem } from '../src/fees/model';

const today = '2026-12-06';
describe('S-30 v4 receipt messages', () => {
  it('accepts a positive amount up to the balance with a date no later than today', () => {
    expect(receiptProblem('300', today, 70000, today)).toBeNull();
    expect(receiptProblem('700', '2026-11-03', 70000, today)).toBeNull();
  });
  it('zero, negative, more than 2 decimals or empty amount gives the amount message', () => {
    for (const text of ['0', '-5', '', '1.234', 'abc'])
      expect(receiptProblem(text, today, 70000, today)).toBe('Enter an amount above zero with up to 2 decimals.');
  });
  it('more than the balance gives the D-23 message (no overpayment, no auto-refund)', () => {
    expect(receiptProblem('700.01', today, 70000, today)).toBe('That is more than the balance. Overpayment rules are not decided (D-23).');
  });
  it('empty, malformed or future date gives the date message', () => {
    for (const date of ['', '2026-13-01', '2026-12-07'])
      expect(receiptProblem('100', date, 70000, today)).toBe('The date cannot be empty or in the future.');
  });
  it('a reason that is empty, spaces or tab is refused; 500 characters is the limit', () => {
    for (const r of ['', '   ', '\t']) expect(reverseReasonProblem(r)).toBe('A reason is required.');
    expect(reverseReasonProblem('Cheque bounced')).toBeNull();
    expect(reverseReasonProblem('x'.repeat(500))).toBeNull();
    expect(reverseReasonProblem('x'.repeat(501))).toBe('Keep the reason to 500 characters or fewer.');
  });
});
