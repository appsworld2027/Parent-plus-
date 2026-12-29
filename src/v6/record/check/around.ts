// What a recording belongs to before the coach says anything (10-V6.6-CHANGES 4.1; V6-R-86), who is offered first (V6-GAP-29), and what the parents answered. Pure; around the hook in useAround.ts.
import type { ClassMemoryRow, MediaAgreementRow } from '../../../contracts/classReview';
import { localParts, type Marks } from '../../../classes/model';
import { waitingReviews } from '../../memory/rules';
import { asStyle, type ClassRows } from '../../classes/model';
import type { TodayRows } from '../../today/model';
import type { Agreement, Around } from './types';

type OneOf = { id: string; cancelled: boolean; begun: boolean; over: boolean; others?: boolean; session: { starts_at: string; ends_at: string } };
/** What may be offered without being asked for: never a cancelled class, nor one another coach teaches or may teach, also when that coach starts it early (QA-DEF-15085). */
const offered = (c: OneOf) => !c.cancelled && c.begun && !c.others;
/** The class running now, else the one just finished today: known without the memory. */
export function atOnce<C extends OneOf>(classes: readonly C[], now: Date, timezone: string): C | null {
  const begun = classes.filter(offered), last = (at: (c: C) => string, of: C[]) => of.sort((a, b) => Date.parse(at(b)) - Date.parse(at(a)))[0];
  return last(c => c.session.starts_at, begun.filter(c => !c.over)) ?? last(c => c.session.ends_at, begun.filter(c => c.over && localParts(c.session.ends_at, timezone).date === localParts(now.toISOString(), timezone).date)) ?? null;
}
/** That one, else the last one without a review, else the newest of the last seven days. */
export function defaultClass<C extends OneOf>(classes: readonly C[], rows: readonly ClassMemoryRow[], now: Date, timezone: string): C | null {
  const ended = classes.filter(c => offered(c) && c.over).sort((a, b) => Date.parse(b.session.ends_at) - Date.parse(a.session.ends_at));
  const open = waitingReviews(ended.map(c => ({ ...c, endsAt: c.session.ends_at })), rows, now)[0]?.id;
  return atOnce(classes, now, timezone) ?? ended.find(c => c.id === open) ?? ended.find(c => now.getTime() - Date.parse(c.session.ends_at) <= 7 * 86_400_000) ?? null;
}
/** undefined: not said, so the class is found; null: there is none, and it stays so when an unfinished recording is taken up again. */
export const askedClass = (ask: { class?: { sessionId: string; batchId: string } | null }): string | null | undefined => (ask.class === null ? null : ask.class?.sessionId);
/** Those who were there, or came late, stand first. */
export function inOrder<K extends { id: string }>(kids: readonly K[], marks: Marks): K[] { const there = (k: K) => marks[k.id] === 'present' || marks[k.id] === 'late'; return [...kids.filter(there), ...kids.filter(k => !there(k))]; }
/** What the coach has done on the page so far, asked when an answer comes in behind it. */
export type Held = { touched: boolean; activity?: string; skills?: readonly string[] };
/** The same class, read again: no chip moves under a finger, who is new stands last, and what was tapped stays there to be seen. */
export function steady(before: Around | null, next: Around, held?: Pick<Held, 'activity' | 'skills'>): Around {
  if (!before || before.unread || before.class?.sessionId !== next.class?.sessionId) return next;
  const kids = new Map(next.kids.map(k => [k.id, k])), was = new Set(before.kids.map(k => k.id)), act = !!held?.activity && !next.activities.some(a => a.key === held.activity) && before.activities.find(a => a.key === held.activity), skills = before.skills.filter(s => held?.skills?.includes(s) && !next.skills.includes(s));
  return { ...next, kids: [...before.kids.flatMap(k => kids.get(k.id) ?? []), ...next.kids.filter(k => !was.has(k.id))], activities: act ? [...next.activities, act] : next.activities, skills: skills.length ? [...next.skills, ...skills] : next.skills };
}
/** `rows` null: the answers could not be read, which is no yes. */
export const agreementOf = (rows: readonly MediaAgreementRow[] | null, mode: 'photo' | 'video', student: string): Agreement => { if (!rows) return 'unknown'; const r = rows.find(x => x.student_id === student); return r && (mode === 'photo' ? r.photos : r.videos) ? 'yes' : 'no'; };
/** What Home read is enough for a class, its children and its lesson when the classes cannot be read (15037). Breaks of a child are not in it, so a child on a break is offered too. */
export function fromToday({ timezone, batches, sessions, runs, everyone, teach, team }: Pick<TodayRows, 'timezone' | 'batches' | 'sessions' | 'runs' | 'everyone' | 'teach' | 'team'>): ClassRows {
  const ages = new Map(teach.students.map(s => [s.id, s.age_years ?? null]));
  return { timezone, batches: batches.map(b => ({ ...b, room: '', monthly_fee_paise: 0, archived_at: null })), sessions: sessions as ClassRows['sessions'], students: everyone.map(k => ({ id: k.id, name: k.name, age_years: ages.get(k.id) ?? null, archived_at: k.left ? 'left' : null })), enrolments: teach.enrolments as ClassRows['enrolments'], pauses: [], runs, courses: [], style: asStyle(teach.style), teach, ...(team && { theirs: team.admin ? batches.map(b => b.id) : team.theirs }) };
}
