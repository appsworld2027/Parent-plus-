import { testNow } from './academyDay';
// A class start that is in the future AND still on today's Asia/Kolkata date, so specs do not fail in the last two hours of the IST day (found by CI at 23:33 IST, 29 Nov 2026).
export function soonToday(maxAheadMs = 2 * 3_600_000, now = new Date()): Date {
  const ist = new Date(now.getTime() + 330 * 60_000);
  const msToMidnight = 86_400_000 - (ist.getUTCHours() * 3_600_000 + ist.getUTCMinutes() * 60_000 + ist.getUTCSeconds() * 1000 + ist.getUTCMilliseconds());
  return new Date(now.getTime() + Math.max(60_000, Math.min(maxAheadMs, Math.floor(msToMidnight / 2))));
}

// A "now" that keeps a whole test inside one Asia/Kolkata day. CI near IST midnight (00:00–00:05 IST on #495) failed specs
// whose data is "today" but whose page renders after midnight. From 23:45 to 00:05 IST this returns the next 00:10 IST,
// otherwise `now` (default: testNow(), so E2E_NOW replays a near-midnight run). Specs install the browser clock at this time (page.clock.install) and compute their data from it.
export function istSafeNow(now = testNow()): Date {
  const IST = 330 * 60_000, DAY = 86_400_000;
  const msOfDay = (now.getTime() + IST) % DAY;
  if (msOfDay >= 5 * 60_000 && msOfDay < (23 * 60 + 45) * 60_000) return now;
  const startOfDay = now.getTime() - msOfDay + (msOfDay >= 12 * 3_600_000 ? DAY : 0); // the IST day the 00:10 belongs to
  return new Date(startOfDay + 10 * 60_000);
}
