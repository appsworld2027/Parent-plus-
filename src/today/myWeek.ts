// My Week across academies (MW-01..06). Changes 2.1-F1 (logged in DECISIONS_LOG): one weekly view, items tagged by academy and never merged.
// Items carry no student, fee or note data. Each academy's classes arrive through a WeekSource; a failed source is flagged, never shown as empty.
import type { ClassSession } from '../classes/model';
import { localParts } from '../classes/model';
import { ownSlotEvent, weekWarningTexts, type OwnSlot, type WeekEvent } from '../classes/weekClash';
export type WeekAcademy = { id: string; name: string; timezone: string; batches: Record<string, string>; sessions: ClassSession[]; error: boolean };
export type WeekItem = { id: string; academy: string; batch: string; date: string; time: string; cancelled: boolean; clash: boolean; warning?: string; crossAcademy?: boolean };
// clash = any overlap (another academy or my own private slot); crossAcademy (present only when true, like warning) = overlap with a class of another academy (QA-DEF-2604).
export type WeekDay = { date: string; items: WeekItem[] };
export type Week = { days: WeekDay[]; failed: string[]; empty: boolean; message: string };
export type WeekSource = { load(): Promise<WeekAcademy[]> };
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
export function buildWeek(academies: WeekAcademy[], start: string, ownSlots: OwnSlot[] = []): Week {
  const dates = Array.from({ length: 7 }, (_, i) => addDays(start, i)), failed = academies.filter(a => a.error).map(a => a.name);
  const rows = academies.filter(a => !a.error).flatMap(a => a.sessions.flatMap(s => {
    const p = localParts(s.starts_at, a.timezone);
    return dates.includes(p.date) ? [{ s, p, a }] : [];
  }));
  const live = rows.filter(r => r.s.status !== 'cancelled');
  const clashes = new Set(live.filter(x => live.some(y => y !== x && y.a.id !== x.a.id && Date.parse(x.s.starts_at) < Date.parse(y.s.ends_at) && Date.parse(y.s.starts_at) < Date.parse(x.s.ends_at))).map(r => r.s.id));
  // S-16: my own private lessons sit beside the batches, labelled with the v4 source "Added by you" (QA-DEF-1911); a clash or a short gap between places gets the exact sentence.
  const own = ownSlots.filter(o => dates.includes(o.date)).map(o => ({ o, ev: ownSlotEvent(o, 330) }));
  const events: WeekEvent[] = [...live.map(r => ({ id: r.s.id, academy: r.a.id, kind: 'batch' as const, venue: r.s.room ? `${r.a.name}, ${r.s.room}` : r.a.name, label: r.s.room || r.a.name, startsAt: r.s.starts_at, endsAt: r.s.ends_at })), ...own.map(x => x.ev)];
  const texts = weekWarningTexts(events), ownClash = new Set([...texts].filter(([id, t]) => t.startsWith('Clash:')).map(([id]) => id));
  const item = (r: (typeof rows)[number]): WeekItem => { const t = texts.get(r.s.id), it: WeekItem = { id: r.s.id, academy: r.a.name, batch: r.a.batches[r.s.batch_id] ?? 'Class', date: r.p.date, time: r.p.time, cancelled: r.s.status === 'cancelled', clash: clashes.has(r.s.id) || ownClash.has(r.s.id) }; if (clashes.has(r.s.id)) it.crossAcademy = true; if (t) it.warning = t; return it; };
  const days = dates.map(date => ({ date, items: [...rows.filter(r => r.p.date === date).map(r => ({ at: Date.parse(r.s.starts_at), it: item(r) })),
    ...own.filter(x => x.o.date === date).map(x => ({ at: Date.parse(x.ev.startsAt), it: { id: x.o.id, academy: 'Added by you', batch: x.o.place, date, time: x.o.start, cancelled: false, clash: ownClash.has(x.o.id), ...(texts.get(x.o.id) ? { warning: texts.get(x.o.id) } : {}) } as WeekItem }))].sort((x, y) => x.at - y.at).map(x => x.it) }));
  const empty = !failed.length && days.every(d => !d.items.length);
  return { days, failed, empty, message: empty ? 'No classes this week.' : '' };
}
// "Mon 30 Nov" for a calendar date (UTC arithmetic on a date-only string, so the device time zone cannot shift the day).
export function weekDayLabel(date: string): string {
  const t = Date.parse(`${date}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(t) ? new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', '') : date;
}

// Warned classes on one calendar day, for the Today "Timing clash" row. Reads the exact sentence already built for each item: "Clash: ..." is a clash, anything else is a travel gap.
export type WeekWarningCounts = { clash: number; travel: number };
export function warningsOn(week: Week | null, date: string): WeekWarningCounts {
  const out = { clash: 0, travel: 0 };
  for (const i of week?.days.find(d => d.date === date)?.items ?? []) if (i.warning) out[i.warning.startsWith('Clash:') ? 'clash' : 'travel']++;
  return out;
}

