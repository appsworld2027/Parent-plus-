// The coach's week as V6 shows it, and what can be done with one class. Pure: no screen, database or clock here.
// V6-R-20 to 22, OD-7. The class actions are decided once, in actionsFor, for every place that offers them.
import { eligibleStudents, localParts, type ClassSession } from '../../classes/model';
import { nextSession } from '../../teaching';
import type { Batch, Enrolment, Student } from '../../roster/model';
import type { Pause } from '../../roster/pauses';
import { childNamesOf, classNameForFamilies, namesIn, type Names } from '../../shared/childNames';
import { classTime, type ClassRun } from '../today/model';
import { DAYS, type Day } from '../week/week';
import type { FactRows } from './picked';

export type ClassRows = {
  timezone: string; batches: Batch[]; sessions: ClassSession[]; students: Student[]; enrolments: Enrolment[]; pauses: Pause[]; runs: ClassRun[];
  /** Classes that already have a confirmed course. */
  courses: string[]; /** By class: the week names its parents were given. */ agreed?: Record<string, string[]>; style: CourseStyle;
  /** What the lesson of each class is chosen from. */ teach: FactRows; /** Groups that another coach of the academy teaches. Left out: not known, which is not "none". */ theirs?: string[];
};
export const COURSE_STYLES = ['playful', 'structured', 'exam'] as const;
export type CourseStyle = (typeof COURSE_STYLES)[number];
export const asStyle = (v: unknown): CourseStyle => (COURSE_STYLES as readonly unknown[]).includes(v) ? v as CourseStyle : 'playful';

export type OneClass = {
  id: string; batchId: string; name: string; /** The name as families may read it: never one with a child in it (V6-R-26). */ toFamilies: string; place: string; day: Day; date: string; /** "4 – 5 PM" (V6-FIX-09: one way of writing hours). */ hours: string;
  students: { id: string; name: string }[]; session: ClassSession; /** Its start time has passed, or the coach started it before that (QA-DEF-15070). */ begun: boolean;
  cancelled: boolean; /** Its planned end has gone by, or the coach ended it. */ over: boolean; /** Started by the coach and not ended. */ running: boolean; startedAt: string | null;
  /** Cancelled or moved, and families have not been told. */ untold: boolean; /** Another coach teaches this group, or it is not known who does: it is never offered by itself (QA-DEF-15085). */ others?: boolean;
};
export type WeekDay = { id: Day; date: string; number: string; classes: OneClass[]; /** The day has gone by and its weekly classes start next week: those are listed, with their date. */ nextWeek: boolean };
export type Week = { days: WeekDay[]; sessions: number; today: Day };

const DAY_MS = 86_400_000;
export const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T12:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
export const dayOf = (date: string): Day => DAYS[(new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7];
export const dateNumber = (date: string) => String(Number(date.slice(8)));

export function classesOf(rows: ClassRows, now: Date): OneClass[] {
  const batches = new Map(rows.batches.filter(b => !b.archived_at).map(b => [b.id, b])), runs = new Map(rows.runs.map(r => [r.session_id, r]));
  const context = { sessions: rows.sessions, batches: rows.batches, students: rows.students, enrolments: rows.enrolments, pauses: rows.pauses };
  const kids = childNamesOf(rows.students), toFamilies = new Map([...batches.values()].map(b => [b.id, classNameForFamilies(b.name, kids)]));
  return rows.sessions.filter(s => batches.has(s.batch_id)).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at) || a.id.localeCompare(b.id)).map(s => {
    const batch = batches.get(s.batch_id)!, date = localParts(s.starts_at, rows.timezone).date, run = runs.get(s.id), cancelled = s.status === 'cancelled';
    return {
      id: s.id, batchId: s.batch_id, name: batch.name, toFamilies: toFamilies.get(batch.id)!, place: ((s.room || batch.room || '').split(',')[0]).trim(), day: dayOf(date), date, hours: classTime(s.starts_at, s.ends_at, rows.timezone),
      students: eligibleStudents(context, s, rows.timezone).map(k => ({ id: k.id, name: k.name })), session: s, cancelled, begun: Date.parse(s.starts_at) <= now.getTime() || (!cancelled && !!run),
      over: !!run?.ended_at || Date.parse(s.ends_at) <= now.getTime(), running: !cancelled && !!run && !run.ended_at, startedAt: run?.started_at ?? null, untold: s.notice_state === 'not_sent', ...((!rows.theirs || rows.theirs.includes(s.batch_id)) && { others: true }),
    };
  });
}
/** `today`: another day than the clock's, to keep the week of a sheet that was opened before midnight. */
export function weekOf(rows: ClassRows, now: Date, today = localParts(now.toISOString(), rows.timezone).date): Week {
  const monday = addDays(today, -DAYS.indexOf(dayOf(today))), all = classesOf(rows, now);
  const on = (date: string) => all.filter(c => c.date === date);
  const days = DAYS.map((id, i): WeekDay => {
    const date = addDays(monday, i), here = on(date), later = !here.length && date < today ? on(addDays(date, 7)) : [];
    return { id, date, number: dateNumber(date), classes: here.length ? here : later, nextWeek: later.length > 0 };
  });
  return { days, today: dayOf(today), sessions: days.filter(d => !d.nextWeek).reduce((n, d) => n + d.classes.filter(c => !c.cancelled).length, 0) };
}
/** The class a teaching screen is about: the one asked for, or the next one when none was. A class that was asked for and is not here is null: another one never opens in its place. */
export function classFor(rows: ClassRows, now: Date, id?: string): OneClass | null {
  const all = classesOf(rows, now), asked = id ? all.find(c => c.id === id) ?? null : undefined;
  if (asked !== undefined) return asked;
  const next = nextSession(all.filter(c => !c.startedAt).map(c => c.session), now);
  return next ? all.find(c => c.id === next.id)! : null;
}

export type ClassAction = 'feedback' | 'broadcast' | 'cancel' | 'move' | 'tell' | 'restore';
/** V6-R-22 in V6's order. `manages`: the owner; the database refuses everyone else a cancel or a move. Once a class has begun there is nobody left to warn. */
export function actionsFor(c: OneClass, manages: boolean): ClassAction[] {
  const tell: ClassAction[] = c.untold && !c.over && !c.begun && manages ? ['tell'] : [];
  if (c.cancelled) return [...tell, 'broadcast', ...(c.over || !manages ? [] : ['restore' as const])];
  const fixed = c.over || c.begun || !!c.startedAt || c.session.attendance_revision > 0; // OD-7
  return [...tell, 'feedback', 'broadcast', ...(fixed || !manages ? [] : ['cancel' as const, 'move' as const])];
}
/** Whose review "Provide feedback" opens (V6.6-CHG-51): this class, or, when it has not begun by the clock or the coach, the last one this group had. null: it had none yet. */
export const reviewedBy = (all: readonly OneClass[], c: OneClass): OneClass | null => (c.begun || c.startedAt || c.over ? c : [...all].reverse().find(x => x.batchId === c.batchId && x.over && !x.cancelled) ?? null);
/** A class can be started from 30 minutes before its time (05-DECISIONS, QA-DEF-14608; the database says the same). */
export const mayStart = (c: Pick<OneClass, 'session'>, now: number): boolean => now >= Date.parse(c.session.starts_at) - 30 * 60_000;
/** Another class of the coach's at that time, or null. */
export function clashAt(all: OneClass[], self: string, startsAt: string, endsAt: string): OneClass | null {
  const a = Date.parse(startsAt), b = Date.parse(endsAt);
  return all.find(c => c.id !== self && !c.cancelled && Date.parse(c.session.starts_at) < b && Date.parse(c.session.ends_at) > a) ?? null;
}
/** What a message for the whole group may not say, and the words to ask the coach about (V6-R-26, V6-R-27). */
export const namesForGroup = (text: string, students: { name: string; archived_at?: string | null }[]): Names => namesIn(text, childNamesOf(students));
/** It may not go as it is, unless the coach answers. Read by the testers' checks (testing/v6/w7). */
export const childNamed = (text: string, students: { name: string; archived_at?: string | null }[]): boolean => { const found = namesForGroup(text, students); return found.certain || found.ask.length > 0; };
