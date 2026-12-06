import { describe, expect, it } from 'vitest';
import { PHONE_IN_SUMMARY, checkSummary, openCase } from '../src/support/rules';

// QA-DEF-2507 (client side of P102's candidate 202612061520_support_case_no_phone): a case summary may not carry a phone number.
// The server refuses with errcode 22023 and the exact message; the app shows it as-is and checks the same rule before submitting.
describe('case summary: no phone numbers (QA-DEF-2507)', () => {
  it('refuses the Indian mobile shape exactly as the server does (P102 #353: groupings 10, 5+5, 3+3+4, 4+3+3, single digits; digits in other scripts), before any call', () => {
    for (const t of ['Call 9876543210 about pickup', 'mum on 98765 43210', '+91 98765-43210 please', 'dad 09876543210', '919876543210 whatsapp',
      '987 654 3210', '9876-543-210', '9 8 7 6 5 4 3 2 1 0', 'Call ９８７６５４３２１０', 'फोन ९८७६५४३२१०']) expect(checkSummary(t), t).toBe(PHONE_IN_SUMMARY);
  });
  it('allows dates, times, amounts, lists of numbers and non-phone digit runs (P28 review of #360)', () => {
    for (const t of ['Fee of 1500 unpaid since 2026-10-15', 'Late pick-up at 17:30 on 3 Dec', 'Batch 2, room 12',
      'Missed 3/12/2026 4/12/2026', 'Classes 17.30-18.30 19.30', 'Paid 500 300 200 100 so far', 'Fees 1500+2000+3000+4000', 'Roll 1234567890 starts with 1',
      '06/12/2026 10:30', '₹1,500 ₹2,000 ₹3,000', 'Invoice 20261206 for 4500', '98-765-432-10 is not a phone grouping', 'Ref 198765432101']) expect(checkSummary(t), t).toBeNull();
  });
  it('shows the server phone refusal as-is; other 22023 errors keep the generic copy', async () => {
    const rpc = (error: any) => ({ rpc: async () => ({ data: null, error }) });
    const msg = 'Remove phone numbers from the summary. Contact details stay in the child\'s profile.';
    expect(await openCase(rpc({ code: '22023', message: msg }), 'a', { category: 'other', urgency: 'normal', summary: 'Fictional gate query' })).toEqual({ ok: false, reason: msg });
    const other = await openCase(rpc({ code: '22023', message: 'summary too long' }), 'a', { category: 'other', urgency: 'normal', summary: 'Fictional gate query' });
    expect(other.ok).toBe(false); expect((other as { reason: string }).reason).toMatch(/^Could not save the case/);
  });
  it('never calls the server for a summary with a phone number', async () => {
    let calls = 0; const c = { rpc: async () => { calls++; return { data: 'x', error: null }; } };
    expect(await openCase(c, 'a', { category: 'other', urgency: 'urgent', summary: 'Call 9876543210' })).toEqual({ ok: false, reason: PHONE_IN_SUMMARY }); expect(calls).toBe(0);
  });
});
