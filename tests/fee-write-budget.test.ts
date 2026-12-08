// R6 B (P114): void_fee_invoice did not reach the server within the shared 15 s request budget. Money writes get a longer
// budget so a slow phone connection can finish them; reads keep 15 s. Retrying a void is safe: the pending-save panel re-sends
// the exact stored request, and the server returns the same invoice for a repeat void with the same reason (proved in
// tests/fees-database.test.ts: "requires correcting payments before void ..."; a different reason is refused with 40001).
import { describe, expect, it } from 'vitest';
import { FEE_WRITE_BUDGET_MS, requestBudgetMs } from '../src/auth/requestBudget';
const rpc = (name: string) => `https://x.supabase.co/rest/v1/rpc/${name}`;
describe('fee write budget (R6 B)', () => {
  it.each(['void_fee_invoice', 'collect_student_fee', 'create_fee_invoice', 'record_manual_fee_payment', 'reverse_manual_fee_payment',
    'issue_fee_credit_note', 'confirm_upi_claim', 'claim_fee_paid', 'dismiss_fee_claim', 'apply_due_fee_plans'])('%s gets the longer money-write budget', name => {
    expect(requestBudgetMs(rpc(name))).toBe(FEE_WRITE_BUDGET_MS);
    expect(FEE_WRITE_BUDGET_MS).toBeGreaterThanOrEqual(30_000);
  });
  it('fee reads and other requests keep 15 s', () => {
    expect(requestBudgetMs(rpc('get_fee_invoice'))).toBe(15_000);
    expect(requestBudgetMs(rpc('fee_reconciliation'))).toBe(15_000);
    expect(requestBudgetMs('https://x.supabase.co/rest/v1/fee_invoices?select=*')).toBe(15_000);
    expect(requestBudgetMs(rpc('void_fee_invoice_extra'))).toBe(15_000);
  });
  it('a query string on the RPC URL does not change the budget', () => {
    expect(requestBudgetMs(`${rpc('void_fee_invoice')}?select=*`)).toBe(FEE_WRITE_BUDGET_MS);
  });
});
