import { formatFee } from '../roster/model';
import { localParts } from '../classes/model';
import type { FeePayment, Invoice } from './model';

// A receipt exists only for a live (non-test), non-reversed payment (FR-04/05).
export const canReceipt = (p: FeePayment) => p.mode !== 'test' && !p.reversal;
export const receiptNumber = (p: FeePayment) => `RCPT-${p.id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
// QA-DEF-2003: without a recorded payment day, the receipt day is the academy-local day of recorded_at, not the UTC day.
export function receiptDate(p: Pick<FeePayment, 'paid_on' | 'recorded_at'>, timezone: string) {
  if (p.paid_on) return p.paid_on;
  try { return localParts(p.recorded_at, timezone).date; } catch { return p.recorded_at.slice(0, 10); }
}
export function receiptText(academy: string, invoice: Invoice, p: FeePayment, timezone = 'Asia/Kolkata'): string {
  const lines = [`${academy} — Fee receipt`, `Receipt no: ${receiptNumber(p)}`, `Student: ${invoice.student_name}`, `Batch: ${invoice.batch_name}`,
    `Fee month: ${invoice.billing_month.slice(0, 7)}`, `Amount received: ${formatFee(p.amount_paise)}`,
    `Date: ${receiptDate(p, timezone)}`, `Method: ${(p.method ?? p.mode).toUpperCase()}`];
  if (p.reference) lines.push(`Reference: ${p.reference}`);
  return lines.join('\n');
}
