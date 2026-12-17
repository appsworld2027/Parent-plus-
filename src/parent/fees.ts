import type { CoachLink } from './model';
// QA-DEF-2001 (P117): the child's open invoices for the parent pay card (S-29 parent leg).
// The database returns only invoices of children the caller is ACTIVELY linked to (list_parent_fee_invoices, candidate 202612070400);
// rows that do not match an active link given here are dropped as well (defence in depth). Amounts come from the server only.
export type ParentInvoice = { invoice_id: string; student_id: string; academy_id: string; academy_name: string; billing_month: string; due_on: string; balance_paise: number; open_claim: boolean;
  // QA-DEF-6317: invoice total, what is paid (live, not reversed) and credit notes. amount_paise is null when the server is older and does not send it.
  amount_paise: number | null; paid_paise: number; credit_paise: number };
// QA-DEF-6315: one live payment of the child (the server leaves out reversed, test-mode and voided-invoice payments and never sends the reference or recorder).
export type ParentReceipt = { payment_id: string; invoice_id: string; student_id: string; academy_id: string; academy_name: string; billing_month: string; amount_paise: number; method: string | null; paid_on: string | null; recorded_at: string };
const money = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
type Reply = { data: unknown; error: unknown };
export type FeeClient = { rpc(fn: string, args?: Record<string, unknown>): PromiseLike<Reply> };
const text = (v: unknown) => typeof v === 'string' && v.length > 0;
const day = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
// PostgREST says PGRST202 (and Postgres 42883) while the function is not installed yet: the section stays hidden instead of failing.
const notInstalled = (e: unknown) => { const code = (e as { code?: unknown } | null)?.code; return code === 'PGRST202' || code === '42883'; };

export async function loadParentInvoices(client: FeeClient | null | undefined, links: Pick<CoachLink, 'academy_id' | 'student_id' | 'active'>[]): Promise<ParentInvoice[] | null> {
  const live = links.filter(l => l.active);
  if (!client || !live.length) return [];
  const r = await client.rpc('list_parent_fee_invoices');
  if (r.error) { if (notInstalled(r.error)) return null; throw new Error('Fees could not be loaded'); }
  if (!Array.isArray(r.data)) throw new Error('Fees could not be loaded');
  return (r.data as Record<string, unknown>[]).flatMap(row => {
    if (!row || typeof row !== 'object' || !text(row.invoice_id) || !text(row.student_id) || !text(row.academy_id) || !day(row.billing_month) || !day(row.due_on)) return [];
    if (typeof row.balance_paise !== 'number' || !Number.isSafeInteger(row.balance_paise) || row.balance_paise <= 0) return [];
    if (!live.some(l => l.academy_id === row.academy_id && l.student_id === row.student_id)) return [];
    return [{ invoice_id: row.invoice_id as string, student_id: row.student_id as string, academy_id: row.academy_id as string, academy_name: typeof row.academy_name === 'string' ? row.academy_name : '',
      billing_month: row.billing_month as string, due_on: row.due_on as string, balance_paise: row.balance_paise, open_claim: row.open_claim === true,
      amount_paise: money(row.amount_paise) && money(row.paid_paise ?? 0) ? row.amount_paise : null, paid_paise: money(row.amount_paise) && money(row.paid_paise) ? row.paid_paise : 0, credit_paise: money(row.amount_paise) && money(row.credit_paise) ? row.credit_paise : 0 }];
  });
}

export async function loadParentReceipts(client: FeeClient | null | undefined, links: Pick<CoachLink, 'academy_id' | 'student_id' | 'active'>[]): Promise<ParentReceipt[] | null> {
  const live = links.filter(l => l.active);
  if (!client || !live.length) return [];
  const r = await client.rpc('list_parent_fee_receipts');
  if (r.error) { if (notInstalled(r.error)) return null; throw new Error('Receipts could not be loaded'); }
  if (!Array.isArray(r.data)) throw new Error('Receipts could not be loaded');
  return (r.data as Record<string, unknown>[]).flatMap(row => {
    if (!row || typeof row !== 'object' || !text(row.payment_id) || !text(row.invoice_id) || !text(row.student_id) || !text(row.academy_id) || !day(row.billing_month) || !text(row.recorded_at)) return [];
    if (typeof row.amount_paise !== 'number' || !Number.isSafeInteger(row.amount_paise) || row.amount_paise <= 0) return [];
    if (!live.some(l => l.academy_id === row.academy_id && l.student_id === row.student_id)) return [];
    return [{ payment_id: row.payment_id as string, invoice_id: row.invoice_id as string, student_id: row.student_id as string, academy_id: row.academy_id as string,
      academy_name: typeof row.academy_name === 'string' ? row.academy_name : '', billing_month: row.billing_month as string, amount_paise: row.amount_paise,
      method: typeof row.method === 'string' ? row.method : null, paid_on: day(row.paid_on) ? row.paid_on as string : null, recorded_at: row.recorded_at as string }];
  });
}
