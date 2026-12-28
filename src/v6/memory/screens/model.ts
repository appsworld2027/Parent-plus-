// What the four memory screens put side by side (V6.6-CHG-37 to 40). Pure. No sentence of 10-V6.6-CHANGES 4.5 is made here: those come from ../rules.
import type { ClassMemoryRow, ClassReviewOut, MyTeachingRow } from '../../../contracts/classReview';
import type { ExpertisePack } from '../../../curriculum/lessons';
import { localParts } from '../../../classes/model';
import { actsOf, lastFive, type ActivityMemory, type ClassDay, type KnownChild, type MemoryNote } from '../rules';

const isMoment = (n: MemoryNote) => n.section === 'class' || n.section === 'student';
export type ActivityRow = Pick<ActivityMemory, 'key' | 'name' | 'classes' | 'worked' | 'not'> & { moments: number };
/** Every activity with something kept, most classes first and of two alike the one taught last, then those of the lesson that wait for their first moment. */
export function activitiesIn(days: readonly ClassDay[], lesson: readonly { key: string; name: string }[]): ActivityRow[] {
  const all = actsOf(days), order = [...new Set([...days].reverse().flatMap(d => d.notes.flatMap(n => (n.activity && isMoment(n) ? [n.activity.key] : []))))], place = (key: string) => (order.indexOf(key) + 1 || order.length + 1), kept = all.sort((a, b) => place(a.key) - place(b.key)), known = new Set(kept.map(a => a.key));
  return [...kept.map(a => ({ key: a.key, name: a.name, classes: a.classes, worked: a.worked, not: a.not, moments: a.notes.filter(isMoment).length })).filter(a => a.moments),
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
const isIn = (e: Enrolled, day: string) => e.starts_on <= day && (!e.ends_on || e.ends_on >= day);
/** The children who are in this class today. */
export const inClass = (batch: string, enrolments: readonly Enrolled[], today: string): ReadonlySet<string> => new Set(enrolments.filter(e => e.batch_id === batch && isIn(e, today)).map(e => e.student_id));
/** The children who are today in one of the coach's last five classes. `live`: the classes that exist now. One that was joined into another is not among them: there, everybody who was in it and is in a class today. */
export function namedIn(days: readonly ClassDay[], children: readonly KnownChild[], enrolments: readonly Enrolled[], live: ReadonlySet<string>, today: string): KnownChild[] {
  const batches = new Set(lastFive(days.filter(d => d.mine)).map(d => d.batch)), now = enrolments.filter(e => live.has(e.batch_id) && isIn(e, today)), here = new Set(now.filter(e => batches.has(e.batch_id)).map(e => e.student_id)), still = new Set(now.map(e => e.student_id));
  for (const e of enrolments) if (batches.has(e.batch_id) && !live.has(e.batch_id) && still.has(e.student_id)) here.add(e.student_id);
  return children.filter(c => !c.left && here.has(c.id));
}

/* ---------- more than one coach ---------- */
export type Reviewed = { coach: string | null; mine: boolean; review: ClassReviewOut };
/** Every review of one class date, the reader's own first. */
export const reviewsOf = (rows: readonly ClassMemoryRow[], session: string): Reviewed[] => rows.filter(r => r.session_id === session && r.review).map(r => ({ coach: r.coach_name, mine: r.mine, review: r.review! })).sort((a, b) => Number(b.mine) - Number(a.mine));
/** The curriculum counts by the reader's own answers alone, or also by those of another coach (an owner reads them): then the words are not "you said" (V6-R-88). `count`: as `covered` gives it. */
export const answeredByReader = (rows: readonly ClassMemoryRow[], at: { course: string; month: number; week: number }, count: number): boolean =>
  new Set(rows.filter(({ mine, review: r }) => mine && r && r.course === at.course && (r.course_month ?? 1) === at.month && r.course_week === at.week && (r.aim === 'yes' || r.aim === 'part')).map(r => r.session_id)).size === count;

/* ---------- classes, course and activity ---------- */
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** By class: its name; two with the same name also get day and time (V6-GAP-25). */
export function classLabels(batches: readonly { id: string; name: string }[], sessions: readonly { batch_id: string; starts_at: string }[], timeZone: string): Record<string, string> {
  const plain = (name: string) => name.trim().toLocaleLowerCase();
  return Object.fromEntries(batches.map(b => {
    const name = b.name.trim(), twin = batches.some(x => x.id !== b.id && plain(x.name) === plain(b.name)), first = twin && sessions.find(s => s.batch_id === b.id); if (!first) return [b.id, name];
    const { date, time } = localParts(first.starts_at, timeZone); return [b.id, `${name} · ${WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()]}, ${time}`];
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
