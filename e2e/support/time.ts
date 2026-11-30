// A class start that is in the future AND still on today's Asia/Kolkata date, so specs do not fail in the last two hours of the IST day (found by CI at 23:33 IST, 29 Nov 2026).
export function soonToday(maxAheadMs = 2 * 3_600_000, now = new Date()): Date {
  const ist = new Date(now.getTime() + 330 * 60_000);
  const msToMidnight = 86_400_000 - (ist.getUTCHours() * 3_600_000 + ist.getUTCMinutes() * 60_000 + ist.getUTCSeconds() * 1000 + ist.getUTCMilliseconds());
  return new Date(now.getTime() + Math.max(60_000, Math.min(maxAheadMs, Math.floor(msToMidnight / 2))));
}
