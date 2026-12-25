import type { Batch, Enrolment, Student } from '../roster/model';
import { isPausedOn, type Pause } from '../roster/pauses';

export const MARKS = ['present', 'late', 'absent', 'excused'] as const;
export type Mark = (typeof MARKS)[number];
const LABELS: Record<Mark, string> = { present: 'Present', late: 'Late', absent: 'Absent', excused: 'Excused' };
export const markLabel = (mark: Mark) => LABELS[mark];
export function markCounts(marks: Record<string, string>): Record<Mark, number> {
  const counts = { present: 0, late: 0, absent: 0, excused: 0 };
  for (const value of Object.values(marks)) if (value in counts) counts[value as Mark]++;
  return counts;
}
export type Marks = Record<string, Mark>;
export type ClassSession = { id: string; batch_id: string; starts_at: string; ends_at: string; room: string;
  status: 'scheduled' | 'completed' | 'cancelled'; attendance_revision: number; instructor?: string | null; cancel_reason?: string | null; notice_state?: 'none' | 'not_sent' | 'sent'; /** Families have read that it is cancelled, and nothing since (202612251600). */ cancel_told?: boolean };
export type ClassDraft = { id: string; batch: string; startDate: string; startTime: string; endDate: string; endTime: string;
  room: string; status: ClassSession['status']; instructor?: string };
export type ClassContext = { sessions: ClassSession[]; batches: Batch[]; students: Student[]; enrolments: Enrolment[]; pauses?: Pause[] };
export type AttendanceDraft = { version: 1; owner: string; academy: string; session: string; fingerprint: string;
  revision: number; marks: Marks; savedAt: string };

// One formatter per time zone: building an Intl.DateTimeFormat is far slower than using one (V4+ W2.15 perf gate).
// An invalid zone throws in the constructor, before anything is cached.
const formatters = new Map<string, Intl.DateTimeFormat>();
function formatterFor(timezone: string): Intl.DateTimeFormat {
  let f = formatters.get(timezone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    formatters.set(timezone, f);
  }
  return f;
}

// Screens ask for the same few classes again and again, so the last answers are kept: a moment in a zone never changes. Each caller gets its own copy.
const answers = new Map<string, { date: string; time: string }>();
export function localParts(iso: string, timezone: string) {
  const key = `${timezone}|${iso}`, known = answers.get(key);
  if (known) return { ...known };
  const parts = formatterFor(timezone).formatToParts(new Date(iso));
  const get = (type: string) => parts.find(p => p.type === type)!.value;
  const answer = { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` };
  if (answers.size >= 2000) answers.clear();
  answers.set(key, answer);
  return { ...answer };
}

// Native Date parsing uses the phone timezone. Explicitly resolve academy wall
// time instead, rejecting DST gaps and ambiguous repeated times rather than guessing.
export function wallTime(date: string, time: string, timezone: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Enter dates as YYYY-MM-DD and times as HH:MM.');
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const naive = Date.UTC(year, month - 1, day, hour, minute);
  if (year < 2000 || year > 2100 || new Date(naive).toISOString().slice(0, 10) !== date) throw new Error('Enter a valid date between 2000 and 2100.');
  const offsets = new Set<number>();
  for (let hours = -36; hours <= 36; hours += 6) {
    const instant = naive + hours * 3_600_000;
    const local = localParts(new Date(instant).toISOString(), timezone);
    offsets.add(Date.parse(`${local.date}T${local.time}:00Z`) - instant);
  }
  const candidates = [...offsets].map(offset => new Date(naive - offset).toISOString()).filter(iso => {
    const local = localParts(iso, timezone); return local.date === date && local.time === time;
  });
  if (candidates.length !== 1) throw new Error(candidates.length ? 'This time repeats during a clock change. Choose another time.' : 'This time is skipped during a clock change. Choose another time.');
  return candidates[0];
}
export function dayRange(date: string, timezone: string) {
  const start = wallTime(date, '00:00', timezone);
  const next = new Date(Date.parse(`${date}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  return { start, end: wallTime(next, '00:00', timezone) };
}
export function classValues(draft: ClassDraft, timezone: string) {
  if (!draft.batch) throw new Error('Choose a batch.');
  if (draft.room.trim().length > 100) throw new Error('Use up to 100 characters for the location.');
  const starts = wallTime(draft.startDate, draft.startTime, timezone);
  const ends = wallTime(draft.endDate, draft.endTime, timezone);
  if (Date.parse(ends) <= Date.parse(starts)) throw new Error('Class end must be after its start.');
  return { starts, ends };
}
export function fingerprint(session: ClassSession) { return [session.batch_id, new Date(session.starts_at).toISOString(), new Date(session.ends_at).toISOString(), session.status].join('|'); }
export function eligibleStudents(context: ClassContext, session: ClassSession, timezone: string) {
  const date = localParts(session.starts_at, timezone).date;
  const ids = new Set(context.enrolments.filter(e => e.batch_id === session.batch_id && e.starts_on <= date && (!e.ends_on || e.ends_on >= date) && !isPausedOn(context.pauses, e.id, date)).map(e => e.student_id));
  return context.students.filter(s => !s.archived_at && ids.has(s.id));
}
export function sameMarks(local: Marks, saved: Marks) {
  return Object.keys(local).length > 0 && Object.entries(local).every(([id, mark]) => saved[id] === mark);
}

// Reconciliation must compare the complete current roster, not merely a matching
// subset: a newly enrolled child otherwise could be mistaken for a finished save.
export function completeMarks(marks: Marks, context: ClassContext, session: ClassSession, timezone: string) {
  const students = eligibleStudents(context, session, timezone);
  return students.length > 0 && students.length <= 500 && Object.keys(marks).length === students.length
    && students.every(student => (MARKS as readonly string[]).includes(marks[student.id]));
}
