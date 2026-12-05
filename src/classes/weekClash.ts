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
