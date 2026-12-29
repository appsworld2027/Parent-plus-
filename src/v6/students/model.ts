// Children, their classes, and the words a coach's choices become. Pure: no screen, database or sentence here (words come in through `t`).
import type { Library } from '../../library';
import { v6Date } from '../../ui/v6/dates';
import { localParts, type ClassSession } from '../../classes/model';
import type { Roster, Student } from '../../roster/model';
import { isPausedOn } from '../../roster/pauses';
import type { ClassRun } from '../today/model';

export type Child = { id: string; name: string; classes: { id: string; name: string }[] };
export type Session = Pick<ClassSession, 'id' | 'batch_id' | 'starts_at' | 'ends_at' | 'status'>;
type Say = Library['text'];

const NAMES = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
/** Lists are read by name: "Child 2" before "Child 10". The server's own order is by a random id. Two children with one name stand in the order they were added, as `tellApart` numbers them (QA-DEF-14004). */
const byName = (a: Pick<Student, 'id' | 'name' | 'created_at'>, b: Pick<Student, 'id' | 'name' | 'created_at'>) => NAMES.compare(a.name.trim(), b.name.trim()) || (a.created_at ?? '').localeCompare(b.created_at ?? '') || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
/** Everyone on the list, in name order. A class that was archived or has ended for the child is not theirs any more. */
export function childrenOf(roster: Roster, today: string): Child[] {
  const live = new Map(roster.batches.filter(b => !b.archived_at).map(b => [b.id, b.name]));
  return roster.students.filter(s => !s.archived_at).sort(byName).map(s => ({
    id: s.id, name: s.name,
    classes: [...new Set(roster.enrolments.filter(e => e.student_id === s.id && live.has(e.batch_id) && (!e.ends_on || e.ends_on >= today)).map(e => e.batch_id))].map(id => ({ id, name: live.get(id)! })),
  }));
}
/** Children a message about `batch` can go to today, in name order: the server refuses one who has not started or has left, and one who is paused in it is not in class. `withPaused`: also those, marked, for
 *  notes that are already written: a note about a paused child stays theirs, and a whole-class note leaves them out (approveVoiceDraft). */
export function inClassToday(roster: Roster, batch: string, today: string, withPaused = false): { id: string; name: string; paused?: boolean }[] {
  const here = roster.enrolments.filter(e => e.batch_id === batch && e.starts_on <= today && (!e.ends_on || e.ends_on >= today)), ids = new Set(here.map(e => e.student_id));
  const paused = new Set(here.filter(e => isPausedOn(roster.pauses, e.id, today)).map(e => e.student_id));
  return roster.students.filter(s => !s.archived_at && ids.has(s.id) && (withPaused || !paused.has(s.id))).sort(byName).map(s => ({ id: s.id, name: s.name, ...(paused.has(s.id) ? { paused: true } : {}) }));
}

export const NAME_MAX = 100;
/** One name per line; numbers and bullets from a pasted list are dropped. Two equal lines are two children (V6-R-25). */
export const namesFrom = (text: string): string[] => text.split(/\r?\n/).map(l => l.replace(/^\s*(?:\d+\s*[.)-]|[-•*])\s*/u, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
const same = (a: string) => a.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase();
/** The first name that is there twice: inside the new names, or already on the list. */
export function repeated(names: string[], already: string[]): string | null {
  const seen = new Set(already.map(same));
  for (const n of names) { if (seen.has(same(n))) return n; seen.add(same(n)); }
  return null;
}

/** The name to show for each child. Two with the same name are told apart by something that is theirs: the age, else their classes, else the day they were added (V6-R-25). Never by a place in
 *  the list: that moves when a child is added, renamed or leaves, and a private note would go to the other family. Children added on one day also get a number, in the order they were added.
 *  Give everyone on the list, so a child reads the same on every screen. Only for the coach's eyes: a message to a parent keeps the plain name. */
export function tellApart(list: Pick<Roster, 'students' | 'enrolments' | 'batches'>, at: { today: string; timezone: string }, t: Say): (id: string) => string {
  const groups = new Map<string, Student[]>(), shown = new Map<string, string>();
  for (const k of list.students) groups.set(same(k.name), [...(groups.get(same(k.name)) ?? []), k]);
  const day = (k: Student) => v6Date(k.created_at, { timeZone: at.timezone, weekday: false });
  for (const everyone of groups.values()) {
    const group = everyone.filter(k => !k.archived_at); if (group.length < 2) continue;
    const classes = new Map(childrenOf({ ...list, contacts: [], students: group }, at.today).map(c => [c.id, c.classes.map(x => x.name).sort().join(', ')]));
    const only = <T,>(of: (k: Student) => T, k: Student) => !!of(k) && group.filter(o => of(o) === of(k)).length === 1;
    for (const k of group) {
      const name = k.name.trim(), added = day(k);
      if (only(o => o.age_years ? String(o.age_years) : '', k)) { shown.set(k.id, t('students.same-name-age', { name, age: k.age_years! })); continue; }
      if (only(o => classes.get(o.id), k)) { shown.set(k.id, `${name}, ${classes.get(k.id)}`); continue; }
      // Those who left still count: the ones who stay keep their number.
      const sameDay = everyone.filter(o => day(o) === added).sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? '') || a.id.localeCompare(b.id)), number = sameDay.findIndex(o => o.id === k.id) + 1;
      shown.set(k.id, !added ? t('students.same-name-number', { name, number }) : sameDay.length === 1 ? t('students.same-name-added', { name, date: added }) : t('students.same-name-added-number', { name, date: added, number }));
    }
  }
  return id => shown.get(id) ?? list.students.find(k => k.id === id)?.name ?? '';
}

/** There are classes, and all are another coach's: Feedback says so, and offers none. */
export const onlyTheirs = (roster: Pick<Roster, 'batches'>, theirs: string[] | undefined) => { const live = roster.batches.filter(b => !b.archived_at); return !!theirs && live.length > 0 && live.every(b => theirs.includes(b.id)); };
/** Which class the feedback is about: the one asked for, else the one running or started last, else the first. A class the coach started early has begun.
 *  `theirs`: groups another coach teaches. Without a class or a child named they are never chosen, also not for a coach without a group of their own (QA-DEF-15085, 15089). undefined: not known, so none is chosen by itself but the only class of a child. */
export function classFor(roster: Roster, sessions: Session[], now: number, ask: { session?: string; batch?: string; student?: string }, today: string, runs: ClassRun[], theirs: string[] | undefined): { batch: { id: string; name: string }; session: Session | null } | null {
  const live = roster.batches.filter(b => !b.archived_at), named = (id?: string) => live.find(b => b.id === id);
  const run = new Map(runs.map(r => [r.session_id, r])), begun = (s: Session) => Date.parse(run.get(s.id)?.started_at ?? s.starts_at);
  // Past its planned end a class left open is only one that began, so it never takes over from a later one.
  const running = (s: Session) => { const r = run.get(s.id); return !!r && !r.ended_at && now < Date.parse(s.ends_at); };
  const started = sessions.filter(s => s.status !== 'cancelled' && named(s.batch_id) && begun(s) <= now).sort((a, b) => Number(running(b)) - Number(running(a)) || begun(b) - begun(a));
  const asked = ask.session ? sessions.find(s => s.id === ask.session && named(s.batch_id)) : undefined;
  if (asked) return { batch: named(asked.batch_id)!, session: asked };
  const one = (id: string) => ({ batch: named(id)!, session: started.find(s => s.batch_id === id) ?? null });
  if (named(ask.batch)) return one(ask.batch!);
  const own = (all: typeof live) => { if (!theirs) return ask.student && all.length === 1 ? all : []; const mine = all.filter(b => !theirs.includes(b.id)); return mine.length ? mine : all; };
  if (ask.student) {
    const its = own(live.filter(b => inClassToday(roster, b.id, today).some(k => k.id === ask.student))).map(b => b.id);
    const last = started.find(s => its.includes(s.batch_id));
    return last ? { batch: named(last.batch_id)!, session: last } : its[0] ? one(its[0]) : null;
  }
  const mine = theirs ? live.filter(b => !theirs.includes(b.id)) : [], last = started.find(s => mine.some(b => b.id === s.batch_id)); if (last) return { batch: named(last.batch_id)!, session: last };
  const first = mine.find(b => inClassToday(roster, b.id, today).length) ?? mine[0];
  return first ? { batch: { id: first.id, name: first.name }, session: null } : null;
}

// ---------- the feedback form ----------
export type Mode = 'quick' | 'voice' | 'type';
export type Form = {
  mode: Mode; /** '' is the whole group. */ who: string; skills: string[]; conf: string; eff: string;
  /** undefined: not touched yet. */ topic?: string; next?: string; home?: string; milestone: string; text: string;
};
export const emptyForm = (who = ''): Form => ({ mode: 'quick', who, skills: [], conf: '', eff: '', milestone: '', text: '' });
export type Suggested = { topic: string; home: string; /** The course's next step for what the coach saw. '' or left out: V6's own, about the topic. */ next?: string; /** Shown as a grey example only; never part of the message. */ milestone?: string };
/** What the four fields hold now, which is what goes into the message. A topic and a next step are there only once the coach took or wrote them (V6.6-CHG-52): nobody else knows what was done in class. */
export const fieldsOf = (form: Form, suggested: Pick<Suggested, 'home'>) => ({ topic: form.topic ?? '', milestone: form.milestone, next: form.next ?? '', home: form.home ?? suggested.home });
/** The topic and the next step that stand in grey in their empty fields. A tap takes them. */
export function offersOf(form: Form, suggested: Suggested, t: Say): { topic: string; next: string } {
  const topic = (form.topic ?? suggested.topic).trim();
  return { topic: suggested.topic, next: ((form.topic === undefined || topic === suggested.topic.trim()) && suggested.next) || (topic ? t('feedback.practise-topic', { topic: topic.toLowerCase() }) : '') };
}
const bare = (s: string) => s.replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, '');
const wordy = (s: string) => /[\p{L}\p{N}]/u.test(s.replace(/\p{Default_Ignorable_Code_Point}/gu, ''));
/** V6-R-27: space, the first capital and the last full stop. No word is added, removed or changed. */
export function tidy(text: string): string {
  const s = text.replace(/[^\S\n]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!wordy(s)) return '';
  const up = s[0].toLocaleUpperCase() + s.slice(1);
  return /[\p{L}\p{N}]$/u.test(up) ? `${up}.` : up;
}
/** The exact message, or null when there is nothing in it. A part the coach left empty is left out: nothing is made up for it (V6-R-27). */
export function compose(form: Form, suggested: Suggested, child: string | null, t: Say): { text: string; starts: string[]; /** Its sentences that are the app's own suggestion, word for word (QA-DEF-15020). */ own: string[] } | null {
  if (form.mode === 'type') { const text = tidy(form.text); return text ? { text, starts: [], own: [] } : null; }
  const f = fieldsOf(form, suggested), topic = bare(f.topic), next = bare(f.next), milestone = bare(f.milestone), home = f.home.replace(/\s+/g, ' ').trim(), out: string[] = [], own: string[] = [];
  if (wordy(topic)) out.push(child ? t('feedback.say-child-topic', { student: child, topic: topic.toLowerCase() }) : t('feedback.say-group-topic', { topic: topic.toLowerCase() }));
  if (form.skills.length) out.push(t('feedback.say-skills', { skills: form.skills.join(', ').toLowerCase() }));
  const confidence = form.conf.toLowerCase(), effort = form.eff.toLowerCase();
  if (confidence) out.push(t('feedback.say-confidence', { confidence })); if (effort) out.push(t('feedback.say-effort', { effort }));
  if (wordy(milestone)) out.push(t('feedback.say-milestone', { milestone }));
  if (wordy(next)) { const said = t('feedback.say-next', { next }); out.push(said); if (next === bare(offersOf(form, suggested, t).next)) own.push(said); }
  if (wordy(home)) { const said = t('feedback.say-home', { home }); out.push(said); if (home === suggested.home.replace(/\s+/g, ' ').trim()) own.push(said); }
  return out.length ? { text: out.join(' '), starts: [milestone, next, home].filter(wordy), own } : null;
}

/** An unclear name: the children who share a first name said in the sentence, or everyone when no name is known (V6-R-27, V6-ACT-48). */
export function whichOf(text: string, kids: { id: string; name: string }[]): { name: string | null; kids: { id: string; name: string }[] } {
  const given = (n: string) => n.trim().split(/\s+/)[0] ?? '';
  const said = (n: string) => !!n && new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{M}\\p{N}])`, 'iu').test(text);
  for (const k of kids) { const same = kids.filter(x => given(x.name).toLowerCase() === given(k.name).toLowerCase()); if (same.length > 1 && said(given(k.name))) return { name: given(k.name), kids: same }; }
  return { name: null, kids };
}

/** Lately noted in a message: what Feedback does not offer again at once (past.ts). */
export type SeenFact = { skills: string[]; milestone: string; at: string };
/** Classes that got feedback this week (Monday first). Feedback is about the last class held before it was sent, so the evening and the next morning are one class (QA-DEF-14204); without a timetable one class on one day counts once. */
export function classesThisWeek(rows: { batch_id: string; recorded_at: string | null }[], now: Date, timezone: string, sessions: readonly Pick<Session, 'id' | 'batch_id' | 'starts_at' | 'status'>[] = []): number {
  const about = (r: { batch_id: string; recorded_at: string | null }) => sessions.filter(s => s.batch_id === r.batch_id && s.status !== 'cancelled' && Date.parse(s.starts_at) <= Date.parse(r.recorded_at!)).reduce<{ id: string; at: number } | null>((last, s) => (last && last.at >= Date.parse(s.starts_at) ? last : { id: s.id, at: Date.parse(s.starts_at) }), null)?.id;
  const day = (iso: string) => localParts(iso, timezone).date, num = (d: string) => Date.parse(`${d}T00:00:00Z`) / 86_400_000;
  const today = num(day(now.toISOString())), monday = today - (new Date(today * 86_400_000).getUTCDay() + 6) % 7;
  return new Set(rows.filter(r => r.recorded_at && num(day(r.recorded_at)) >= monday).map(r => about(r) ?? `${r.batch_id} ${day(r.recorded_at!)}`)).size;
}
