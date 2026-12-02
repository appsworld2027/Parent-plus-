// 'Today' for e2e fixtures in the academy timezone (default Asia/Kolkata), never UTC (DEBT-16).
// E2E_NOW (ISO instant) replays a run at another time, e.g. E2E_NOW=2026-11-30T19:00:00Z for the late-evening boundary.
export const ACADEMY_TZ = 'Asia/Kolkata';
export function testNow(): Date {
  const raw = process.env.E2E_NOW;
  if (!raw) return new Date();
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) throw new Error(`E2E_NOW is not a valid date: ${raw}`);
  return d;
}
export const academyDay = (now: Date = testNow(), tz: string = ACADEMY_TZ) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
export const academyMonthStart = (now: Date = testNow(), tz: string = ACADEMY_TZ) => `${academyDay(now, tz).slice(0, 7)}-01`;
export const addDaysTo = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
