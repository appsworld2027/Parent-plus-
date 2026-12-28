// What a recording belongs to before the coach says anything (10-V6.6-CHANGES 4.1; V6-R-86), who is offered first (V6-GAP-29), and what the parents answered. Pure; around the hook in useAround.ts.
import type { ClassMemoryRow, MediaAgreementRow } from '../../../contracts/classReview';
import { localParts, type Marks } from '../../../classes/model';
import { waitingReviews } from '../../memory/rules';
import type { Agreement } from './types';

type OneOf = { id: string; cancelled: boolean; begun: boolean; over: boolean; session: { starts_at: string; ends_at: string } };
/** The class running now, else the one just finished today, else the last one without a review, else the newest of the last seven days. */
export function defaultClass<C extends OneOf>(classes: readonly C[], rows: readonly ClassMemoryRow[], now: Date, timezone: string): C | null {
  const begun = classes.filter(c => !c.cancelled && c.begun).sort((a, b) => Date.parse(b.session.starts_at) - Date.parse(a.session.starts_at)), ended = begun.filter(c => c.over).sort((a, b) => Date.parse(b.session.ends_at) - Date.parse(a.session.ends_at)), today = localParts(now.toISOString(), timezone).date;
  const open = waitingReviews(ended.map(c => ({ ...c, endsAt: c.session.ends_at })), rows, now)[0]?.id;
  return begun.find(c => !c.over) ?? ended.find(c => localParts(c.session.ends_at, timezone).date === today) ?? ended.find(c => c.id === open) ?? ended.find(c => now.getTime() - Date.parse(c.session.ends_at) <= 7 * 86_400_000) ?? null;
}
/** Those who were there, or came late, stand first. */
/** undefined: not said, so the class is found; null: there is none, and it stays so when an unfinished recording is taken up again. */
export const askedClass = (ask: { class?: { sessionId: string; batchId: string } | null }): string | null | undefined => (ask.class === null ? null : ask.class?.sessionId);
export function inOrder<K extends { id: string }>(kids: readonly K[], marks: Marks): K[] { const there = (k: K) => marks[k.id] === 'present' || marks[k.id] === 'late'; return [...kids.filter(there), ...kids.filter(k => !there(k))]; }
/** `rows` null: the answers could not be read, which is no yes. */
export const agreementOf = (rows: readonly MediaAgreementRow[] | null, mode: 'photo' | 'video', student: string): Agreement => { if (!rows) return 'unknown'; const r = rows.find(x => x.student_id === student); return r && (mode === 'photo' ? r.photos : r.videos) ? 'yes' : 'no'; };
