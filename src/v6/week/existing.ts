// The classes a coach has already, as a week: what a new class is compared with (V6-R-59, 63).
import { localParts } from '../../classes/model';
import { hhmm } from './clash';
import { DAYS, sameClass, type Sitting } from './week';

export type ExistingRead = { batches(): Promise<{ id: string; name: string; archived_at: string | null }[]>; sessionsFrom(iso: string): Promise<{ batch_id: string; starts_at: string; ends_at?: string; status?: string }[]> };
/** As assigned.ts: a cancelled date, or a class begun today, does not take a weekly class away. */
const READ = 14 * 86_400_000;
export async function existingWeek(read: ExistingRead, now: Date, timezone: string): Promise<Sitting[]> {
  const [batches, sessions] = await Promise.all([read.batches(), read.sessionsFrom(now.toISOString())]), names = new Map(batches.filter(b => !b.archived_at).map(b => [b.id, b.name])), week = new Map<string, Sitting>();
  for (const s of sessions) {
    const name = names.get(s.batch_id); if (name === undefined || s.status === 'cancelled' || Date.parse(s.starts_at) >= now.getTime() + READ) continue;
    const at = localParts(s.starts_at, timezone), day = DAYS[(new Date(`${at.date}T12:00:00Z`).getUTCDay() + 6) % 7], end = localParts(s.ends_at ?? new Date(Date.parse(s.starts_at) + 3_600_000).toISOString(), timezone);
    const one: Sitting = { day, start: at.time.slice(0, 5), end: end.date > at.date ? hhmm(1439) : end.time.slice(0, 5), name }, key = `${day}|${sameClass(one)}`; if (!week.has(key)) week.set(key, one);
  }
  return [...week.values()].sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.start.localeCompare(b.start));
}
