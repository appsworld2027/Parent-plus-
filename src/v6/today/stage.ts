// V6-R-15: Today is chosen from facts, never from a setting. The order is the table in
// docs/product/coach-v6/01-PRODUCT-SPEC.md section 3: the first true line wins. No screen, database or network code here.
import { localParts } from '../../classes/model';

export type Stage = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type StageFacts = {
  signedIn: boolean;
  setupFinished: boolean;
  classRunning: boolean;
  classEnded: boolean;
  /** Calendar days since the last visit; null when there is no record. */
  daysAway: number | null;
  updatesWaiting: number;
  hasClasses: boolean;
  hasStudents: boolean;
  hasCourse: boolean;
};
// V6 does not say how long "short" and "long" are; 7 and 30 days until real use says otherwise.
export const SHORT_AWAY_DAYS = 7;
export const LONG_AWAY_DAYS = 30;

export function stageOf(f: StageFacts): Stage {
  if (!f.signedIn) return 1;
  if (!f.setupFinished) return 2;
  if (f.classRunning) return 8;
  if (f.classEnded) return 9;
  if (f.daysAway !== null && f.daysAway >= LONG_AWAY_DAYS) return 12;
  if (f.daysAway !== null && f.daysAway >= SHORT_AWAY_DAYS) return 11;
  if (f.updatesWaiting > 0) return 10;
  if (f.hasStudents && !f.hasClasses) return 4;
  if (f.hasClasses && !f.hasStudents && !f.hasCourse) return 3;
  if (f.hasClasses && f.hasCourse && !f.hasStudents) return 6;
  if (f.hasClasses && f.hasStudents && !f.hasCourse) return 5;
  return 7;
}

const dayOf = (at: Date, timezone: string): number => {
  let date: string;
  try { date = localParts(at.toISOString(), timezone).date; } catch { date = at.toISOString().slice(0, 10); }
  return Date.parse(`${date}T00:00:00Z`) / 86_400_000;
};
/** Calendar days between the last visit and now, in the academy's time zone. */
export function awayDays(lastSeenAt: string | null | undefined, now: Date, timezone: string): number | null {
  const last = lastSeenAt ? Date.parse(lastSeenAt) : NaN;
  return Number.isFinite(last) ? Math.max(0, dayOf(now, timezone) - dayOf(new Date(last), timezone)) : null;
}
