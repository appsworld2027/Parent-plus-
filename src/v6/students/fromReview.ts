// What Feedback takes from the class reviews (V6.6-CHG-50, 52): which classes wait, and the kept lines a message to one parent starts with. Pure. The coach still reads, changes and approves every word.
import type { ClassMemoryRow } from '../../contracts/classReview';
import type { Words } from '../../library';
import { firstName, type KnownChild } from '../memory/names';
import { classDays, forChildPage, ownRow, toParent, waitingReviews, type ClassDay } from '../memory/rules';
import type { Team } from '../today/team';
import { emptyForm } from './model';
import { safetyOfText } from '../review/sort';
import { busy, untouched, type Written } from './formStore';

const lowerFirst = (s: string) => (/^\p{Lu}(?!\p{Lu})/u.test(s) && !/^I\b/.test(s) ? s.charAt(0).toLocaleLowerCase() + s.slice(1) : s);
const small = (s: string) => s.toLocaleLowerCase(), firstWord = (s: string) => small(firstName(s).replace(/['’]s$/iu, '').replace(/[^\p{L}\p{M}]+$/u, ''));
/** Two children share this first name: a line that says it again, or with an initial, may mean the other one. */
function otherOfTheName(body: string, name: string, children: readonly KnownChild[]): boolean {
  if (children.filter(c => small(firstName(c.name)) === small(name)).length < 2) return false;
  const own = firstWord(body) === small(name), rest = own ? body.trim().slice(firstName(body).length) : body;
  return (own && /^\s+\p{L}\.?(?=\s|$)/u.test(rest)) || small(rest).split(/[^\p{L}\p{M}]+/u).includes(small(name));
}
/** The child's kept lines of the coach's own saved review of that date. Never a line with a safety word or with anything that may be another child's name, in whatever spelling or letters. '' when none is left. */
export function wordsFrom(rows: readonly ClassMemoryRow[], session: string, child: string, children: readonly KnownChild[], t: Words): string {
  const row = ownRow(rows, session), name = firstName(children.find(c => c.id === child)?.name ?? ''); if (!row?.review || !name) return '';
  const lines = toParent(classDays([row]).flatMap(d => d.notes).filter(n => n.section === 'student' && n.student === child), children, child).filter(n => forChildPage({ body: n.body, quote: null }, children, child, t).body === n.body && !safetyOfText(n.body) && !otherOfTheName(n.body, name, children));
  return lines.map(n => n.body.trim().replace(/[.\s]+$/, '')).filter(Boolean).map(b => `${firstWord(b) === small(name) ? b : `${name}: ${lowerFirst(b)}`}${/[!?।]$/u.test(b) ? '' : '.'}`).join(' ');
}
type Read = (user: string, academy: string, batch: string, openFor?: string) => Written;
/** What stands in the form of this class for this child: what was begun for them, however it was opened, else a fresh one. */
export function begun(read: Read, user: string, academy: string, batch: string, child: string): Written { const now = read(user, academy, batch); return now.form.who === child && (busy(now) || now.from?.child === child) ? now : read(user, academy, batch, child); }
/** The form with the words of a review. What the coach wrote, chose or cleared stays; words nobody touched follow the review and give way to those of another review or child. `text` null: not known. */
export function startFrom(now: Written, child: string, review: string, text: string | null): Written {
  const old = now.from, same = old?.review === review && old.child === child, plain = untouched(now); if (text === null || (same && (!plain || old.text === text)) || (busy(now) && !plain)) return now;
  return text || plain ? { form: { ...emptyForm(child), ...(text && { mode: 'type' as const, text }) }, openedFor: child, ...(text && { from: { review, child, text } }) } : now;
}
/** Another child, or the whole group, is chosen for the message. Words a review gave about one child are not taken along; chosen again, that child has them back. */
export function chooseChild(now: Written, who: string): Written {
  if (now.form.who === who) return now; const form = { ...now.form, who };
  if (now.from?.aside && !busy(now) && who === now.from.child) return { ...now, form: { ...form, mode: 'type', text: now.from.text }, from: { ...now.from, aside: false } };
  return untouched(now) && now.from!.child !== who ? { ...now, form: { ...form, text: '' }, from: { ...now.from!, aside: true } } : { ...now, form };
}

type Held = { id: string; batchId: string; name: string; startsAt: string; endsAt: string; over: boolean; cancelled: boolean };
/** The coach's own classes that wait for a review, and their own reviews, newest first. `team`: groups that another coach of the academy teaches, and since when this one does; null, not known: none waits. */
export function afterClass<C extends Held>(classes: readonly C[], rows: readonly ClassMemoryRow[], team: Team | null, now: Date): { waiting: C[]; reviews: ClassDay[] } {
  return { waiting: team ? waitingReviews(classes.filter(c => !team.theirs.includes(c.batchId) && (!team.joinedAt || Date.parse(c.endsAt) >= Date.parse(team.joinedAt))), rows, now) : [], reviews: classDays(rows.filter(r => r.mine)).filter(d => d.reviewed).reverse() };
}
