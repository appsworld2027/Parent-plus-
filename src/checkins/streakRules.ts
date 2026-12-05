import type { Enrolment, Student } from '../roster/model';
import type { PatternMark, PatternSession } from '../today/attendancePatterns';

// G6 kind check-in. A fact, never a prediction: the last 2 recorded classes of a batch were both marked absent.
export const CHECKIN_STREAK = 2;
export const DISMISS_CAP = 200;
export type Checkin = { studentId: string; name: string; batchId: string; streak: number; lastSessionId: string };

export function checkinCandidates(sessions: PatternSession[], marks: PatternMark[], students: Student[], enrolments: Enrolment[], today: string, now: Date): Checkin[] {
  const byStudent = new Map(students.filter(s => !s.archived_at).map(s => [s.id, s]));
  const mark = new Map(marks.map(m => [`${m.session_id}|${m.student_id}`, m.status]));
  const recorded = new Set(marks.map(m => m.session_id)); // "recorded" = attendance saved for the class
  const past = sessions.filter(x => x.status !== 'cancelled' && Date.parse(x.starts_at) <= now.getTime()).sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at));
  const out: Checkin[] = []; const seen = new Set<string>();
  for (const e of enrolments) {
    const student = byStudent.get(e.student_id);
    if (!student || e.starts_on > today || (e.ends_on && e.ends_on < today)) continue;
    const key = `${e.student_id}|${e.batch_id}`; if (seen.has(key)) continue; seen.add(key);
    let streak = 0, last = '';
    // Classes still waiting for attendance (newer than the last recorded one) are skipped; an unmarked class inside the run still ends it.
    const mine = past.filter(p => p.batch_id === e.batch_id), head = mine.findIndex(p => recorded.has(p.id));
    for (const x of head < 0 ? [] : mine.slice(head)) {
      if (mark.get(`${x.id}|${e.student_id}`) !== 'absent') break;
      if (!streak) last = x.id; streak++;
    }
    if (streak === CHECKIN_STREAK) out.push({ studentId: e.student_id, name: student.name, batchId: e.batch_id, streak, lastSessionId: last });
  }
  return out.sort((a, b) => b.streak - a.streak || a.name.localeCompare(b.name));
}
// Fixed wording: states the fact, offers help, asks for nothing. No reason, no guess, no question.
export const checkinMessage = (academy: string, student: string, batch: string) =>
  `${academy}\nHello, we missed ${student} in the last two ${batch} classes. Hope all is well. No reply needed if you are busy.\n\n— Your coach`;
export const dismissKey = (c: Checkin) => `${c.studentId}|${c.batchId}|${c.lastSessionId}`;
export function parseDismissed(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try { const v = JSON.parse(raw); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(-DISMISS_CAP) : []; } catch { return []; }
}
export const addDismissed = (list: string[], key: string): string[] => list.includes(key) ? list : [...list, key].slice(-DISMISS_CAP);
export const visibleCheckins = <T extends Checkin>(rows: T[], dismissed: string[]): T[] => rows.filter(r => !dismissed.includes(dismissKey(r)));
