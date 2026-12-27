import { childNamesOf, mayNameAChild } from '../shared/childNames';
import { exact, shipped, type Words } from '../library';
import { formatFee } from '../roster/model';
import { localParts } from '../classes/model';
import type { FeePayment, Invoice } from './model';

// A receipt exists only for a live (non-test), non-reversed payment (FR-04/05).
export const canReceipt = (p: FeePayment) => p.mode !== 'test' && !p.reversal;
export const receiptNumber = (p: Pick<FeePayment, 'id'>) => `RCPT-${p.id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
// QA-DEF-2003: without a recorded payment day, the receipt day is the academy-local day of recorded_at, not the UTC day.
export function receiptDate(p: Pick<FeePayment, 'paid_on' | 'recorded_at'>, timezone: string) {
  if (p.paid_on) return p.paid_on;
  try { return localParts(p.recorded_at, timezone).date; } catch { return p.recorded_at.slice(0, 10); }
}
// QA-DEF-6316: what is still owed after this payment: invoice amount minus every live, non-reversed payment recorded up to and including it.
export function balanceAfter(invoice: Pick<Invoice, 'amount_paise'>, payments: FeePayment[], p: FeePayment): number {
  // Compare real instants (a timestamp may carry an offset or fractional seconds, so the text does not sort chronologically); the id breaks a tie.
  const at = (v: string) => { const t = Date.parse(v); return Number.isNaN(t) ? null : t; };
  const mine = at(p.recorded_at);
  const before = (x: FeePayment) => { const t = at(x.recorded_at); if (t === null || mine === null) return x.recorded_at < p.recorded_at || (x.recorded_at === p.recorded_at && x.id <= p.id); return t < mine || (t === mine && x.id <= p.id); };
  const counted = payments.filter(x => canReceipt(x) && before(x));
  return Math.max(0, invoice.amount_paise - counted.reduce((n, x) => n + x.amount_paise, 0));
}
/** The invoice as its family may read it: a class named after its children is "Your class" (V6-R-26). `students`: everyone in the academy; when they could not be read, the name is not guessed. */
export const forFamily = <I extends Pick<Invoice, 'batch_name'>>(invoice: I, students: readonly { name: string; archived_at?: string | null }[] | null | undefined, t: Words = shipped): I => ({ ...invoice, batch_name: !students || mayNameAChild(invoice.batch_name, childNamesOf(students)) ? t('feerecords.your-class') : invoice.batch_name });
export function receiptText(academy: string, invoice: Invoice, p: FeePayment, timezone = 'Asia/Kolkata', balanceAfterPaise?: number, t: Words = shipped): string {
  const lines = [exact(t, 'feerecords.receipt-head', { academy }), exact(t, 'feerecords.receipt-no', { number: receiptNumber(p) }), exact(t, 'feerecords.receipt-student', { name: invoice.student_name }), exact(t, 'feerecords.receipt-batch', { batch: invoice.batch_name }),
    exact(t, 'feerecords.receipt-month', { month: invoice.billing_month.slice(0, 7) }), exact(t, 'feerecords.receipt-amount', { amount: formatFee(p.amount_paise) }),
    exact(t, 'feerecords.receipt-date', { day: receiptDate(p, timezone) }), exact(t, 'feerecords.receipt-method', { method: (p.method ?? p.mode).toUpperCase() })];
  if (p.reference) lines.push(exact(t, 'feerecords.reference', { reference: p.reference }));
  if (balanceAfterPaise !== undefined) lines.push(exact(t, 'feerecords.receipt-balance', { amount: formatFee(balanceAfterPaise) }));
  return lines.join('\n');
}
