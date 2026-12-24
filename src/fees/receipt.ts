import { childNamesOf, namesAChild } from '../shared/childNames';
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
export const forFamily = <I extends Pick<Invoice, 'batch_name'>>(invoice: I, students: readonly { name: string; archived_at?: string | null }[] | null | undefined): I => ({ ...invoice, batch_name: !students || namesAChild(invoice.batch_name, childNamesOf(students)) ? 'Your class' : invoice.batch_name });
export function receiptText(academy: string, invoice: Invoice, p: FeePayment, timezone = 'Asia/Kolkata', balanceAfterPaise?: number): string {
  const lines = [`${academy} — Fee receipt`, `Receipt no: ${receiptNumber(p)}`, `Student: ${invoice.student_name}`, `Batch: ${invoice.batch_name}`,
    `Fee month: ${invoice.billing_month.slice(0, 7)}`, `Amount received: ${formatFee(p.amount_paise)}`,
    `Date: ${receiptDate(p, timezone)}`, `Method: ${(p.method ?? p.mode).toUpperCase()}`];
  if (p.reference) lines.push(`Reference: ${p.reference}`);
  if (balanceAfterPaise !== undefined) lines.push(`Balance after this payment: ${formatFee(balanceAfterPaise)}`);
  return lines.join('\n');
}
