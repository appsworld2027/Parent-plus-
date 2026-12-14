// Requirement 6.01: unscheduled blocks of 60+ minutes between 07:00 and 20:00 in the coach's typical week.
// Facts from the Coach Plus schedule only: a free block is never called "availability" (P4); the coach may be busy.
import { weeklySlots, type ScheduleInput } from '../insights';
import type { FreeWindow } from './types';

export const FREE_WINDOW_LABEL = 'Free in Coach Plus (you may be busy)';
const DAY_START = 7 * 60, DAY_END = 20 * 60, MIN_BLOCK = 60;
const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const minutesOf = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

export function freeWindows(input: ScheduleInput): FreeWindow[] {
  const busy: [number, number][][] = [[], [], [], [], [], [], []];
  for (const s of weeklySlots(input)) { const from = minutesOf(s.time); busy[s.weekday].push([from, from + s.minutes]); }
  const out: FreeWindow[] = [];
  for (const d of MONDAY_FIRST) {
    let cursor = DAY_START;
    const push = (to: number) => { if (to - cursor >= MIN_BLOCK) out.push({ day: NAMES[d], from: hhmm(cursor), to: hhmm(to), minutes: to - cursor, weekend: d === 0 || d === 6 }); };
    for (const [from, to] of busy[d].sort((a, b) => a[0] - b[0])) {
      if (to <= cursor) continue;
      if (from >= DAY_END) break;
      if (from > cursor) push(from);
      cursor = Math.max(cursor, to);
    }
    if (cursor < DAY_END) push(DAY_END);
  }
  return out;
}
