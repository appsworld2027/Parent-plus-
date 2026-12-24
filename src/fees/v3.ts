// Pure rules for the V3 Fees screens (list, invoice, monthly invoices). No network, no React.
import { formatFee } from '../roster/model';
import { shipped, type AppTextKey, type Words } from '../library';
import type { FeeContext, Invoice } from './model';
import { billingOptions, validDay, validMonth } from './model';

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export type FeeFilter = 'All' | 'Overdue' | 'Due' | 'Paid' | 'Voided';
const FILTERS: Record<FeeFilter, AppTextKey> = { All: 'feerecords.all', Overdue: 'feerecords.overdue-all-months', Due: 'feerecords.due', Paid: 'feerecords.paid', Voided: 'feerecords.voided' };
export const feeFilters = (t: Words = shipped): { key: FeeFilter; label: string }[] => (Object.keys(FILTERS) as FeeFilter[]).map(key => ({ key, label: t(FILTERS[key]) }));
export const FEE_FILTERS = feeFilters();

function shift(month: string, by: number) {
  const [y, m] = month.split('-').map(Number); const index = y * 12 + (m - 1) + by;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}
export const monthName = (month: string) => SHORT[Number(month.slice(5, 7)) - 1] ?? month;
export { monthLong } from './model';
// V3 10.2-F1: previous, current and next month around today.
export function monthChips(today: string) {
  const current = today.slice(0, 7);
  return [-1, 0, 1].map(by => { const month = shift(current, by); return { month, label: monthName(month) }; });
}

export type InvoiceChip = 'Paid' | 'Overdue' | 'Due' | 'Voided';
/** What the chip says; `invoiceChip` itself stays the rule's own name for it. */
export const chipLabel = (chip: InvoiceChip, t: Words = shipped) => t(chip === 'Overdue' ? 'feerecords.overdue' : FILTERS[chip]);
export function invoiceChip(invoice: Invoice, today: string): InvoiceChip {
  if (invoice.voided_at) return 'Voided';
  if (invoice.balance_paise <= 0) return 'Paid';
  return invoice.due_on < today ? 'Overdue' : 'Due';
}

// V3 10.1-F1: collected of total for the month, voided invoices left out.
export function monthHeadline(invoices: Invoice[], today: string) {
  let total = 0, collected = 0, due = 0, overdue = 0;
  for (const i of invoices) {
    if (i.voided_at) continue;
    total += i.amount_paise; collected += Math.min(i.paid_paise, i.amount_paise);
    const chip = invoiceChip(i, today);
    if (chip === 'Due') due += i.balance_paise; else if (chip === 'Overdue') overdue += i.balance_paise;
  }
  return { collected, total, due, overdue, percent: total > 0 ? Math.round((collected / total) * 100) : 0 };
}

// V3 10.2-F3. Overdue spans every month (K3: V3 wins); the other chips are for the chosen month.
export function filterFeeRows(filter: FeeFilter, month: Invoice[], overdueAllMonths: Invoice[], today: string): Invoice[] {
  if (filter === 'Overdue') return overdueAllMonths.filter(i => invoiceChip(i, today) === 'Overdue');
  return filter === 'All' ? month : month.filter(i => invoiceChip(i, today) === filter);
}

export const invoiceMonth = (invoice: Invoice) => invoice.billing_month.slice(0, 7);
export const rowSubtitle = (i: Invoice, t: Words = shipped) => `${i.batch_name} · ${invoiceMonth(i)} · ${formatFee(i.amount_paise)}${
  !i.voided_at && i.balance_paise > 0 && i.balance_paise < i.amount_paise ? ` · ${t('feerecords.balance-left', { amount: formatFee(i.balance_paise) })}` : ''}`;
export const invoiceTitle = (i: Invoice) => `${i.student_name} · ${invoiceMonth(i)}`;

// V3 10.2-F1 "Monthly invoices": one per enrolment per month for enrolments that have a fee and no live invoice.
export function billableForMonth(context: FeeContext, invoices: Invoice[], month: string) {
  if (!validMonth(month)) return { rows: [] as { id: string; student: string; batch: string; amount: number }[], total: 0 };
  const have = new Set(invoices.filter(i => !i.voided_at && i.billing_month === `${month}-01`).map(i => i.enrolment_id));
  const rows = billingOptions(context, month).filter(o => o.amount > 0 && !have.has(o.id));
  return { rows, total: rows.reduce((n, r) => n + r.amount, 0) };
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
// "Thu 26 Nov" (V3 day label). Falls back to the raw text for anything that is not a calendar day.
// QA-DEF-2003: receipt and reversal times in the academy's local day and time, never a raw ISO string.
export function recordedAtLabel(iso: string, timezone: string) {
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return iso;
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at);
    const get = (type: string) => parts.find(p => p.type === type)?.value ?? '';
    return `${dayLabel(`${get('year')}-${get('month')}-${get('day')}`)}, ${get('hour')}:${get('minute')}`;
  } catch { return iso.slice(0, 10); }
}
export function dayLabel(day: string) {
  if (!validDay(day)) return day;
  const d = new Date(`${day}T00:00:00Z`);
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${SHORT[d.getUTCMonth()]}`;
}
// V3 receipt method text. Gateway entries keep their own wording.
export function methodLabel(p: { source: string; mode: string; method: string | null }, t: Words = shipped) {
  if (p.source === 'gateway') return t(p.mode === 'test' ? 'feerecords.by-gateway' : 'feerecords.by-gateway-verified');
  return t(p.method === 'upi' ? 'feerecords.by-upi' : p.method === 'cash' ? 'feerecords.by-cash' : p.method === 'bank' ? 'feerecords.by-bank' : 'feerecords.by-other');
}
