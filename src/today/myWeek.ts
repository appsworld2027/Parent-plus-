// My Week across academies (MW-01..06). Changes 2.1-F1 (logged in DECISIONS_LOG): one weekly view, items tagged by academy and never merged.
// Items carry no student, fee or note data. Each academy's classes arrive through a WeekSource; a failed source is flagged, never shown as empty.
import type { ClassSession } from '../classes/model';
import { localParts } from '../classes/model';
export type WeekAcademy = { id: string; name: string; timezone: string; batches: Record<string, string>; sessions: ClassSession[]; error: boolean };
export type WeekItem = { id: string; academy: string; batch: string; date: string; time: string; cancelled: boolean; clash: boolean };
export type WeekDay = { date: string; items: WeekItem[] };
export type Week = { days: WeekDay[]; failed: string[]; empty: boolean; message: string; warned: Record<string, 'clash' | 'travel'> };
export type WeekWarningCounts = { clash: number; travel: number };
export type WeekSource = { load(): Promise<WeekAcademy[]> };
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
import { weekWarnings } from '../classes/weekClash';
export function buildWeek(academies: WeekAcademy[], start: string): Week {
  const dates = Array.from({ length: 7 }, (_, i) => addDays(start, i)), failed = academies.filter(a => a.error).map(a => a.name);
  const rows = academies.filter(a => !a.error).flatMap(a => a.sessions.flatMap(s => {
    const p = localParts(s.starts_at, a.timezone);
    return dates.includes(p.date) ? [{ s, p, a }] : [];
  }));
  const live = rows.filter(r => r.s.status !== 'cancelled');
  const clashes = new Set(live.filter(x => live.some(y => y !== x && y.a.id !== x.a.id && Date.parse(x.s.starts_at) < Date.parse(y.s.ends_at) && Date.parse(y.s.starts_at) < Date.parse(x.s.ends_at))).map(r => r.s.id));
  // P58's weekWarnings on the data this week has (batch times and rooms; private lessons have no source yet, so none are invented).
  const warned = new Map(weekWarnings(live.map(r => ({ id: r.s.id, academy: r.a.id, kind: 'batch' as const, venue: r.s.room ?? '', startsAt: r.s.starts_at, endsAt: r.s.ends_at }))).map(w => [w.id, w.kind]));
  const warnedBy: Record<string, 'clash' | 'travel'> = {};
  for (const r of live) { const k = clashes.has(r.s.id) ? 'clash' : warned.get(r.s.id); if (k) warnedBy[r.s.id] = k; }
  const days = dates.map(date => ({ date, items: rows.filter(r => r.p.date === date).sort((x, y) => Date.parse(x.s.starts_at) - Date.parse(y.s.starts_at))
    .map(({ s, p, a }): WeekItem => ({ id: s.id, academy: a.name, batch: a.batches[s.batch_id] ?? 'Class', date: p.date, time: p.time, cancelled: s.status === 'cancelled', clash: clashes.has(s.id) })) }));
  const empty = !failed.length && days.every(d => !d.items.length);
  return { days, failed, empty, message: empty ? 'No classes this week.' : '', warned: warnedBy };
}
// "Mon 30 Nov" for a calendar date (UTC arithmetic on a date-only string, so the device time zone cannot shift the day).
export function weekDayLabel(date: string): string {
  const t = Date.parse(`${date}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(t) ? new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', '') : date;
}

// Warned classes on one calendar day, for the Today "Timing clash" row. No week yet means nothing to say.
export function warningsOn(week: Week | null, date: string): WeekWarningCounts {
  const out = { clash: 0, travel: 0 };
  for (const i of week?.days.find(d => d.date === date)?.items ?? []) { const k = week?.warned[i.id]; if (k) out[k]++; }
  return out;
}
