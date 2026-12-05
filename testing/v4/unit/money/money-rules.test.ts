// V5 money pure rules. S-29 target guard, S-31 credit input, V5 reconciliation lines. Fictional data.
import { describe, expect, it } from 'vitest';
import { creditInput, parseReconciliation, parseTarget, reconciliationLines } from '../../../../src/fees/money';

describe('S-29 payment target guard', () => {
  const ok = { invoice_id: 'i1', amount_paise: 120000, vpa: 'coach@examplebank', payee: 'Fictional Studio', note: 'Pottery 2026-11', open_claim: false };
  it('accepts a well-formed server target', () => expect(parseTarget(ok)).toEqual(ok));
  it('a target without a VPA is valid but marked as not set up (parents see no pay button)', () => expect(parseTarget({ ...ok, vpa: null, payee: null })).toMatchObject({ vpa: null }));
  it('rejects non-objects, negative or fractional amounts and a missing invoice id', () => {
    for (const bad of [null, 'x', [], { ...ok, amount_paise: -1 }, { ...ok, amount_paise: 1.5 }, { ...ok, invoice_id: '' }]) expect(parseTarget(bad)).toBeNull();
  });
});
describe('S-31 credit note input', () => {
  it('amount equal to the balance is accepted, one rupee over is refused', () => {
    expect(creditInput('700', 'Goodwill', 70000)).toEqual({ ok: true, paise: 70000, reason: 'Goodwill' });
    expect(creditInput('701', 'Goodwill', 70000)).toMatchObject({ ok: false, message: 'Credit cannot exceed the balance.' });
  });
  it('a reason is required (blank refused) and zero, negative or 3-decimal amounts are refused', () => {
    expect(creditInput('100', '  ', 70000)).toMatchObject({ ok: false, message: 'A reason is required.' });
    for (const a of ['0', '-5', '1.234', 'abc', '']) expect(creditInput(a, 'x', 70000).ok).toBe(false);
  });
  it('nothing due means no credit', () => expect(creditInput('1', 'x', 0).ok).toBe(false));
});
describe('V5 reconciliation lines', () => {
  const raw = { month: '2026-11', expected_paise: 120000, credit_paise: 20000, received_paise: 0, outstanding_paise: 100000, excess_paise: 0,
    awaiting_confirmation: [{ claim_id: 'c1', invoice_id: 'i1', claimed_at: '2026-11-06T10:00:00Z' }], reversed: [{ payment_id: 'p1', invoice_id: 'i1', amount_paise: 50000, reason: 'Bounced' }], open_disputes: ['i1'] };
  it('parses and shows expected, credit, received and outstanding with the math adding up', () => {
    const r = parseReconciliation(raw)!; expect(r.expected_paise - r.credit_paise - r.received_paise).toBe(r.outstanding_paise);
    expect(reconciliationLines(r).filter(l => l.kind === 'amount').map(l => l.label)).toEqual(['Expected', 'Credit notes', 'Received', 'Still to collect']);
  });
  it('lists unmatched items separately (awaiting your check, reversed receipts, open disputes)', () => {
    const items = reconciliationLines(parseReconciliation(raw)!).filter(l => l.kind === 'item').map(l => l.label);
    expect(items).toEqual(['1 family says paid, waiting for your check', '1 receipt reversed', '1 open dispute']);
  });
  it('rejects malformed server data instead of showing a guess', () => expect(parseReconciliation({ month: '2026-11' })).toBeNull());
});
