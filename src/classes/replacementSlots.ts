// Requirement 4.07 (Scheduling, module 4; V4+ W4, lane L6): replacement suggestions for a cancelled class. Up to 3
// unscheduled slots in the same Monday–Sunday week, at the same time of day and length, nearest day first (earlier on a
// tie), labelled "for your approval". Pure: nothing is created; `now` is passed in. Skips days with any live class that
// overlaps (any active batch), academy holidays, and slots that have already started.
import type { Batch } from '../roster/model';
import { localParts, wallTime, type ClassSession } from './model';

export const REPLACEMENT_LABEL = 'for your approval';
export type ReplacementInput = { batches: Batch[]; sessions: ClassSession[]; now: Date; timezone: string; holidays?: { on_date: string; name?: string }[] };
export type ReplacementSlot = { batchId: string; date: string; from: string; to: string; starts_at: string; ends_at: string; label: string; note: typeof REPLACEMENT_LABEL };

const DAY = 86_400_000, MAX = 3;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const weekdayOf = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

export function replacementSlots(input: ReplacementInput, cancelledSessionId: string): ReplacementSlot[] {
  const c = input.sessions.find(s => s.id === cancelledSessionId);
  if (!c) return [];
  const { date, time } = localParts(c.starts_at, input.timezone);
  const minutes = Math.round((Date.parse(c.ends_at) - Date.parse(c.starts_at)) / 60_000);
  if (!(minutes > 0)) return []; // a class with no length has nothing to replace (P147 LOW)
  const monday = addDays(date, -((weekdayOf(date) + 6) % 7));
  const active = new Set(input.batches.filter(b => !b.archived_at).map(b => b.id));
  const live = input.sessions.filter(s => s.id !== c.id && s.status !== 'cancelled' && active.has(s.batch_id));
  const holidays = new Set((input.holidays ?? []).map(h => h.on_date));
  const out: ReplacementSlot[] = [];
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i)).filter(d => d !== date)
    .sort((a, b) => Math.abs(Date.parse(a) - Date.parse(date)) - Math.abs(Date.parse(b) - Date.parse(date)) || a.localeCompare(b));
  for (const d of days) {
    if (out.length >= MAX) break;
    if (holidays.has(d)) continue;
    let start: number;
    try { start = Date.parse(wallTime(d, time, input.timezone)); } catch { continue; } // DST gap or ambiguous time: never guess
    const end = start + minutes * 60_000;
    if (start <= input.now.getTime()) continue;
    if (holidays.has(localParts(new Date(end - 1).toISOString(), input.timezone).date)) continue; // ends after midnight on a holiday
    if (live.some(s => Date.parse(s.starts_at) < end && Date.parse(s.ends_at) > start)) continue;
    const to = localParts(new Date(end).toISOString(), input.timezone).time;
    const dt = new Date(`${d}T12:00:00Z`);
    out.push({ batchId: c.batch_id, date: d, from: time, to, starts_at: new Date(start).toISOString(), ends_at: new Date(end).toISOString(),
      label: `${WEEKDAYS[dt.getUTCDay()]}, ${dt.getUTCDate()} ${MONTHS[dt.getUTCMonth()]} · ${time}–${to}`, note: REPLACEMENT_LABEL });
  }
  return out;
}
