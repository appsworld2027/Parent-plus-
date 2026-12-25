import { staleCode } from '../auth/requestBudget';
import { assertWithinPages } from '../shared/paging';
import { supabase } from '../auth/client';
import { feesChanged } from './changed';
import { diagnostics } from '../diagnostics';
import { loadPauses } from '../roster/service';
import { shipped, type Words } from '../library';
import { setFeePlan, settleFeePlan } from './moneyService';
import { plansWait, type FeePlan, type Unused } from './duePlans';
import type { FeeContext, FeeDetail, FeeOperation, Invoice } from './model';

export function feeFailure(error: unknown, fallback: string, t: Words = shipped) {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  const detail = error && typeof error === 'object' && 'message' in error ? String(error.message) : '';
  const message = code === '22023' && /paused for this month/i.test(detail) ? t('feerecords.failed-paused') : ['42P01', '42703', '42883', 'PGRST202', 'PGRST204', 'PGRST205'].includes(code)
    ? t('feerecords.failed-our-side')
    : staleCode(code) ? t('feerecords.failed-changed')
    : code === '23505' ? t('feerecords.failed-exists')
    : code === '22023' ? t('feerecords.failed-details')
    : code === '42501' ? t('feerecords.failed-not-yours') : fallback;
  let reference = 'unavailable';
  try { reference = diagnostics.record('FEE_FAILURE').reference; } catch { /* Keep original recovery usable. */ }
  return t('feerecords.with-reference', { message, reference });
}
// These SQL/REST failures confirm a rejected transaction. Timeouts and unknown
// errors remain pending: retry the exact stored request instead of inventing an ID.
export function feeRejected(error: unknown) {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  return staleCode(code) || ['22023', '23505', '42501', '42P01', '42703', '42883', 'PGRST202', 'PGRST204', 'PGRST205'].includes(code);
}
/** The planned fee instead of the one typed by hand, or the typed one for good: planned from today; issued invoices keep their amount. Only while the fee is still the one that was shown. */
export async function settlePlannedFee(academy: string, u: Unused, take: 'planned' | 'typed', today: string, request: string, /** Asked after reading, before the fee is set: is the owner still there? */ still: () => boolean = () => true): Promise<void> {
  if (take === 'planned' && u.from >= today) { // On its first day the plan is there already and planning it again changes nothing (202612171100): the class's own fee is saved, which only the owner may.
    const r = await supabase!.from('batches').update({ monthly_fee_paise: u.planned }).eq('id', u.batch).eq('academy_id', academy).eq('monthly_fee_paise', u.now).select('id');
    if (r.error) throw r.error; feesChanged(); if (!r.data?.length) throw new Error('Fee changed'); return;
  }
  if (await settleFeePlan(academy, u.batch, u.now, take === 'planned' ? u.planned : u.now, today, request)) return;
  if (!still()) return; // a server from before that step: read, then planned
  const now = await supabase!.from('batches').select('id,monthly_fee_paise').eq('id', u.batch).eq('academy_id', academy).limit(1); if (now.error) throw now.error;
  if ((now.data as { monthly_fee_paise: number }[] | null)?.[0]?.monthly_fee_paise !== u.now) { feesChanged(); throw new Error('Fee changed'); }
  if (!still()) return;
  await setFeePlan(academy, u.batch, take === 'planned' ? u.planned : u.now, today, request);
}
/** The server puts every plan in force whose day has come, by its own date. False: this person may not, or the server has no plans. No answer throws, so that an old amount is never taken for the fee of today.
 * Called while a screen reads, so what was read before is not dropped here. */
async function applyDue(academy: string): Promise<boolean> {
  const r = await supabase!.rpc('apply_due_fee_plans', { target_academy: academy });
  if (r.error && !feeRejected(r.error)) throw r.error; return !r.error;
}
export async function loadFeeContext(academy: string): Promise<FeeContext> {
  if (!supabase) throw new Error('Client unavailable');
  async function rows(table: string, columns: string) {
    const all: unknown[] = [];
    for (let offset = 0; ; offset += 500) {
      assertWithinPages(offset, 500, table);
      const result = await supabase!.from(table).select(columns).eq('academy_id', academy).order('id').range(offset, offset + 499);
      if (result.error) throw result.error;
      all.push(...(result.data ?? []));
      if ((result.data?.length ?? 0) < 500) return all;
    }
  }
  const classes = () => rows('batches', 'id,name,monthly_fee_paise,archived_at') as Promise<FeeContext['batches']>;
  const [students, asKept, enrolments, plans] = await Promise.all([
    rows('students', 'id,name,archived_at'), classes(), rows('enrolments', 'id,student_id,batch_id,starts_on,ends_on'),
    rows('fee_plan_versions', 'id,batch_id,monthly_fee_paise,effective_from').catch(e => { if (feeRejected(e)) return []; throw e; }) as Promise<FeePlan[]>,
  ]);
  // A fee saved ahead of its start day waits for this: before it, a first fee stays 0 and nobody can be billed (QA-DEF-14012).
  const batches = plansWait(asKept, plans, new Date()) && await applyDue(academy) ? await classes() : asKept;
  return { students, batches, enrolments, plans, pauses: await loadPauses(academy) } as FeeContext;
}
export async function listInvoices(academy: string, month: string, cursor?: Pick<Invoice, 'id' | 'created_at'>) {
  if (!supabase) throw new Error('Client unavailable');
  let query = supabase.from('fee_invoice_balances').select('*').eq('academy_id', academy).eq('billing_month', `${month}-01`)
    .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(50);
  if (cursor) {
    // Stable keyset pagination retains equal-timestamp rows and is unaffected by
    // a newly issued invoice appearing before this page on another device.
    if (!/^[0-9a-f-]{36}$/.test(cursor.id) || !Number.isFinite(Date.parse(cursor.created_at)) || !/^[0-9T:.+Z-]+$/.test(cursor.created_at)) throw new Error('Invalid invoice cursor');
    query = query.or(`created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`);
  }
  const result = await query;
  if (result.error) throw result.error;
  const invoices = (result.data ?? []) as Invoice[];
  return { invoices, more: invoices.length === 50 };
}
// Every invoice that could be overdue, any month; paged to stay under the 1000-row cap.
export async function loadOverdueInvoices(academy: string, today: string): Promise<Invoice[]> {
  if (!supabase) throw new Error('Client unavailable');
  const invoices: Invoice[] = [];
  for (let offset = 0; ; offset += 500) {
    assertWithinPages(offset, 500, 'invoices');
    const result = await supabase.from('fee_invoice_balances').select('*').eq('academy_id', academy)
      .lt('due_on', today).gt('balance_paise', 0).is('voided_at', null).order('id').range(offset, offset + 499);
    if (result.error) throw result.error;
    invoices.push(...((result.data ?? []) as Invoice[]));
    if ((result.data?.length ?? 0) < 500) return invoices;
  }
}
export async function getInvoice(academy: string, id: string): Promise<FeeDetail> {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('get_fee_invoice', { target_academy: academy, target_invoice: id });
  if (result.error) throw result.error;
  const detail = result.data as FeeDetail | null;
  if (!detail?.invoice || detail.invoice.id !== id || detail.invoice.academy_id !== academy || !Array.isArray(detail.payments)) throw new Error('Invoice unavailable');
  return detail;
}
export async function executeFee(academy: string, operation: FeeOperation) {
  if (!supabase) throw new Error('Client unavailable');
  const o = operation;
  const result = o.kind === 'collection' ? await supabase.rpc('collect_student_fee', { target_academy: academy, target_enrolment: o.enrolment, month_start: o.month,
    expected_invoice: o.invoice, expected_fee: o.fee, payment_request: o.id, payment_amount: o.amount, payment_date: o.date, payment_method: o.method, payment_reference: o.reference })
    : o.kind === 'invoice' ? await supabase.rpc('create_fee_invoice', { target_academy: academy, target_invoice: o.id,
    target_enrolment: o.enrolment, month_start: o.month, due_date: o.due, expected_fee_paise: o.amount })
    : o.kind === 'payment' ? await supabase.rpc('record_manual_fee_payment', { target_academy: academy, target_invoice: o.invoice,
      payment_request: o.id, payment_amount: o.amount, payment_date: o.date, payment_method: o.method, payment_reference: o.reference })
    : o.kind === 'reverse' ? await supabase.rpc('reverse_manual_fee_payment', { target_academy: academy, target_payment: o.payment,
      reversal_request: o.id, correction_reason: o.reason })
    : await supabase.rpc('void_fee_invoice', { target_academy: academy, target_invoice: o.invoice, correction_reason: o.reason });
  if (!result.error || feeRejected(result.error)) feesChanged();
  if (result.error) throw result.error;
  if (typeof result.data !== 'string') throw new Error('Save result not confirmed');
  return o.kind === 'collection' ? result.data : o.kind === 'invoice' ? o.id : o.invoice;
}

export async function allMonthInvoices(academy: string, month: string): Promise<Invoice[]> {
  const all: Invoice[] = [];
  let cursor: Pick<Invoice,'id'|'created_at'> | undefined;
  for (;;) {
    const page = await listInvoices(academy,month,cursor);
    all.push(...page.invoices);
    if (!page.more) return all;
    const next=page.invoices.at(-1)!;
    if (next.id===cursor?.id) throw new Error('Invoice pagination did not advance');
    cursor=next;
  }
}

const MISSING = ['42P01', '42883', 'PGRST202', 'PGRST205'];
// Open disputes (candidate 202612010071). A missing table or function means the database update is not applied yet.
export async function loadOpenDisputes(academy: string): Promise<{ ids: string[]; available: boolean }> {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.from('fee_invoice_disputes').select('invoice_id').eq('academy_id', academy).eq('state', 'Open');
  if (result.error) {
    const code = (result.error as { code?: string }).code ?? '';
    if (MISSING.includes(code)) return { ids: [], available: false };
    throw result.error;
  }
  return { ids: ((result.data ?? []) as { invoice_id: string }[]).map(r => r.invoice_id), available: true };
}
export async function setDispute(academy: string, invoice: string, state: 'Open' | 'Resolved', reason: string) {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('set_fee_invoice_dispute', { target_academy: academy, target_invoice: invoice, new_state: state, dispute_reason: reason });
  if (result.error) throw result.error;
  feesChanged();
}
