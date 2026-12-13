// Shared fictional fixtures for Coach Plus V4+ (docs/product/coach-v4plus/03-MODULE-SPECS.md). No real people or data.
import type { ClassSession } from '../../src/classes/model';
import type { Batch } from '../../src/roster/model';

export const TZ = 'Asia/Kolkata';
// Monday 14 Dec 2026, 09:00 IST.
export const NOW = new Date('2026-12-14T03:30:00Z');

export const batch = (id: string, name: string, archived_at: string | null = null): Batch => ({ id, name, room: '', monthly_fee_paise: 0, archived_at });

const DAY = 86_400_000;
const pad = (n: number) => String(n).padStart(2, '0');
// IST wall time to UTC ISO (IST has no clock changes).
export function ist(date: string, time: string): string {
  return new Date(Date.parse(`${date}T${time}:00+05:30`)).toISOString();
}
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}
const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

let seq = 0;
export function session(batch_id: string, date: string, time: string, minutes = 60, status: ClassSession['status'] = 'scheduled'): ClassSession {
  const starts_at = ist(date, time);
  const ends_at = new Date(Date.parse(starts_at) + minutes * 60_000).toISOString();
  return { id: `s${++seq}-${batch_id}-${date}-${time}`, batch_id, starts_at, ends_at, room: '', status, attendance_revision: 0 };
}
// Sessions on the given weekdays (0 = Sunday) for `days` days from `from` (inclusive).
export function weekly(batch_id: string, weekdays: number[], time: string, minutes = 60, from = '2026-12-14', days = 28): ClassSession[] {
  const out: ClassSession[] = [];
  for (let i = 0; i < days; i++) { const d = addDays(from, i); if (weekdays.includes(weekday(d))) out.push(session(batch_id, d, time, minutes)); }
  return out;
}
export const MWF = [1, 3, 5];

// Ananya: drawing, three batches Mon/Wed/Fri at 4, 5 and 6 PM, 60 minutes each.
export const ananya = {
  name: 'Ananya Rao',
  batches: [batch('a1', 'Little Strokes 4 PM'), batch('a2', 'Sketching Juniors 5 PM'), batch('a3', 'Drawing Club 6 PM')],
  sessions: [...weekly('a1', MWF, '16:00'), ...weekly('a2', MWF, '17:00'), ...weekly('a3', MWF, '18:00')],
};
// Neha: phonetics, one batch Monday 4 PM.
export const neha = { name: 'Neha Iyer', batches: [batch('n1', 'Jolly Phonics A')], sessions: weekly('n1', [1], '16:00') };
// Arjun: gymnastics, two batches Tue/Thu.
export const arjun = {
  name: 'Arjun Mehta',
  batches: [batch('g1', 'Tumble Tots Gym'), batch('g2', 'Gymnastics Beginners')],
  sessions: [...weekly('g1', [2, 4], '16:00', 45), ...weekly('g2', [2, 4], '17:30', 60)],
};
