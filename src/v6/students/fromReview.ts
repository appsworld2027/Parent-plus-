// What Feedback takes from the class reviews (V6.6-CHG-50, 52): which classes wait, and the kept lines a message to one parent starts with. Pure. The coach still reads, changes and approves every word.
import type { ClassMemoryRow } from '../../contracts/classReview';
import type { Words } from '../../library';
import { firstName, type KnownChild } from '../memory/names';
import { classDays, forChildPage, ownRow, toParent, waitingReviews, type ClassDay } from '../memory/rules';
import { emptyForm } from './model';
import { worth, type Written } from './formStore';

const lowerFirst = (s: string) => (/^\p{Lu}(?!\p{Lu})/u.test(s) && !/^I\b/.test(s) ? s.charAt(0).toLocaleLowerCase() + s.slice(1) : s);
/** The child's kept lines of the coach's own saved review of that date. Never a line with a safety word or with anything that may be another child's name, in whatever spelling or letters. '' when none is left. */
export function wordsFrom(rows: readonly ClassMemoryRow[], session: string, child: string, children: readonly KnownChild[], t: Words): string {
  const row = ownRow(rows, session), name = firstName(children.find(c => c.id === child)?.name ?? ''); if (!row?.review || !name) return '';
  const lines = toParent(classDays([row]).flatMap(d => d.notes).filter(n => n.section === 'student' && n.student === child), children, child).filter(n => forChildPage({ body: n.body, quote: null }, children, child, t).body === n.body);
  return lines.map(n => n.body.trim().replace(/[.\s]+$/, '')).filter(Boolean).map(b => `${firstName(b).replace(/[^\p{L}\p{M}]+$/u, '').toLocaleLowerCase() === name.toLocaleLowerCase() ? b : `${name}: ${lowerFirst(b)}`}${/[!?।]$/u.test(b) ? '' : '.'}`).join(' ');
}
type Read = (user: string, academy: string, batch: string, openFor?: string) => Written;
/** What stands in the form of this class for this child: what was begun for them, however it was opened, else a fresh one. */
export function begun(read: Read, user: string, academy: string, batch: string, child: string): Written { const now = read(user, academy, batch); return now.form.who === child && worth(now) ? now : read(user, academy, batch, child); }
/** The form with the words of a review, put in once. What the coach wrote or cleared stays; the untouched words of an earlier review give way. */
export function startFrom(now: Written, child: string, review: string, text: string): Written {
  const old = now.from; if (old?.review === review) return now;
  const untouched = !!old && now.form.mode === 'type' && now.form.text === old.text && !worth({ ...now, form: { ...now.form, text: '' } }); if (worth(now) && !untouched) return now;
  return text || untouched ? { form: { ...emptyForm(child), ...(text && { mode: 'type' as const, text }) }, openedFor: child, from: { review, text } } : now;
}

type Held = { id: string; batchId: string; name: string; startsAt: string; endsAt: string; over: boolean; cancelled: boolean };
/** The coach's own classes that wait for a review, and their own reviews, newest first. `theirs`: groups that another coach of the academy teaches. */
export function afterClass<C extends Held>(classes: readonly C[], rows: readonly ClassMemoryRow[], theirs: readonly string[], now: Date): { waiting: C[]; reviews: ClassDay[] } {
  return { waiting: waitingReviews(classes.filter(c => !theirs.includes(c.batchId)), rows, now), reviews: classDays(rows.filter(r => r.mine)).filter(d => d.reviewed).reverse() };
}
