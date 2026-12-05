// S-16: clashes and travel warnings for the coach's week. Pure; carries no student, fee or note data (only time, venue and academy).
export const MIN_TRAVEL_MINUTES = 30;
// `venue` is the place key compared for travel; `label` (optional) is how the place is named in a sentence (e.g. the room only).
export type WeekEvent = { id: string; academy: string; kind: 'batch' | 'private'; venue: string; label?: string; startsAt: string; endsAt: string; allDay?: boolean; cancelled?: boolean };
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
// One sentence per item id: a clash names the other place (on both items); a short gap names the minutes. Never carries student, fee or note data.
// Prototype v4 `myweek`: the short-gap sentence sits on the LATER item only (the place you travel to), measured from the item that ends last before
// it (where the coach is coming from), and only when that is another place, so a gap reads once. A clash wins over a short gap on the same item.
export function weekWarningTexts(events: WeekEvent[]): Map<string, string> {
  const byId = new Map(events.map(e => [e.id, e])); const out = new Map<string, string>();
  const place = (e: WeekEvent) => e.label?.trim() || e.venue.trim() || e.academy;
  for (const w of weekWarnings(events)) {
    const other = byId.get(w.with); if (!byId.get(w.id) || !other || w.kind !== 'clash') continue;
    out.set(w.id, `Clash: overlaps ${place(other)}.`);
  }
  const live = events.filter(e => !e.allDay && !e.cancelled).map(e => ({ e, s: Date.parse(e.startsAt), f: Date.parse(e.endsAt) })).filter(x => Number.isFinite(x.s) && Number.isFinite(x.f));
  const key = (e: WeekEvent) => e.venue.trim().toLowerCase();
  for (const x of live) {
    if (out.has(x.e.id) || !key(x.e)) continue;
    const before = live.filter(y => y !== x && y.f <= x.s).sort((a, b) => b.f - a.f)[0]; // where the coach is just before (latest end)
    const gap = before && key(before.e) && key(before.e) !== key(x.e) ? Math.round((x.s - before.f) / 60000) : Infinity;
    if (gap < MIN_TRAVEL_MINUTES) out.set(x.e.id, `Only ${gap} minutes to reach the next place.`);
  }
  return out;
}
