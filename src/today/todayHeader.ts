// v4 Today greeting: "Good evening, Meera" (prototype V.today h()). Hour is read in the academy time zone.
export function todayGreeting(timezone: string, name?: string | null, now: Date = new Date()): string {
  let hour: number;
  try { hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: timezone }).format(now)); } catch { hour = now.getHours(); }
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const who = (name ?? '').trim().split(/\s+/)[0] ?? '';
  return who ? `${hello}, ${who}` : hello;
}
// v4 date line under the greeting, e.g. "Sat, 5 Dec".
export function todayDateLine(timezone: string, now: Date = new Date()): string {
  try { return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: timezone }).format(now).replace(',', ''); } catch { return ''; }
}
// QA-DEF-3304: "1 class · 1 cancelled", never "1 classes".
export function todayClassesSummary(active: number, cancelled: number): string {
  return `${active} ${active === 1 ? 'class' : 'classes'} · ${cancelled} cancelled`;
}
