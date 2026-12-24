import { shipped, type Words } from '../library';
import type { FeeContext, Invoice } from './model';
import { billingOptions } from './model';
export type StudentFee = { enrolment: string; studentId: string; student: string; batchId: string; batch: string;
  expected: number; collected: number; pending: number; invoice: Invoice | null; voided: boolean; archived: boolean };
export type FeeTotals = { students: number; expected: number; collected: number; pending: number };
export function feeTotals(rows: StudentFee[]): FeeTotals {
  return { students: new Set(rows.map(row => row.studentId)).size,
    expected: rows.reduce((n,r) => n+r.expected,0), collected: rows.reduce((n,r) => n+r.collected,0), pending: rows.reduce((n,r) => n+r.pending,0) };
}
// Enrolments without an issued charge still contribute their monthly fee. This
// keeps unbilled students visible instead of pretending their pending amount is0.
// Issued charges retain their historical snapshot; cancelled charges are not
// silently re-created as debt. Distinct students are counted once across batches.
export function feeOverview(context: FeeContext, invoices: Invoice[], month: string, today?: string, t: Words = shipped) {
  const eligible = new Set(billingOptions(context,month).map(row => row.id));
  const rows: StudentFee[] = [];
  for (const enrolment of context.enrolments) {
    const charges = invoices.filter(i => i.enrolment_id === enrolment.id && i.billing_month === `${month}-01`);
    const invoice = charges.find(i => !i.voided_at) ?? null;
    if (!eligible.has(enrolment.id) && !invoice) continue;
    const student = context.students.find(s => s.id === enrolment.student_id);
    const batch = context.batches.find(b => b.id === enrolment.batch_id);
    const voided = !invoice && charges.some(i => !!i.voided_at);
    const expected = invoice?.amount_paise ?? (voided ? 0 : batch?.monthly_fee_paise ?? 0);
    rows.push({ enrolment: enrolment.id, studentId: enrolment.student_id, student: invoice?.student_name ?? student?.name ?? t('feerecords.former-student'),
      batchId: enrolment.batch_id, batch: invoice?.batch_name ?? batch?.name ?? t('feerecords.former-batch'), expected,
      collected: invoice?.paid_paise ?? 0, pending: invoice?.balance_paise ?? expected, invoice, voided, archived: !!student?.archived_at });
  }
  const late = (row: StudentFee) => !!today && !!row.invoice && !row.invoice.voided_at && row.invoice.balance_paise > 0 && row.invoice.due_on < today;
  rows.sort((a,b) => Number(late(b)) - Number(late(a)) || a.student.localeCompare(b.student) || a.enrolment.localeCompare(b.enrolment));
  const batchIds = [...new Set(rows.map(row => row.batchId))];
  const batches = batchIds.map(id => { const students=rows.filter(row => row.batchId===id);return { id,name: students[0].batch, rows: students,...feeTotals(students) }; });
  return { rows, batches, ...feeTotals(rows) };
}
export type NoFee = { id: string; name: string; /** In a class that charges nothing this month: it starts later or is paused. */ inClass: boolean };
/** The coach's other children: no charge and no fee this month, so feeOverview has no row for them. Archived children stay out. */
export function withoutFee(context: FeeContext, rows: readonly StudentFee[], today: string): NoFee[] {
  const listed = new Set(rows.map(r => r.studentId)), open = new Set(context.batches.filter(b => !b.archived_at).map(b => b.id));
  return context.students.filter(s => !s.archived_at && !listed.has(s.id)).map(s => ({ id: s.id, name: s.name, inClass: context.enrolments.some(e => e.student_id === s.id && open.has(e.batch_id) && (!e.ends_on || e.ends_on >= today)) }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}
