// QA-PC-007 (PROVISIONAL, 7 Dec): Fees says the month in words wherever money is created. Fictional data only.
import { describe, expect, it } from 'vitest';
import { monthLong } from '../src/fees/v3';
import { operationSummary } from '../src/fees/model';

describe('monthLong', () => {
  it('names the month and year', () => {
    expect(monthLong('2026-12')).toBe('December 2026');
    expect(monthLong('2027-01-01')).toBe('January 2027');
  });
  it('falls back to the raw text for anything that is not a month', () => {
    expect(monthLong('soon')).toBe('soon');
  });
});
describe('operationSummary names the month in words', () => {
  it('invoice', () => {
    expect(operationSummary({ kind: 'invoice', id: 'x', enrolment: 'e', month: '2027-01-01', due: '2027-01-10', amount: 150000 } as never))
      .toBe('Create invoice for January 2027, due 2027-01-10');
  });
});
