// What Today says, computed from the coach's own rows. Pure: no screen, database, clock or colour here.
import type { ClassKid } from '../../voice/service';
import { courseOf, type FactRows } from '../classes/course';
import type { AboutCoach } from '../coachType';
import type { SavedNote } from '../students/ownerReview';
import type { Team } from './team';
import { localParts, type ClassSession, type Marks } from '../../classes/model';
import { nextSession } from '../../teaching';
import { SHORT_AWAY_DAYS, awayDays, stageOf, type Stage, type StageFacts } from './stage';

export type TodaySession = Pick<ClassSession, 'id' | 'batch_id' | 'starts_at' | 'ends_at' | 'status'> & { /** The place, as the coach wrote it. */ room?: string | null; /** Above 0: attendance was saved for it. */ attendance_revision?: number | null };
export type ClassRun = { session_id: string; started_at: string; ended_at: string | null };
export type DraftItem = { id: string; studentId: string | null; name: string | null; text: string; scope: 'student' | 'batch'; /** false: it must be reviewed, never sent from Today. */ sendable: boolean };
export type DraftRows = { draftId: string; batchId: string; items: DraftItem[]; /** Words of Voice on this phone: the server knows no draft of them. */ here?: true; /** Of those, only lines about harm: never sent, and no reason to hold the others back. */ harm?: true };
/** Under this name the last rows are kept in shell/seen.ts. The check step of Record reads them there without a connection. */
export const todayKey = (academy: string, timezone: string) => `today ${academy} ${timezone}`;
export type TodayRows = {
  timezone: string;
  batches: { id: string; name: string }[];
  sessions: TodaySession[];
  studentCount: number;
  studentNames: string[];
  batchStudents: Record<string, number>;
  /** When the first course was confirmed, or null. */
  courseSince: string | null; /** Whether there is a course could not be read: then nobody is asked to choose one. */ courseUnknown?: boolean;
  runs: ClassRun[];
  drafts: DraftRows[];
  /** Children of the classes that have a waiting draft, so a send goes to the right families. */
  draftKids: Record<string, ClassKid[]>;
  /** Every child of the academy, so no note is sent that names another family's child. */
  everyone: { id: string; name: string; left?: boolean }[];
  lastFeedbackAt: string | null; /** The same for each class. Left out: not known by class. */ feedbackBy?: Record<string, string>;
  /** Attendance marks saved per class date, and how many of them say the child came (present or late). */
  marks: Record<string, number>;
  present: Record<string, number>;
  /** The saved marks themselves, and those that wait on this phone: by class date, then by child. */
  saved?: Record<string, Marks>;
  waiting?: Record<string, Marks>;
  lastSeenAt: string | null; /** The last absence of a week or longer that is over (absence.ts). */ away?: { from: string; until: string } | null;
  /** Questions about timings on the public page since that visit (asked.ts); read for a welcome back only. */ asked?: number;
  /** What the lesson and the idea are chosen from. */ teach: FactRows;
  /** What the coach's own record says about their way of working (V6-R-36). Left out: it could not be read. */ about?: AboutCoach; /** Others work in this academy; asked for its owner only. */ staff?: boolean;
  /** Messages that coaches saved, for the owner to send (V6-R-24). */ forOwner?: SavedNote[];
  /** Which classes an invited coach has, and since when the reader is one. Left out: not asked for, or not known. */ team?: Team; /** Asked for and not known, which is not "nobody else teaches here". */ teamUnknown?: true;
};
export type DayMark = 'done' | 'due' | 'none';
export type Rhythm = { weeks: number; done: number; planned: number; days: DayMark[] };
export type NextClassView = { sessionId: string; batchId: string; batchName: string; startsAt: string; endsAt: string; label: string; students: number; /** A course was confirmed for this class. */ hasCourse: boolean };
export type LiveView = { sessionId: string; batchId: string; batchName: string; startsAt: string; endsAt: string; hours: string; now: string; minutesLeft: number; elapsed: number; students: number; /** There are children in it, and every one is paused. */ allPaused: boolean; marked: number };
export type UpdateView = DraftItem & { draftId: string };
export type TodayView = {
  stage: Stage; facts: StageFacts; next: NextClassView | null; live: LiveView | null; rhythm: Rhythm; courseUnknown: boolean; /** The week of the running or next class in its own month (1 to 4). null: that month is not confirmed, so there is one to look at. */ course: { week: number } | null;
  ended: TodaySession | null; /** It ended in the last two hours. */ lately: boolean; attendanceSaved: boolean;
  /** A class runs or just ended, and it is not known whose it is: it is not offered. */ unsure: boolean;
  /** A class of theirs has taken place since this coach joined. */ hasTaught: boolean;
  updates: UpdateView[]; studentNames: string[]; studentCount: number; tomorrow: boolean;
};

const HOUR = 3_600_000, DAY = 24 * HOUR;
export const ENDED_FOR_MS = 2 * HOUR;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY;
/** 0 is Monday. */
const weekday = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
const weekOf = (date: string) => dayNumber(date) - weekday(date);

function clock(iso: string, timezone: string) {
  const [h, m] = localParts(iso, timezone).time.split(':').map(Number);
  return { hour: String(h % 12 || 12), minute: String(m).padStart(2, '0'), half: h < 12 ? 'AM' : 'PM' };
}
/** "4 – 5 PM", "4:30 – 5:30 PM", "11 AM – 12 PM": the band's way of writing hours. */
export function classTime(startsAt: string, endsAt: string, timezone: string): string {
  const a = clock(startsAt, timezone), b = clock(endsAt, timezone);
  const words = (t: typeof a) => (t.minute === '00' ? t.hour : `${t.hour}:${t.minute}`);
  return `${words(a)}${a.half === b.half ? '' : ` ${a.half}`} – ${words(b)} ${b.half}`;
}
export function classLabel(startsAt: string, endsAt: string, timezone: string): string {
  return `${WEEKDAYS[new Date(`${localParts(startsAt, timezone).date}T00:00:00Z`).getUTCDay()]}, ${classTime(startsAt, endsAt, timezone)}`;
}
/** "2 h 09 m 59 s". `calm`: "2 h 10 m", for someone who asked for less movement; seconds that stand still would be untrue. */
export function countdown(ms: number, calm = false): string {
  const s = Math.max(0, Math.ceil(ms / 1000)), two = (n: number) => String(n).padStart(2, '0'), m = Math.ceil(s / 60);
  if (calm) return `${Math.floor(m / 60)} h ${two(m % 60)} m`;
  return `${Math.floor(s / 3600)} h ${two(Math.floor((s % 3600) / 60))} m ${two(s % 60)} s`;
}

/** The second line of the next-class band. With a course set it never asks for one (V6-FIX-03), nor of someone who may not choose it (`chooses`: the owner). */
export function secondLine(stage: Stage, students: number, hasCourse: boolean, chooses = true, /** Whether there is a course could not be read. */ unknown = false) {
  if (stage < 5 || stage > 7) return null;
  const one = students === 1;
  if (unknown || (!hasCourse && !chooses)) return { key: one ? 'classes.one-student' : 'classes.students', students } as const;
  return { key: hasCourse ? (one ? 'today.one-student-course-confirmed' : 'today.students-students-course-confirmed') : (one ? 'today.one-student-choose-a-course' : 'today.students-students-choose-a-course'), students } as const;
}

/** `seen`: something says the class took place (attendance saved, or run here). Weeks in a row are counted from those only: a date in the timetable is no class taught (QA-DEF-13618). This week's own count takes the coach's
 *  timetable at its word, except for what stood there while they were away. */
function rhythmOf(sessions: TodaySession[], taughtIds: Set<string>, seen: (s: TodaySession) => boolean, missed: (s: TodaySession) => boolean, today: string, now: number, timezone: string): Rhythm {
  const thisWeek = weekOf(today), taughtWeeks = new Set<number>(), days: DayMark[] = Array(7).fill('none');
  let done = 0, planned = 0;
  for (const s of sessions) {
    if (s.status === 'cancelled') continue;
    const date = localParts(s.starts_at, timezone).date, week = weekOf(date), taught = taughtIds.has(s.id) && (seen(s) || !missed(s));
    if (taught && seen(s)) taughtWeeks.add(week);
    if (week !== thisWeek) continue;
    planned++;
    if (taught) { done++; days[weekday(date)] = 'done'; }
    else if (Date.parse(s.ends_at) > now && days[weekday(date)] !== 'done') days[weekday(date)] = 'due';
  }
  // A week that has not had its class yet does not break the run.
  let weeks = 0;
  for (let w = taughtWeeks.has(thisWeek) ? thisWeek : thisWeek - 7; taughtWeeks.has(w); w -= 7) weeks++;
  return { weeks, done, planned, days };
}

/** How many children came: with the marks that wait on this phone, for the coach has dealt with those (QA-DEF-14005). */
const here = (rows: TodayRows, id: string) => (rows.waiting?.[id] ? Object.values({ ...rows.saved?.[id], ...rows.waiting[id] }).filter(m => m === 'present' || m === 'late').length : rows.present[id] ?? 0);
/** The same facts once this class was ended at `at`. */
export const ended = (rows: TodayRows, id: string, at: Date): TodayRows => { const run = rows.runs.find(r => r.session_id === id), start = rows.sessions.find(s => s.id === id)?.starts_at ?? at.toISOString(); return { ...rows, runs: [{ session_id: id, started_at: run?.started_at ?? start, ended_at: run?.ended_at ?? at.toISOString() }, ...rows.runs.filter(r => r !== run)] }; };
/** `reviewed`: the class dates this coach has reviewed. Left out: not known, then a finished class goes with the first feedback, as before V6.6. */
export function buildToday(rows: TodayRows, at: Date, reviewed?: ReadonlySet<string>): TodayView {
  const now = at.getTime(), tz = rows.timezone;
  const names = new Map(rows.batches.map(b => [b.id, b.name]));
  const sessions = rows.sessions.filter(s => names.has(s.batch_id));
  const runs = new Map(rows.runs.map(r => [r.session_id, r]));
  const today = localParts(at.toISOString(), tz).date;
  const students = (batch: string) => rows.batchStudents[batch] ?? 0;

  // For the owner, a class that an invited coach has is that coach's: nobody is asked to mark it or praised for it here (QA-DEF-14014). It still counts as the academy's next class.
  const theirs = new Set(rows.team?.theirs), own = sessions.filter(s => !theirs.has(s.batch_id));
  // Not known who else teaches: a class that runs may be another coach's, so none is offered here, and no note begins in one (P413, B1).
  const unknown = !!rows.teamUnknown, begun = own.find(s => {
    if (s.status === 'cancelled') return false;
    const run = runs.get(s.id);
    if (run?.ended_at) return false;
    // Over at its planned end, also when nobody tapped End class: as Classes says it (V6-GAP-24).
    return (!!run || Date.parse(s.starts_at) <= now) && now < Date.parse(s.ends_at);
  }), running = unknown ? undefined : begun;
  const endOf = (s: TodaySession) => {
    const run = runs.get(s.id);
    return run?.ended_at ? Date.parse(run.ended_at) : Date.parse(s.ends_at);
  };
  const taught = new Set(own.filter(s => s.status !== 'cancelled' && s !== begun && endOf(s) <= now).map(s => s.id));
  const lastEnded = own.filter(s => taught.has(s.id)).reduce((latest, s) => Math.max(latest, endOf(s)), -Infinity);
  const last = own.find(s => taught.has(s.id) && endOf(s) === lastEnded) ?? null, ended = unknown ? null : last;
  const sent = rows.feedbackBy && ended ? rows.feedbackBy[ended.batch_id] : rows.lastFeedbackAt, feedback = sent ? Date.parse(sent) : -Infinity;

  const soon = nextSession(sessions.filter(s => s !== begun && !runs.has(s.id)), at);
  const child = (id?: string) => (id && rows.everyone.find(k => k.id === id && !k.left)?.name) || null;
  const updates: UpdateView[] = [...rows.drafts.flatMap(d => d.items.map(i => ({ ...i, draftId: d.draftId }))),
    ...(rows.forOwner ?? []).map(n => ({ id: n.id, studentId: n.oneChild ? n.kids[0] ?? null : null, name: n.oneChild ? child(n.kids[0]) : null, text: n.text, scope: n.oneChild ? 'student' as const : 'batch' as const, sendable: !n.oneChild || !!child(n.kids[0]), draftId: '' }))];
  const seen = (s: TodaySession) => runs.has(s.id) || (s.attendance_revision ?? 0) > 0 || (rows.marks[s.id] ?? 0) > 0, daysAway = awayDays(rows.lastSeenAt, at, tz);
  // It stood in the timetable while the coach was away, now or the last time.
  const missed = (s: TodaySession) => { const end = Date.parse(s.ends_at); return ((daysAway ?? 0) >= SHORT_AWAY_DAYS && end > Date.parse(rows.lastSeenAt!)) || (!!rows.away && end > Date.parse(rows.away.from) && end <= Date.parse(rows.away.until)); };
  // Someone who was away is welcomed back first, unless something says this class took place (V6-R-19, QA-DEF-13618).
  const lately = now - lastEnded < ENDED_FOR_MS && !!ended && (seen(ended) || !missed(ended)), told = feedback >= lastEnded;
  const facts: StageFacts = {
    signedIn: true,
    setupFinished: rows.batches.length > 0 || rows.studentCount > 0,
    classRunning: !!running,
    // It stays until it is reviewed and the parents were told (V6.6-CHG-44). Told and only not reviewed, it lets messages that wait for approval go first.
    classEnded: lately && (!told || (!!reviewed && !reviewed.has(ended!.id) && updates.length === 0)),
    daysAway,
    updatesWaiting: updates.length,
    hasClasses: rows.batches.length > 0,
    hasStudents: rows.studentCount > 0,
    hasCourse: rows.courseSince !== null || (!!rows.courseUnknown && rows.studentCount > 0), // not known: nobody is asked for one, and nothing says it is set
  };

  let live: LiveView | null = null;
  if (running) {
    const start = Date.parse(runs.get(running.id)?.started_at ?? running.starts_at), end = Date.parse(running.ends_at);
    const half = (iso: string) => { const c = clock(iso, tz); return { t: `${c.hour}:${c.minute}`, h: c.half }; };
    const a = half(running.starts_at), b = half(running.ends_at), n = half(at.toISOString());
    live = {
      sessionId: running.id, batchId: running.batch_id, batchName: names.get(running.batch_id)!, startsAt: running.starts_at, endsAt: running.ends_at,
      hours: `${a.t}${a.h === b.h ? '' : ` ${a.h}`} – ${b.t} ${b.h}`, now: `${n.t} ${n.h}`,
      minutesLeft: Math.max(0, Math.ceil((end - now) / 60_000)), elapsed: Math.min(1, Math.max(0, (now - start) / Math.max(1, end - start))),
      students: students(running.batch_id), allPaused: rows.batchStudents[running.batch_id] === 0, marked: here(rows, running.id),
    };
  }
  // Without a class to come, the class whose course was confirmed last speaks for the academy.
  const about = running?.batch_id ?? soon?.batch_id ?? Object.entries(rows.teach.started ?? {}).sort((a, b) => b[1].localeCompare(a[1]))[0]?.[0], course = about ? courseOf(rows.teach, about, at) : null;
  return {
    stage: stageOf(facts), facts, live, updates, ended, lately, unsure: unknown && (!!begun || (!!last && now - lastEnded < ENDED_FOR_MS)), attendanceSaved: !!ended && (rows.marks[ended.id] ?? 0) > 0,
    next: soon ? { sessionId: soon.id, batchId: soon.batch_id, batchName: names.get(soon.batch_id)!, startsAt: soon.starts_at, endsAt: soon.ends_at, label: classLabel(soon.starts_at, soon.ends_at, tz), students: students(soon.batch_id), hasCourse: !!rows.courseUnknown || courseOf(rows.teach, soon.batch_id, at) !== null } : null,
    tomorrow: !!soon && dayNumber(localParts(soon.starts_at, tz).date) - dayNumber(today) === 1,
    rhythm: rhythmOf(own, taught, seen, missed, today, now, tz),
    courseUnknown: !!rows.courseUnknown,
    course: course?.confirmed ? { week: course.week } : null,
    hasTaught: !!rows.team?.joinedAt && lastEnded > Date.parse(rows.team.joinedAt),
    studentNames: rows.studentNames, studentCount: rows.studentCount,
  };
}
