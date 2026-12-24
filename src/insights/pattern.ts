// The coach's typical week, read from real upcoming class sessions (ARCHITECTURE.md section 6, "Weekly pattern").
import { localParts, type ClassSession } from '../classes/model';
import type { Batch } from '../roster/model';

export const WINDOW_DAYS = 28;
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// Monday-first order for anything shown to a coach.
export const mondayFirst = (a: number, b: number) => ((a + 6) % 7) - ((b + 6) % 7);

export type Slot = { batchId: string; weekday: number; time: string; minutes: number; perWeek: number };
export type ScheduleInput = { batches: Batch[]; sessions: ClassSession[]; now: Date; timezone: string };

export const weekdayOf = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
export const monthName = (m: number) => MONTHS[m - 1];
export function dayLabel(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  return `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`;
}
export function listWords(items: string[]): string {
  return items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

// Upcoming, live sessions of active batches inside the window.
export function upcoming({ batches, sessions, now }: ScheduleInput, days = WINDOW_DAYS): ClassSession[] {
  const active = new Set(batches.filter(b => !b.archived_at).map(b => b.id));
  const from = now.getTime(), to = from + days * 86_400_000;
  return sessions.filter(s => active.has(s.batch_id) && s.status !== 'cancelled' && Date.parse(s.starts_at) > from && Date.parse(s.starts_at) <= to);
}

// A slot (batch × weekday × start time) belongs to the typical week when it repeats; a batch with a single upcoming class keeps it.
// perWeek: how often the slot runs (7 ÷ typical gap in days): 1 weekly, 0.5 fortnightly; a single occurrence counts as weekly.
// `repeating`: only what comes back; one date alone is a workshop or a last class, no rhythm (QA-DEF-13614).
export function weeklySlots(input: ScheduleInput, { repeating = false }: { repeating?: boolean } = {}): Slot[] {
  const groups = new Map<string, Omit<Slot, 'perWeek'> & { n: number; at: number[] }>();
  const perBatch = new Map<string, number>();
  for (const s of upcoming(input)) {
    const { date, time } = localParts(s.starts_at, input.timezone);
    const minutes = Math.round((Date.parse(s.ends_at) - Date.parse(s.starts_at)) / 60_000);
    const key = `${s.batch_id}|${weekdayOf(date)}|${time}`;
    const g = groups.get(key);
    if (g) { g.n++; g.at.push(Date.parse(s.starts_at)); } else groups.set(key, { batchId: s.batch_id, weekday: weekdayOf(date), time, minutes, n: 1, at: [Date.parse(s.starts_at)] });
    perBatch.set(s.batch_id, Math.max(perBatch.get(s.batch_id) ?? 0, g ? g.n : 1));
  }
  const order = new Map(input.batches.map((b, i) => [b.id, i]));
  return [...groups.values()]
    .filter(g => g.n >= (repeating ? 2 : Math.min(2, perBatch.get(g.batchId) ?? 1)))
    .map(({ n: _n, at, ...slot }) => ({ ...slot, perWeek: slotRate(at) }))
    .sort((a, b) => (order.get(a.batchId)! - order.get(b.batchId)!) || mondayFirst(a.weekday, b.weekday) || a.time.localeCompare(b.time));
}
function slotRate(at: number[]): number {
  if (at.length < 2) return 1;
  const sorted = [...at].sort((a, b) => a - b);
  const gaps = sorted.slice(1).map((t, i) => Math.max(1, Math.round((t - sorted[i]) / (7 * 86_400_000)))).sort((a, b) => a - b);
  return 1 / gaps[Math.floor((gaps.length - 1) / 2)]; // lower median: one cancelled class never halves a weekly slot
}
// Classes a week per batch (D-V4P-15): the sum of its slots' rates (fortnightly alternating Saturday/Sunday = 1).
export function batchWeeklyRate(input: ScheduleInput, slots: Slot[] = weeklySlots(input)): Map<string, number> {
  const out = new Map<string, number>();
  for (const s of slots) out.set(s.batchId, (out.get(s.batchId) ?? 0) + s.perWeek);
  return out;
}
export const toMinutes = (time: string) => { const [h, m] = time.split(':').map(Number); return h * 60 + m; };
