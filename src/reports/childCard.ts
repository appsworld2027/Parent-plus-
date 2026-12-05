// V7 monthly child card (S-27, CP-F14). The coach approves one month's card; the approval is tied to a fingerprint of the records it was
// built from. If attendance or a note changes afterwards the approval is withdrawn: parents see nothing until the coach rechecks and approves again.
import { promiseIn, PROMISE_REFUSAL } from '../teachingpath/promise';
import type { Report, ReportMark, ReportNote } from './monthlyReport';
export type CardFacts = { marks: ReportMark[]; notes: ReportNote[]; others: string[] };
export type ChildCard = { month: string; student: string; report: Report; fingerprint: string; approvedAt: string | null; withdrawn: boolean };
export type CardStatus = 'draft' | 'approved' | 'withdrawn';
// Order-independent FNV-1a over the records that feed the card. Others' names are not records of this child, so they are not part of it.
export function factsFingerprint(f: CardFacts): string {
  const rows = [...f.marks.map(m => `m|${m.starts_at}|${m.status}`), ...f.notes.map(n => `n|${n.recorded_at}|${n.note}`)].sort().join('\n');
  let h = 0x811c9dc5; for (const ch of rows) { h ^= ch.codePointAt(0)!; h = Math.imul(h, 0x01000193) >>> 0; }
  return `${rows ? rows.split('\n').length : 0}:${h.toString(16)}`;
}
export const draftCard = (report: Report, f: CardFacts, month: string, student: string): ChildCard => ({ month, student, report, fingerprint: factsFingerprint(f), approvedAt: null, withdrawn: false });
export function cardStatus(c: ChildCard, current: CardFacts): CardStatus {
  if (!c.approvedAt) return c.withdrawn ? 'withdrawn' : 'draft';
  return c.fingerprint === factsFingerprint(current) ? 'approved' : 'withdrawn';
}
export function approveCard(c: ChildCard, current: CardFacts, now: Date, o: { rechecked?: boolean } = {}): ChildCard {
  if (c.report.empty) throw new Error('There is nothing to approve for this month.');
  if (cardStatus(c, current) === 'withdrawn' && !o.rechecked) throw new Error('The records changed after approval. Recheck the card, then approve again.');
  if (c.fingerprint !== factsFingerprint(current)) throw new Error('The card was built from older records. Recheck it before approving.');
  const promised = promiseIn([...c.report.notes, c.report.text]);
  if (promised) throw new Error(`"${promised.slice(0, 60)}" ${PROMISE_REFUSAL}. Edit the note, then approve.`);
  return { ...c, approvedAt: now.toISOString(), withdrawn: false };
}
/** What a parent may read: the approved text, and only while the records still match. */
export const parentCardText = (c: ChildCard, current: CardFacts): string | null => cardStatus(c, current) === 'approved' ? c.report.text : null;
