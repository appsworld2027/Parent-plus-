// V5 money: thin wrappers over the database functions in supabase/candidates/202612051400_money_v5.sql. The server decides every amount.
import { supabase } from '../auth/client';
import { feesAnswered } from './changed';
import { parseReconciliation, parseTarget, type PaymentTarget, type Reconciliation } from './money';

function client() { if (!supabase) throw new Error('Client unavailable'); return supabase; }
export async function loadPaymentTarget(invoice: string): Promise<PaymentTarget> {
  const r = await client().rpc('get_fee_payment_target', { target_invoice: invoice });
  if (r.error) throw r.error;
  const t = parseTarget(r.data); if (!t || t.invoice_id !== invoice) throw new Error('Payment details unavailable'); return t;
}
export async function loadOpenClaim(academy: string, invoice: string): Promise<string | null> {
  const r = await client().from('fee_payment_claims').select('id').eq('academy_id', academy).eq('invoice_id', invoice).eq('status', 'said_paid').limit(1);
  if (r.error) throw r.error; return (r.data as { id: string }[] | null)?.[0]?.id ?? null;
}
// Parent: "I have paid". The request id makes a retried tap the same claim.
export async function claimPaid(invoice: string, request: string) {
  const r = await client().rpc('claim_fee_paid', { target_invoice: invoice, claim_request: request }); if (r.error) throw r.error;
}
export async function confirmClaim(academy: string, claim: string, request: string) {
  const r = await client().rpc('confirm_upi_claim', { target_academy: academy, target_claim: claim, payment_request: request }); feesAnswered(r.error); if (r.error) throw r.error;
  if (typeof r.data !== 'string') throw new Error('Save result not confirmed'); return r.data;
}
export async function dismissClaim(academy: string, claim: string, reason: string) {
  const r = await client().rpc('dismiss_fee_claim', { target_academy: academy, target_claim: claim, dismiss_reason: reason }); feesAnswered(r.error); if (r.error) throw r.error;
}
export async function issueCredit(academy: string, invoice: string, paise: number, reason: string, request: string) {
  const r = await client().rpc('issue_fee_credit_note', { target_academy: academy, target_invoice: invoice, credit_amount: paise, credit_reason: reason, credit_request: request }); feesAnswered(r.error); if (r.error) throw r.error;
}
export async function savePaymentSettings(academy: string, vpa: string, payee: string) {
  const r = await client().rpc('set_academy_payment_settings', { target_academy: academy, vpa_in: vpa, payee_in: payee }); if (r.error) throw r.error;
}
export async function loadPaymentSettings(academy: string): Promise<{ upi_vpa: string; payee_name: string } | null> {
  const r = await client().from('academy_payment_settings').select('upi_vpa,payee_name').eq('academy_id', academy).maybeSingle();
  if (r.error) throw r.error; return (r.data as { upi_vpa: string; payee_name: string } | null) ?? null;
}
export async function setFeePlan(academy: string, batch: string, paise: number, fromDay: string, request: string) {
  const r = await client().rpc('set_fee_plan', { target_academy: academy, target_batch: batch, new_fee_paise: paise, from_day: fromDay, plan_request: request }); feesAnswered(r.error); if (r.error) throw r.error;
}
/** The same, only while the class still has the fee that was shown (202612253400): one step. false: this server does not have that step. */
export async function settleFeePlan(academy: string, batch: string, seen: number, paise: number, fromDay: string, request: string): Promise<boolean> {
  const r = await client().rpc('settle_fee_plan', { target_academy: academy, target_batch: batch, seen_fee_paise: seen, new_fee_paise: paise, from_day: fromDay, plan_request: request });
  if (['PGRST202', '42883'].includes(String((r.error as { code?: unknown } | null)?.code ?? ''))) return false; feesAnswered(r.error); if (r.error) throw r.error; return true;
}
export async function addFeeFollowup(academy: string, invoice: string, due: string | null) {
  const r = await client().rpc('add_fee_followup', { target_academy: academy, target_invoice: invoice, due_in: due }); if (r.error) throw r.error;
}
export async function recordReminder(academy: string, invoice: string, level: 1 | 2 | 3, channel: 'in_app' | 'message_link', request: string) {
  const r = await client().rpc('record_fee_reminder', { target_academy: academy, target_invoice: invoice, reminder_level: level, reminder_channel: channel, reminder_request: request }); if (r.error) throw r.error;
}
export async function loadReconciliation(academy: string, month: string): Promise<Reconciliation> {
  const r = await client().rpc('fee_reconciliation', { target_academy: academy, month_start: `${month}-01` }); if (r.error) throw r.error;
  const v = parseReconciliation(r.data); if (!v) throw new Error('Reconciliation unavailable'); return v;
}
// Call before billing a month so a fee change that has reached its start day is the fee in force.
export async function applyDueFeePlans(academy: string) {
  const r = await client().rpc('apply_due_fee_plans', { target_academy: academy }); feesAnswered(r.error); if (r.error) throw r.error;
}
