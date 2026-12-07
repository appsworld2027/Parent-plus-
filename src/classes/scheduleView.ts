import type { Batch } from '../roster/model';
import type { ClassSession } from './model';
import { localParts } from './model';

// Pure view rules for the V3 Schedule screen (date strip, status chips, weekly rhythm, missing attendance).
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const add = (date: string, days: number) => new Date(Date.parse(`${date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

export function dayLabel(date: string) {
  const d = new Date(`${date}T12:00:00Z`);
  return `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}
export function dateStrip(today: string, selected: string, count = 14) {
  let start = add(today, -2);
  // A day outside the window (picked with "Jump to a date") is kept visible and selected.
  if (selected < start) start = selected; else if (selected > add(start, count - 1)) start = add(selected, -(count - 1));
  return Array.from({ length: count }, (_, i) => { const date = add(start, i); return { date, label: dayLabel(date), selected: date === selected }; });
}
// QA-DEF-2601 (S-17 Given): attendance opens on the class's local day; today's and past classes are open, later days are not.
export const ATTENDANCE_NOT_YET = 'Attendance opens on the class day.';
export function attendanceOpen(session: Pick<ClassSession, 'starts_at'>, nowIso: string, timezone: string): boolean {
  return localParts(session.starts_at, timezone).date <= localParts(nowIso, timezone).date;
}
export function classChip(session: ClassSession, nowIso: string = new Date().toISOString()): { label: string; tone: 'plain' | 'good' | 'bad' } {
  if (session.status === 'cancelled') return { label: 'Cancelled', tone: 'bad' };
  // Completed only once the class has ended (QA-DEF-2601); saved attendance on a class still to finish stays Scheduled.
  if (session.attendance_revision > 0) return Date.parse(session.ends_at) <= Date.parse(nowIso) ? { label: 'Completed', tone: 'good' } : { label: 'Scheduled', tone: 'plain' };
  // Marked completed by hand with nothing recorded: say so, matching the Missing attendance list.
  if (session.status === 'completed') return { label: 'Not marked', tone: 'bad' };
  return { label: 'Scheduled', tone: 'plain' };
}
export function classSubtitle(session: ClassSession, timezone: string, children: number) {
  const start = localParts(session.starts_at, timezone), end = localParts(session.ends_at, timezone);
  return `${start.time}–${end.time} · ${session.room || 'Location not set'} · ${children} ${children === 1 ? 'child' : 'children'}`;
}
// The overview read is capped; when the cap is hit, later classes may be missing from the list.
export const OVERVIEW_CAP = 500;
export function weeklyRhythm(batches: Pick<Batch, 'id' | 'name' | 'archived_at'>[], sessions: ClassSession[], nowIso: string, timezone: string, truncated = false) {
  const now = Date.parse(nowIso);
  return batches.filter(batch => !batch.archived_at).map(batch => {
    const next = sessions.filter(row => row.batch_id === batch.id && row.status === 'scheduled' && Date.parse(row.starts_at) >= now)
      .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))[0];
    if (!next) return { batch: batch.id, name: batch.name, next: truncated ? `Next class not shown (only the first ${OVERVIEW_CAP} classes were loaded)` : 'No upcoming class', date: null as string | null };
    const local = localParts(next.starts_at, timezone);
    return { batch: batch.id, name: batch.name, next: `Next: ${dayLabel(local.date)} ${local.time}`, date: local.date as string | null };
  });
}
export function missingAttendance(sessions: ClassSession[], nowIso: string, timezone: string) {
  const now = Date.parse(nowIso);
  // Decision (DECISIONS_LOG, Schedule V3): a class that already ended today is missing too, not only earlier days.
  return sessions.filter(row => row.status !== 'cancelled' && row.attendance_revision === 0 && Date.parse(row.ends_at) <= now)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
}
