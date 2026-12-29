// What Feedback takes from the class reviews (V6.6-CHG-50, 52): which classes wait, and the kept lines a message to one parent starts with. Pure. The coach still reads, changes and approves every word.
import type { ClassMemoryRow } from '../../contracts/classReview';
import type { Words } from '../../library';
import { firstName, type KnownChild } from '../memory/names';
import { classDays, forChildPage, heldForParent, ownRow, waitingReviews, type ClassDay } from '../memory/rules';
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
/** A kept line as it stands in the message. `word`: what a held line is asked about; '' when it is the line as a whole. */
export type KeptLine = { id: string; line: string; word: string; /** About a child's safety: the coach sees it, and nothing here can put it into the message. */ harm?: true };
/** The child's kept lines of the coach's own saved review of that date, each one in the message or held for the coach (P438: none is left out without a word). `sent`: never one with a safety word or with anything that may be another child's name, in whatever spelling or letters.
 * `harm`: a line about harm, as it was kept. It is not for a message like this one, but the coach is told (P445). */
export function linesFrom(rows: readonly ClassMemoryRow[], session: string, child: string, children: readonly KnownChild[], t: Words): { sent: KeptLine[]; held: KeptLine[]; harm: KeptLine[] } {
  const row = ownRow(rows, session), name = firstName(children.find(c => c.id === child)?.name ?? ''), sent: KeptLine[] = [], held: KeptLine[] = [], harm: KeptLine[] = []; if (!row?.review || !name) return { sent, held, harm };
  const all = classDays([row]).flatMap(d => d.notes).filter(n => n.section === 'student' && n.student === child), hurt = new Set(all.filter(n => n.safety || safetyOfText(n.body))), kept = all.filter(n => !hurt.has(n)), asked = new Map(heldForParent(kept, children, child).map(h => [h.note.id, h.word]));
  hurt.forEach(n => harm.push({ id: n.id, line: n.body, word: '', harm: true }));
  for (const n of kept) {
    const b = n.body.trim().replace(/[.\s]+$/, ''); if (!b) continue;
    const line = `${firstWord(b) === small(name) ? b : `${name}: ${lowerFirst(b)}`}${/[!?।]$/u.test(b) ? '' : '.'}`, word = asked.get(n.id) ?? (otherOfTheName(n.body, name, children) ? name : forChildPage({ body: n.body, quote: null }, children, child, t).body === n.body ? null : '');
    (word === null ? sent : held).push({ id: n.id, line, word: word ?? '' });
  }
  return { sent, held, harm };
}
const joined = (lines: readonly KeptLine[]) => lines.map(l => l.line).join(' ');
/** The words a message starts with. '' when none is left. */
export const wordsFrom = (...of: Parameters<typeof linesFrom>): string => joined(linesFrom(...of).sent);
/** The lines the coach is asked about, under the draft. */
export const heldFrom = (...of: Parameters<typeof linesFrom>): KeptLine[] => linesFrom(...of).held;
/** The coach's tap on a held line: it goes behind what stands there, and belongs to this child from then on, as the words of a review do. */
export function withLine(now: Written, child: string, review: string, { id, line }: KeptLine): Written {
  const was = now.form.text.trimEnd(), from = now.from ?? { review, child, text: '' }; return { ...now, from: { ...from, added: [...(from.added ?? []), id] }, form: { ...now.form, mode: 'type', text: was ? `${was} ${line}` : line } };
}
type Read = (user: string, academy: string, batch: string, openFor?: string) => Written;
/** What stands in the form of this class for this child: what was begun for them, however it was opened, else a fresh one. */
export function begun(read: Read, user: string, academy: string, batch: string, child: string): Written { const now = read(user, academy, batch); return now.form.who === child && (busy(now) || now.from?.child === child) ? now : read(user, academy, batch, child); }
/** The form with the words of a review. What the coach wrote, chose or cleared stays; words nobody touched follow the review and give way to those of another review or child. `text` null: not known. */
export function startFrom(now: Written, child: string, review: string, text: string | null): Written {
  const old = now.from, same = old?.review === review && old.child === child, plain = untouched(now); if (text === null || (same && (old.text === text || (!plain && !!old.text))) || (busy(now) && !plain)) return now;
  return text || plain ? { form: { ...emptyForm(child), ...(text && { mode: 'type' as const, text }) }, openedFor: child, ...(text && { from: { review, child, text } }) } : now;
}
/** The form knows its review also when that gave no words, only lines that are kept back: those follow the form, however it is opened later (P454). Words of another review keep theirs. */
export const tied = (now: Written, child: string, review: string): Written => (now.from?.child === child && (now.from.review === review || busy(now)) ? now : { ...now, from: { review, child, text: '' } });
/** Whose kept lines stand with this form: the review it came from, and the one this opening is about. */
export const reviewsOf = (now: Written | null, child: string, review: string | null): string[] => (now && now.form.who ? [...new Set([now.from?.child === now.form.who ? now.from.review : null, now.form.who === child ? review : null])].filter((r): r is string => !!r) : []);
type Held = { id: string; batchId: string; name: string; startsAt: string; endsAt: string; over: boolean; cancelled: boolean };
/** The coach's own classes that wait for a review, and their own reviews, newest first. `team`: groups that another coach of the academy teaches, and since when this one does; null, not known: none waits. */
export function afterClass<C extends Held>(classes: readonly C[], rows: readonly ClassMemoryRow[], team: Team | null, now: Date): { waiting: C[]; reviews: ClassDay[] } {
  return { waiting: team ? waitingReviews(classes.filter(c => !team.theirs.includes(c.batchId) && (!team.joinedAt || Date.parse(c.endsAt) >= Date.parse(team.joinedAt))), rows, now) : [], reviews: classDays(rows.filter(r => r.mine)).filter(d => d.reviewed).reverse() };
}
