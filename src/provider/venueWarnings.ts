// V6 lane L6: venue rental-end warning (S-36) and My Week clash / travel warnings (S-16). Pure, coach-only, no child or fee data.
// Registered into My Week through the shell's registry (P31); this module never edits shell files. Fictional data only.
export const RENTAL_WARN_DAYS = 45;
export const TRAVEL_MIN_MINUTES = 30;
const DAY = 86_400_000;
const dayNumber = (ymd: string) => Math.floor(Date.parse(`${ymd}T00:00:00Z`) / DAY);
export type RentalWarning = { level: 'none' | 'soon' | 'ended'; daysLeft: number | null; text: string };
/** `endsOn` and `today` are calendar dates (YYYY-MM-DD) in the academy's own time zone. A rental ending 45 days out warns; 46 does not. */
export function rentalWarning(endsOn: string | null | undefined, today: string): RentalWarning {
  if (!endsOn || !/^\d{4}-\d{2}-\d{2}$/.test(endsOn) || !/^\d{4}-\d{2}-\d{2}$/.test(today)) return { level: 'none', daysLeft: null, text: '' };
  const left = dayNumber(endsOn) - dayNumber(today);
  if (left < 0) return { level: 'ended', daysLeft: left, text: `The hall rental ended ${-left === 1 ? 'yesterday' : `${-left} days ago`}. Check the venue before the next class.` };
  if (left <= RENTAL_WARN_DAYS) return { level: 'soon', daysLeft: left, text: left === 0 ? 'The hall rental ends today. Confirm the venue for the next class.' : `The hall rental ends in ${left} day${left === 1 ? '' : 's'}. Confirm the venue or find a new one.` };
  return { level: 'none', daysLeft: left, text: '' };
}
export type WeekEvent = { id: string; academy: string; venue: string; startsAt: string; endsAt: string; kind: 'batch' | 'private'; cancelled?: boolean; allDay?: boolean };
export type WeekWarning = { kind: 'clash' | 'travel'; ids: [string, string]; text: string };
/** Minutes of travel between two venue names, or null when unknown (then no travel warning is invented). */
export type TravelTimes = (a: string, b: string) => number | null;
/**
 * A private lesson overlapping a batch is a clash. Two different venues with fewer than 30 minutes between the end of one and the start of the next
 * (or a longer known travel time) is a travel warning; exactly 30 minutes is fine. Events of different academies are never compared with each other's names:
 * the text carries only the academy label and the time, never a child. All-day and cancelled events are ignored.
 */
export function weekWarnings(events: WeekEvent[], travel: TravelTimes = () => null, tz = 'UTC'): WeekWarning[] {
  const live = events.filter(e => !e.cancelled && !e.allDay).map(e => ({ ...e, s: Date.parse(e.startsAt), e2: Date.parse(e.endsAt) })).filter(e => Number.isFinite(e.s) && Number.isFinite(e.e2) && e.e2 > e.s).sort((a, b) => a.s - b.s || a.id.localeCompare(b.id));
  const out: WeekWarning[] = [], at = (ms: number) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(ms);
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j]; if (b.s >= a.e2 + 24 * 3_600_000) break; // sorted: nothing later can be near a
    if (b.s < a.e2 && (a.kind === 'private' || b.kind === 'private')) { out.push({ kind: 'clash', ids: [a.id, b.id], text: `Clash at ${at(b.s)}: ${a.academy === b.academy ? a.academy : `${a.academy} and ${b.academy}`} overlap.` }); continue; }
    if (b.s < a.e2) { out.push({ kind: 'clash', ids: [a.id, b.id], text: `Clash at ${at(b.s)}: two classes overlap.` }); continue; }
    if (a.venue && b.venue && a.venue.trim().toLowerCase() !== b.venue.trim().toLowerCase()) {
      const gap = (b.s - a.e2) / 60_000, need = Math.max(TRAVEL_MIN_MINUTES, travel(a.venue, b.venue) ?? 0);
      if (gap < need) out.push({ kind: 'travel', ids: [a.id, b.id], text: `Travel: only ${Math.round(gap)} minutes between ${a.venue} and ${b.venue}.` });
    }
  }
  return out;
}
