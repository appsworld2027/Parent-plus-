// QA-DEF-2103 (P117): parent attendance times in the family time zone (default Asia/Kolkata), never raw UTC;
// a class that already ended reads "held", never "scheduled". Pure; no network.
const FALLBACK = 'Asia/Kolkata';
function zone(tz: string) { try { new Intl.DateTimeFormat('en-IN', { timeZone: tz }); return tz; } catch { return FALLBACK; } }
export function classTimeLabel(startsAt: string, tz: string) {
  const at = new Date(startsAt);
  if (!Number.isFinite(at.getTime())) return 'Time not available';
  const z = zone(tz || FALLBACK);
  const date = at.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: z });
  const time = at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: z });
  return `${date} · ${time}`;
}
export function sessionLabel(status: 'scheduled' | 'completed' | 'cancelled', endsAt: string, now = new Date(), startsAt = '') {
  if (status === 'cancelled') return 'cancelled';
  if (status === 'completed') return 'held';
  const end = new Date(endsAt).getTime();
  return Number.isFinite(end) && end <= now.getTime() ? 'held' : Date.parse(startsAt) <= now.getTime() ? 'in progress' : 'upcoming';
}
