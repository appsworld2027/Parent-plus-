// QA-DEF-2003: receipt and reversal times read as local academy time, never a raw ISO string.
import { describe, expect, it } from 'vitest';
import { recordedAtLabel } from '../src/fees/v3';

describe('recordedAtLabel (QA-DEF-2003)', () => {
  it('shows the academy-local day and time', () => {
    expect(recordedAtLabel('2026-12-06T04:14:45.578835+00:00', 'Asia/Kolkata')).toBe('Sun 6 Dec, 09:44');
  });
  it('crosses midnight in the academy timezone', () => {
    expect(recordedAtLabel('2026-12-06T20:00:00Z', 'Asia/Kolkata')).toBe('Mon 7 Dec, 01:30');
  });
  it('never returns a raw ISO string, and falls back to the date for an unreadable value', () => {
    expect(recordedAtLabel('2026-12-06T04:14:45Z', 'Asia/Kolkata')).not.toMatch(/\dT\d/);
    expect(recordedAtLabel('not a time', 'Asia/Kolkata')).toBe('not a time');
  });
});

// P101 Batch A: the receipt date line (paid_on missing) uses the academy-local day, not the UTC day.
import { receiptDate, receiptText } from '../src/fees/receipt';
const pay = (recorded_at: string, paid_on: string | null = null) => ({ id: '11111111-2222', amount_paise: 50000, source: 'manual' as const, mode: 'live' as const,
  paid_on, method: 'cash', reference: null, recorded_at, recorded_by: 'o', reversal: null });
const invoice = { id: 'i', academy_id: 'a', enrolment_id: 'e', billing_month: '2026-12-01', due_on: '2026-12-05', amount_paise: 50000, paid_paise: 50000, balance_paise: 0,
  excess_paise: 0, test_paise: 0, student_name: 'Fictional Ria', batch_name: 'Clay Club', created_at: '2026-12-01T00:00:00Z', created_by: 'o', voided_at: null, voided_by: null, void_reason: null };
describe('receiptDate (QA-DEF-2003 follow-up)', () => {
  it('23:30 IST stays on that IST day', () => { expect(receiptDate(pay('2026-12-05T18:00:00Z'), 'Asia/Kolkata')).toBe('2026-12-05'); });
  it('00:30 IST is the next IST day although UTC is still the day before', () => {
    expect(receiptDate(pay('2026-12-05T19:00:00Z'), 'Asia/Kolkata')).toBe('2026-12-06');
    expect(receiptText('A', invoice, pay('2026-12-05T19:00:00Z'), 'Asia/Kolkata')).toContain('Date: 2026-12-06');
  });
  it('a timezone behind UTC uses its own earlier day', () => { expect(receiptDate(pay('2026-12-06T01:00:00Z'), 'America/New_York')).toBe('2026-12-05'); });
  it('a recorded paid_on date wins, and an unreadable time falls back to its first ten characters', () => {
    expect(receiptDate(pay('2026-12-05T19:00:00Z', '2026-12-04'), 'Asia/Kolkata')).toBe('2026-12-04');
    expect(receiptDate(pay('not a time'), 'Asia/Kolkata')).toBe('not a time');
  });
});
