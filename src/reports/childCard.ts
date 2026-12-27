// V7 monthly child card (S-27, CP-F14). The coach approves one month's card; the approval is tied to a fingerprint of the records it was
// built from. If attendance or a note changes afterwards the approval is withdrawn: parents see nothing until the coach rechecks and approves again.
import type { ChildName } from '../shared/childNames';
import { promiseIn, PROMISE_REFUSAL } from '../teachingpath/promise';
import { monthlyReport, type Report, type ReportMark, type ReportNote } from './monthlyReport';
export type CardFacts = { marks: ReportMark[]; notes: ReportNote[]; others: readonly ChildName[] };
export type ChildCard = { month: string; student: string; report: Report; fingerprint: string; approvedAt: string | null; withdrawn: boolean; sample?: true };
export type CardStatus = 'draft' | 'approved' | 'withdrawn';
// Order-independent FNV-1a over the records that feed the card. Others' names are not records of this child, so they are not part of it.
export function factsFingerprint(f: CardFacts): string {
  const rows = [...f.marks.map(m => `m|${m.starts_at}|${m.status}`), ...f.notes.map(n => `n|${n.recorded_at}|${n.note}`)].sort().join('\n');
  let h = 0x811c9dc5; for (const ch of rows) { h ^= ch.codePointAt(0)!; h = Math.imul(h, 0x01000193) >>> 0; }
  return `${rows ? rows.split('\n').length : 0}:${h.toString(16)}`;
}
export const draftCard = (report: Report, f: CardFacts, month: string, student: string): ChildCard => ({ month, student, report, fingerprint: factsFingerprint(f), approvedAt: null, withdrawn: false });
export function cardStatus(c: ChildCard, current: CardFacts): CardStatus {
  if (c.sample) return 'draft';   // 14.07: a sample is never approved
  if (!c.approvedAt) return c.withdrawn ? 'withdrawn' : 'draft';
  return c.fingerprint === factsFingerprint(current) ? 'approved' : 'withdrawn';
}
export function approveCard(c: ChildCard, current: CardFacts, now: Date, o: { rechecked?: boolean } = {}): ChildCard {
  if (c.sample) throw new Error('This is a sample preview with made-up records. It cannot be approved or sent.');
  if (c.report.empty) throw new Error('There is nothing to approve for this month.');
  if (cardStatus(c, current) === 'withdrawn' && !o.rechecked) throw new Error('The records changed after approval. Recheck the card, then approve again.');
  if (c.fingerprint !== factsFingerprint(current)) throw new Error('The card was built from older records. Recheck it before approving.');
  const promised = promiseIn([...c.report.notes, c.report.text]);
  if (promised) throw new Error(`"${promised.slice(0, 60)}" ${PROMISE_REFUSAL}. Edit the note, then approve.`);
  return { ...c, approvedAt: now.toISOString(), withdrawn: false };
}
/** What a parent may read: the approved text, and only while the records still match. */
export const parentCardText = (c: ChildCard, current: CardFacts): string | null => cardStatus(c, current) === 'approved' ? c.report.text : null;

// 14.07 report preview (V4+, lane L4): what a monthly card looks like, built only from clearly fictional sample records and
// labelled "Sample". It takes no child or record input, can never be approved and parentCardText never returns it.
export const SAMPLE_LABEL = 'Sample';
export type SamplePreview = { label: typeof SAMPLE_LABEL; card: ChildCard; facts: CardFacts };
// areas: only those in `known` (the pack's observation vocabulary) are used, so no free text reaches the sample.
export function sampleCardPreview(input: { month: string; academy: string; areas: string[]; known?: string[]; timezone?: string }): SamplePreview {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(input.month ?? '')) throw new Error('Choose a month (YYYY-MM) for the sample.');
  const tz = input.timezone ?? 'Asia/Kolkata';
  const day = (d: number) => `${input.month}-${String(d).padStart(2, '0')}T11:00:00.000Z`;
  const marks: ReportMark[] = [1, 3, 8, 10, 15, 17, 22, 24].map((d, i) => ({ starts_at: day(d), status: i === 5 ? 'absent' : i === 2 ? 'late' : 'present' }));
  const known = new Set((input.known ?? []).map(k => k.trim().toLowerCase()));
  const areas = input.areas.map(a => a.trim()).filter(a => known.has(a.toLowerCase())).slice(0, 2);
  const notes: ReportNote[] = [{ recorded_at: day(17), note: areas.length ? `Sample note: practised ${areas.join(' and ')} with care.` : 'Sample note: practised this week\'s skill with care.' }];
  const facts: CardFacts = { marks, notes, others: [] };
  const report = monthlyReport(input.academy, 'Sample child', input.month, tz, marks, notes);
  return { label: SAMPLE_LABEL, card: { ...draftCard(report, facts, input.month, 'Sample child'), sample: true }, facts };
}
