// V5 money: pure guards for what the server sends and what the coach types. No network, no React.
import { shipped, type Words } from '../library';
import { formatFee, parseFee } from '../roster/model';
import { dayProblem } from './model';
import { validVpa } from './upiLink';

export type PaymentTarget = { invoice_id: string; amount_paise: number; vpa: string | null; payee: string | null; note: string; open_claim: boolean };
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const paise = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
// The amount always comes from the server balance; a tampered value anywhere else never reaches the link.
export function parseTarget(raw: unknown): PaymentTarget | null {
  if (!isObject(raw) || typeof raw.invoice_id !== 'string' || !raw.invoice_id || !paise(raw.amount_paise)) return null;
  const vpa = typeof raw.vpa === 'string' ? raw.vpa : null, payee = typeof raw.payee === 'string' ? raw.payee : null;
  return { invoice_id: raw.invoice_id, amount_paise: raw.amount_paise, vpa, payee, note: typeof raw.note === 'string' ? raw.note : '', open_claim: raw.open_claim === true };
}

export type CreditResult = { ok: true; paise: number; reason: string } | { ok: false; message: string };
// S-31: a credit note needs a reason and cannot exceed the balance (equal is fine).
export function creditInput(amountText: string, reasonText: string, balancePaise: number, t: Words = shipped): CreditResult {
  const reason = reasonText.trim();
  if (!reason) return { ok: false, message: t('feerecords.reason-is-required') };
  if (reason.length > 500) return { ok: false, message: t('feerecords.credit-reason-too-long') };
  const amount = parseFee(amountText);
  if (amount === null || amount <= 0) return { ok: false, message: t('feerecords.amount-above-zero') };
  if (amount > balancePaise) return { ok: false, message: t('feerecords.credit-over-balance') };
  return { ok: true, paise: amount, reason };
}

export type Reconciliation = { month: string; expected_paise: number; credit_paise: number; received_paise: number; outstanding_paise: number; excess_paise: number;
  awaiting_confirmation: { claim_id: string; invoice_id: string; claimed_at: string }[]; reversed: { payment_id: string; invoice_id: string; amount_paise: number; reason: string }[]; open_disputes: string[] };
export function parseReconciliation(raw: unknown): Reconciliation | null {
  if (!isObject(raw) || typeof raw.month !== 'string') return null;
  for (const k of ['expected_paise', 'credit_paise', 'received_paise', 'outstanding_paise', 'excess_paise'] as const) if (!paise(raw[k])) return null;
  if (!Array.isArray(raw.awaiting_confirmation) || !Array.isArray(raw.reversed) || !Array.isArray(raw.open_disputes)) return null;
  return raw as unknown as Reconciliation;
}
export type ReconLine = { kind: 'amount' | 'item'; label: string; value?: string };
// Expected vs received, then the items that do not match yet, listed separately (never netted away).
export function reconciliationLines(r: Reconciliation, t: Words = shipped): ReconLine[] {
  const lines: ReconLine[] = [
    { kind: 'amount', label: t('feerecords.recon-expected'), value: formatFee(r.expected_paise) }, { kind: 'amount', label: t('feerecords.recon-credits'), value: formatFee(r.credit_paise) },
    { kind: 'amount', label: t('feerecords.recon-received'), value: formatFee(r.received_paise) }, { kind: 'amount', label: t('feerecords.recon-to-collect'), value: formatFee(r.outstanding_paise) }];
  const n = r.awaiting_confirmation.length, v = r.reversed.length, d = r.open_disputes.length;
  if (r.excess_paise > 0) lines.push({ kind: 'amount', label: t('feerecords.recon-above'), value: formatFee(r.excess_paise) });
  if (n) lines.push({ kind: 'item', label: t(n === 1 ? 'feerecords.recon-one-claim' : 'feerecords.recon-claims', { count: n }) });
  if (v) lines.push({ kind: 'item', label: t(v === 1 ? 'feerecords.recon-one-reversed' : 'feerecords.recon-reversed', { count: v }) });
  if (d) lines.push({ kind: 'item', label: t(d === 1 ? 'feerecords.recon-one-dispute' : 'feerecords.recon-disputes', { count: d }) });
  return lines;
}

export type SettingsResult = { ok: true; vpa: string; payee: string } | { ok: false; message: string };
// Payment settings: families see the payee name beside the UPI id, so both are checked before saving.
export function settingsInput(vpaText: string, payeeText: string, t: Words = shipped): SettingsResult {
  const vpa = vpaText.trim(), payee = payeeText.trim();
  if (!validVpa(vpa)) return { ok: false, message: t('feerecords.upi-not-valid') };
  if (!payee || payee.length > 60) return { ok: false, message: t('feerecords.payee-needed') };
  return { ok: true, vpa, payee };
}
export type PlanResult = { ok: true; paise: number; fromDay: string } | { ok: false; message: string };
// A fee change starts today or later, never backdated (provisional decision 3).
export const MAX_MONTHLY_FEE_PAISE = 10_000_000;
export function feePlanInput(amountText: string, fromDay: string, today: string, t: Words = shipped): PlanResult {
  const paise = parseFee(amountText);
  if (paise === null || paise <= 0) return { ok: false, message: t('feerecords.fee-above-zero') };
  if (paise > MAX_MONTHLY_FEE_PAISE) return { ok: false, message: t('feerecords.fee-too-high') }; // QA-DEF-6314; the database enforces the same cap
  const wrong = dayProblem(fromDay); if (wrong && wrong !== 'early') return { ok: false, message: t(wrong === 'form' ? 'feerecords.start-date-form' : wrong === 'none' ? 'feerecords.no-such-date' : 'feerecords.date-too-late') };
  if (fromDay < today) return { ok: false, message: t('feerecords.start-date-past') };
  return { ok: true, paise, fromDay };
}
// Reminder wording carries the amount and month only: never attendance, marks or other child progress.
export const reminderChannel = (hasLink: boolean): 'in_app' | 'message_link' => (hasLink ? 'message_link' : 'in_app');
