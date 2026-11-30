// G6b academy attendance report (AR-01..AR-04), rebuilt from tests/g6-rules.test.ts after the original source was lost to a .gitignore rule.
import { monthKey } from './monthlyReport';
export type RSession = { id: string; starts_at: string; status: string };
export type RMark = { session_id: string; status: string };
export const REPORT_DEFINITIONS = [
  { name: 'Classes held', text: 'Classes in the month that have already started and were not cancelled. Cancelled classes are counted separately.' },
  { name: 'Attendance rate', text: 'Present and late marks as a share of present, late and absent marks. Excused and unmarked classes are left out.' },
  { name: 'Excused', text: 'Marks recorded as excused. They are never counted as absent.' },
] as const;
export type AcademyAttendance = { held: number; cancelled: number; present: number; late: number; absent: number; excused: number; ratePercent: number | null; empty: boolean };
export function academyAttendance(sessions: RSession[], marks: RMark[], month: string, tz: string, now?: Date): AcademyAttendance {
  const inMonth = sessions.filter(s => monthKey(s.starts_at, tz) === month);
  const cancelled = inMonth.filter(s => s.status === 'cancelled').length;
  const held = inMonth.filter(s => s.status !== 'cancelled' && (!now || Date.parse(s.starts_at) <= now.getTime()));
  const ids = new Set(held.map(s => s.id)), count = (st: string) => marks.filter(m => ids.has(m.session_id) && m.status === st).length;
  const present = count('present'), late = count('late'), absent = count('absent'), excused = count('excused'), seen = present + late + absent;
  return { held: held.length, cancelled, present, late, absent, excused, ratePercent: seen ? Math.round(((present + late) / seen) * 100) : null, empty: inMonth.length === 0 };
}
