// "Confirm paid": the coach says a parent has paid them. The app moves no money. The request is written down on the phone before it is sent and repeats
// under the same id until the database answers, so a lost answer never counts a payment twice (the same store as the earlier Fees screen).
import { executeFee, feeRejected } from '../../fees/service';
import type { FeeOperation, PendingFee } from '../../fees/model';
import type { StudentFee } from '../../fees/summary';

export type PendingStore = { read(owner: string, academy: string): Promise<PendingFee | null>; save(value: PendingFee): Promise<void>; clear(value: PendingFee): Promise<void> };
export type Outcome = 'saved' | 'rejected' | 'unsure' | 'not-kept';
/** How the parent paid, as the coach says: the receipt names it (QA-DEF-14606). */
export const PAID_BY = [['upi', 'fees.by-upi'], ['cash', 'feerecords.by-cash'], ['bank', 'feerecords.by-bank'], ['other', 'feerecords.by-other']] as const;
export type PaidBy = (typeof PAID_BY)[number][0];
export function paidOperation(row: StudentFee, id: string, month: string, today: string, method: PaidBy): FeeOperation {
  return { kind: 'collection', id, enrolment: row.enrolment, month: `${month}-01`, invoice: row.invoice?.id ?? null, fee: row.expected, amount: row.pending, date: today, method, reference: '' };
}
/** The store is shared with the full fee records, which also keep reversals, voids and new invoices there. Only a payment may be repeated from this screen. */
export const isConfirm = (p: PendingFee) => p.operation.kind === 'collection';
export async function sendPaid(pending: PendingFee, store: PendingStore, execute: typeof executeFee = executeFee): Promise<Outcome> {
  try { await store.save(pending); } catch { return 'not-kept'; }
  let outcome: Outcome = 'saved';
  try { await execute(pending.academy, pending.operation); } catch (e) { if (!feeRejected(e)) return 'unsure'; outcome = 'rejected'; }
  try { await store.clear(pending); } catch { return 'unsure'; } // asking again is safe: the same id is answered, not repeated
  return outcome;
}
/** V6 shows a name alone; two children with the same name (or one child in two classes) also need the class. */
export const needsClass = (rows: readonly StudentFee[], row: StudentFee) => rows.filter(r => r.student === row.student).length > 1;
