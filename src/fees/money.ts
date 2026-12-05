// V5 money: pure guards for what the server sends and what the coach types. No network, no React.
import { formatFee, parseFee } from '../roster/model';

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
export function creditInput(amountText: string, reasonText: string, balancePaise: number): CreditResult {
  const reason = reasonText.trim();
  if (!reason) return { ok: false, message: 'A reason is required.' };
  if (reason.length > 500) return { ok: false, message: 'Keep the reason to 500 characters.' };
  const amount = parseFee(amountText);
  if (amount === null || amount <= 0) return { ok: false, message: 'Enter an amount above zero with up to 2 decimals.' };
  if (amount > balancePaise) return { ok: false, message: 'Credit cannot exceed the balance.' };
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
export function reconciliationLines(r: Reconciliation): ReconLine[] {
  const lines: ReconLine[] = [
    { kind: 'amount', label: 'Expected', value: formatFee(r.expected_paise) }, { kind: 'amount', label: 'Credit notes', value: formatFee(r.credit_paise) },
    { kind: 'amount', label: 'Received', value: formatFee(r.received_paise) }, { kind: 'amount', label: 'Still to collect', value: formatFee(r.outstanding_paise) }];
  const n = r.awaiting_confirmation.length, v = r.reversed.length, d = r.open_disputes.length;
  if (n) lines.push({ kind: 'item', label: `${n} ${n === 1 ? 'family says' : 'families say'} paid, waiting for your check` });
  if (v) lines.push({ kind: 'item', label: `${v} ${v === 1 ? 'receipt' : 'receipts'} reversed` });
  if (d) lines.push({ kind: 'item', label: `${d} open ${d === 1 ? 'dispute' : 'disputes'}` });
  return lines;
}
