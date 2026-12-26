import type { FeePlan } from './duePlans';
import type { Batch, Enrolment, Student } from '../roster/model';
import { parseFee } from '../roster/model';
import { isPausedAllMonth, type Pause } from '../roster/pauses';
import { shipped, type Words } from '../library';

export type FeeContext = { students: Student[]; batches: Batch[]; enrolments: (Enrolment & { id: string })[]; pauses?: Pause[]; plans?: FeePlan[] };
export type Invoice = { id: string; academy_id: string; enrolment_id: string; billing_month: string; due_on: string;
  amount_paise: number; paid_paise: number; balance_paise: number; excess_paise: number; test_paise: number; credit_paise?: number;
  student_name: string; batch_name: string; created_at: string; created_by: string | null;
  voided_at: string | null; voided_by: string | null; void_reason: string | null };
export type FeePayment = { id: string; amount_paise: number; source: 'manual' | 'gateway'; mode: 'test' | 'live';
  paid_on: string | null; method: string | null; reference: string | null; recorded_at: string; recorded_by: string | null;
  reversal: { reason: string; reversed_at: string; reversed_by: string } | null };
export type FeeDetail = { invoice: Invoice; payments: FeePayment[] };
export type FeeOperation =
  | { kind: 'invoice'; id: string; enrolment: string; month: string; due: string; amount: number }
  | { kind: 'collection'; id: string; enrolment: string; month: string; invoice: string | null; fee: number; amount: number; date: string; method: 'cash' | 'bank' | 'upi' | 'other'; reference: string }
  | { kind: 'payment'; id: string; invoice: string; amount: number; date: string; method: 'cash' | 'bank' | 'upi' | 'other'; reference: string }
  | { kind: 'reverse'; id: string; invoice: string; payment: string; reason: string }
  | { kind: 'void'; id: string; invoice: string; reason: string };
export type PendingFee = { version: 1; owner: string; academy: string; operation: FeeOperation };

export function validDay(value: string) {
  return /^20\d{2}-\d{2}-\d{2}$|^2100-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}
/** What is wrong with a day somebody typed: not written as a day, no such day, before 2000 or after 2100 (as the database holds them). null: a real one. */
export function dayProblem(value: string): 'form' | 'none' | 'early' | 'late' | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'form';
  const at = new Date(`${value}T00:00:00Z`); if (!Number.isFinite(at.getTime()) || at.toISOString().slice(0, 10) !== value) return 'none';
  return value < '2000-01-01' ? 'early' : value > '2100-12-31' ? 'late' : null;
}
export function validMonth(value: string) { return /^\d{4}-\d{2}$/.test(value) && validDay(`${value}-01`); }
export function nextMonth(value: string) {
  if (!validMonth(value)) return '';
  const [year, month] = value.split('-').map(Number);
  return `${year + (month === 12 ? 1 : 0)}-${String(month === 12 ? 1 : month + 1).padStart(2, '0')}-01`;
}
/** QA-DEF-6348 (PROVISIONAL D-V4P-FEE-DUE): an invoice is due on the 10th; for the CURRENT month it is due on max(10th, today + 7 days) so it is never born overdue. The database applies the same rule. */
export function invoiceDueDate(month: string, today: string) {
  const tenth = `${month}-10`;
  if (!validMonth(month) || !validDay(today) || today.slice(0, 7) !== month) return tenth;
  const later = new Date(Date.parse(`${today}T00:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
  return later > tenth ? later : tenth;
}
export function invoiceStatus(invoice: Invoice, today: string) {
  if (invoice.voided_at) return 'Voided';
  if (invoice.balance_paise === 0) return 'Paid';
  if (invoice.due_on < today) return invoice.paid_paise > 0 ? 'Overdue · partially paid' : 'Overdue';
  return invoice.paid_paise > 0 ? 'Partially paid' : 'Unpaid';
}
export function billingOptions(context: FeeContext, month: string) {
  if (!validMonth(month)) return [];
  return context.enrolments.flatMap(enrolment => {
    const student = context.students.find(s => s.id === enrolment.student_id && !s.archived_at);
    const batch = context.batches.find(b => b.id === enrolment.batch_id && !b.archived_at);
    // Pause/Resume: a month paused on every day is not billed (the database refuses the invoice too).
    return student && batch && enrolment.starts_on < nextMonth(month) && (!enrolment.ends_on || enrolment.ends_on >= `${month}-01`) && !isPausedAllMonth(context.pauses, enrolment.id, month)
      ? [{ id: enrolment.id, student: student.name, batch: batch.name, amount: batch.monthly_fee_paise }] : [];
  });
}
export function paymentAmount(text: string, balance: number) {
  const amount = parseFee(text);
  return amount !== null && amount > 0 && amount <= balance ? amount : null;
}
// Prototype v4 (views `inv` and `reverse`) copy for the receipt form and the reversal. No money moves; no auto-refund (D-23 open).
export function receiptProblem(text: string, date: string, balance: number, today: string, t: Words = shipped): string | null {
  const amount = parseFee(text);
  if (amount === null || amount <= 0) return t('feerecords.amount-above-zero');
  if (amount > balance) return t('feerecords.more-than-balance');
  const wrong = date.trim() ? dayProblem(date) : 'late';
  if (wrong === 'form' || wrong === 'none' || wrong === 'early') return t(wrong === 'form' ? 'feerecords.date-form' : wrong === 'none' ? 'feerecords.no-such-date' : 'feerecords.date-too-early');
  if (wrong || !validDay(date) || date > today) return t('feerecords.date-not-future');
  return null;
}
export function reverseReasonProblem(reason: string, t: Words = shipped): string | null {
  if (!reason.trim()) return t('feerecords.reason-is-required');
  return reason.length > 500 ? t('feerecords.reason-too-long') : null;
}
const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// QA-PC-007: "December 2026" for "2026-12" or "2026-12-01"; anything else is shown as it is.
export const monthLong = (month: string) => /^\d{4}-(0[1-9]|1[0-2])/.test(month) ? `${LONG[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}` : month;
export function operationSummary(operation: FeeOperation, t: Words = shipped) {
  if (operation.kind === 'invoice') return t('feerecords.op-invoice', { month: monthLong(operation.month), day: operation.due });
  if (operation.kind === 'collection') return t('feerecords.op-collection', { month: operation.month.slice(0, 7), method: operation.method });
  if (operation.kind === 'payment') return t('feerecords.op-payment', { method: operation.method, day: operation.date });
  return t(operation.kind === 'reverse' ? 'feerecords.op-reverse' : 'feerecords.op-void');
}
