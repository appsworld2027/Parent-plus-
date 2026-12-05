// S-16: clashes and travel warnings for the coach's week. Pure; carries no student, fee or note data (only time, venue and academy).
export const MIN_TRAVEL_MINUTES = 30;
export type WeekEvent = { id: string; academy: string; kind: 'batch' | 'private'; venue: string; startsAt: string; endsAt: string; allDay?: boolean; cancelled?: boolean };
export type WeekWarning = { id: string; academy: string; kind: 'clash' | 'travel'; with: string };
export function weekWarnings(events: WeekEvent[]): WeekWarning[] {
  const live = events.filter(e => !e.allDay && !e.cancelled).map(e => ({ e, s: Date.parse(e.startsAt), f: Date.parse(e.endsAt) })).filter(x => Number.isFinite(x.s) && Number.isFinite(x.f));
  const out = new Map<string, WeekWarning>();
  const put = (a: WeekEvent, b: WeekEvent, kind: WeekWarning['kind']) => { const k = `${a.id}|${b.id}`; if (!out.has(k) || kind === 'clash') out.set(k, { id: a.id, academy: a.academy, kind, with: b.id }); };
  for (const x of live) for (const y of live) {
    if (x === y) continue;
    if (x.s < y.f && y.s < x.f) { if (x.e.academy === y.e.academy && x.e.kind === 'batch' && y.e.kind === 'batch') continue; put(x.e, y.e, 'clash'); continue; }
    const [first, second] = x.f <= y.s ? [x, y] : [y, x];
    if (first !== x && first !== y) continue;
    const gap = (second.s - first.f) / 60000;
    if (gap >= 0 && gap < MIN_TRAVEL_MINUTES && x.e.venue.trim() && y.e.venue.trim() && x.e.venue.trim().toLowerCase() !== y.e.venue.trim().toLowerCase()) put(x.e, y.e, 'travel');
  }
  const best = new Map<string, WeekWarning>(); for (const w of out.values()) if (!best.has(w.id) || w.kind === 'clash') best.set(w.id, w);
  return [...best.values()];
}

// S-16 (hook for src/today/myWeek.ts, owned by P52): the exact sentences My Week shows, and a coach's own private lesson as an event.
export type OwnSlot = { id: string; date: string; start: string; end: string; place: string };
// `tz` is the coach's timezone as a fixed offset in minutes east of UTC (Asia/Kolkata = 330); a private lesson carries no academy.
export function ownSlotEvent(o: OwnSlot, offsetMinutes = 330): WeekEvent {
  const at = (hhmm: string) => new Date(Date.parse(`${o.date}T${hhmm}:00Z`) - offsetMinutes * 60000).toISOString();
  return { id: o.id, academy: 'Private', kind: 'private', venue: o.place, startsAt: at(o.start), endsAt: at(o.end) };
}
// One sentence per item id: a clash names the other place; a short gap names the minutes. Never carries student, fee or note data.
export function weekWarningTexts(events: WeekEvent[]): Map<string, string> {
  const byId = new Map(events.map(e => [e.id, e])); const out = new Map<string, string>();
  for (const w of weekWarnings(events)) {
    const me = byId.get(w.id), other = byId.get(w.with); if (!me || !other) continue;
    if (w.kind === 'clash') { out.set(w.id, `Clash: overlaps ${other.venue.trim() || other.academy}.`); continue; }
    const a = Date.parse(me.endsAt) <= Date.parse(other.startsAt) ? [me, other] : [other, me];
    out.set(w.id, `Only ${Math.round((Date.parse(a[1].startsAt) - Date.parse(a[0].endsAt)) / 60000)} minutes to reach the next place.`);
  }
  return out;
}
