// What the four memory screens put side by side (V6.6-CHG-37 to 40). Pure. No sentence of 10-V6.6-CHANGES 4.5 is made here: those come from ../rules.
import type { MyTeachingRow } from '../../../contracts/classReview';
import type { ExpertisePack } from '../../../curriculum/lessons';
import { localParts } from '../../../classes/model';
import { actsOf, lastFive, type ActivityMemory, type ClassDay, type KnownChild, type MemoryNote } from '../rules';

export type DayMoments = { day: ClassDay; notes: MemoryNote[] };
const isMoment = (n: MemoryNote) => n.section === 'class' || n.section === 'student';
/** What was kept about the class and its children, newest class first. `activity`: only inside that one. */
export const momentsOf = (days: readonly ClassDay[], activity?: string): DayMoments[] =>
  [...days].reverse().map(day => ({ day, notes: day.notes.filter(n => isMoment(n) && (activity === undefined || n.activity?.key === activity)) })).filter(m => m.notes.length);

export type ActivityRow = Pick<ActivityMemory, 'key' | 'name' | 'classes' | 'worked' | 'not'> & { moments: number };
/** Every activity with something kept, most classes first and of two alike the one taught last, then those of the lesson that wait for their first moment. */
export function activitiesIn(days: readonly ClassDay[], lesson: readonly { key: string; name: string }[]): ActivityRow[] {
  const all = actsOf(days), order = [...new Set(momentsOf(days).flatMap(m => m.notes.flatMap(n => (n.activity ? [n.activity.key] : []))))], place = (key: string) => (order.indexOf(key) + 1 || order.length + 1), kept = all.sort((a, b) => place(a.key) - place(b.key)), known = new Set(kept.map(a => a.key));
  return [...kept.map(a => ({ key: a.key, name: a.name, classes: a.classes, worked: a.worked, not: a.not, moments: a.notes.filter(isMoment).length })),
    ...lesson.filter(a => !known.has(a.key)).map(({ key, name }) => ({ key, name, classes: 0, worked: 0, not: 0, moments: 0 }))].sort((a, b) => b.classes - a.classes);
}
/** The lines about children, each child once. */
export function byChild(day: ClassDay): { id: string; name: string; notes: MemoryNote[] }[] {
  const all = new Map<string, { id: string; name: string; notes: MemoryNote[] }>();
  for (const n of day.notes) if (n.section === 'student' && n.student) { const had = all.get(n.student); if (had) had.notes.push(n); else all.set(n.student, { id: n.student, name: n.studentName ?? '', notes: [n] }); }
  return [...all.values()];
}

/* ---------- my teaching ---------- */
/** Only what the coach wrote: an owner also reads the class lines of a staff coach, and those say nothing about the owner's teaching. */
export const taughtBy = (days: readonly ClassDay[]): ClassDay[] => days.filter(d => d.mine).map(d => ({ ...d, notes: d.notes.filter(n => n.mine) })).filter(d => d.notes.length || d.reviewed);
export type Reflection = { id: string; body: string; at: string; session: string | null; batch: string | null; capture: string | null };
/** Newest first: those of a class, and those written without one, which only `my_teaching` knows. */
export function reflectionsOf(days: readonly ClassDay[], all: readonly MyTeachingRow[]): Reflection[] {
  const ofClasses = days.flatMap(d => d.notes.filter(n => n.section === 'you' && n.mine).map((n): Reflection => ({ id: n.id, body: n.body, at: d.startsAt, session: d.session, batch: d.batch, capture: n.capture })));
  return [...ofClasses, ...all.filter(r => !r.session_id).map((r): Reflection => ({ id: r.id, body: r.body, at: r.at, session: null, batch: null, capture: r.capture }))].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
type Enrolled = { student_id: string; batch_id: string; starts_on: string; ends_on: string | null };
/** The children who are today in one of the coach's last five classes. `today`: "2026-12-21", the academy's day. */
export function namedIn(days: readonly ClassDay[], children: readonly KnownChild[], enrolments: readonly Enrolled[], today: string): KnownChild[] {
  const batches = new Set(lastFive(days.filter(d => d.mine)).map(d => d.batch)), here = new Set(enrolments.filter(e => batches.has(e.batch_id) && e.starts_on <= today && (!e.ends_on || e.ends_on >= today)).map(e => e.student_id));
  return children.filter(c => !c.left && here.has(c.id));
}

/* ---------- classes, course and activity ---------- */
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** By class: its name; two with the same name also get day and time (V6-GAP-25). `line` puts the three together. */
export function classLabels(batches: readonly { id: string; name: string }[], sessions: readonly { batch_id: string; starts_at: string }[], timeZone: string, line: (name: string, day: string, time: string) => string): Record<string, string> {
  const plain = (name: string) => name.trim().toLocaleLowerCase();
  return Object.fromEntries(batches.map(b => {
    const name = b.name.trim(), twin = batches.some(x => x.id !== b.id && plain(x.name) === plain(b.name)), first = twin && sessions.find(s => s.batch_id === b.id); if (!first) return [b.id, name];
    const { date, time } = localParts(first.starts_at, timeZone); return [b.id, line(name, WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()], time)];
  }));
}
/** The four weeks a class is in, and which month that is, as a review is saved with it. `now`: courseOf(...), null while no course was approved. */
export function courseNow(now: { week: number; block: number; confirmed: boolean } | null, agreed: readonly string[], offered: readonly string[]): { month: number; weeks: string[] } {
  return { month: (now?.block ?? 0) + 1, weeks: [...(now?.confirmed && agreed.length ? agreed : offered)] };
}
const libraryKey = (key: string) => /^lib:([a-z_]+):([a-z0-9-]+):\d+$/.exec(key);
export const courseOfActivity = (key: string): string | null => libraryKey(key)?.[1] ?? null;
/** What an activity of the library builds: the words of its whole lesson, at most three. No skill is invented for a stage (V6-GAP-23). */
export function fromLibrary(key: string, pack: Pick<ExpertisePack, 'code' | 'sessionTemplates'> | null | undefined): string[] {
  const at = libraryKey(key); if (!at || !pack || pack.code !== at[1]) return [];
  return (pack.sessionTemplates.find(t => t.id === at[2])?.observe ?? []).slice(0, 3).map(w => w.charAt(0).toUpperCase() + w.slice(1));
}
