// V6-R-15, 01-PRODUCT-SPEC section 3: Today is chosen from facts, in the table's order; the first true line wins.
import { describe, expect, test } from 'vitest';
import { awayDays, LONG_AWAY_DAYS, SHORT_AWAY_DAYS, stageOf, type StageFacts } from '../src/v6/today/stage';

/** A finished coach with classes, students and a course, nothing else going on (table line 12). */
const base: StageFacts = { signedIn: true, setupFinished: true, classRunning: false, classEnded: false, daysAway: 0, updatesWaiting: 0, hasClasses: true, hasStudents: true, hasCourse: true };
// The table, line by line: how to make only this line true on top of `base`, and the stage it gives.
const LINES: [string, Partial<StageFacts>, number][] = [
  ['1 signed out', { signedIn: false }, 1],
  ['2 setup not finished', { setupFinished: false }, 2],
  ['3 class running', { classRunning: true }, 8],
  ['4 class just ended', { classEnded: true }, 9],
  ['5 long time away', { daysAway: LONG_AWAY_DAYS }, 12],
  ['6 short time away', { daysAway: SHORT_AWAY_DAYS }, 11],
  ['7 updates waiting', { updatesWaiting: 2 }, 10],
  ['8 students, no classes', { hasClasses: false, hasCourse: false }, 4],
  ['9 classes only', { hasStudents: false, hasCourse: false }, 3],
  ['10 classes and course, no students', { hasStudents: false }, 6],
  ['11 classes and students, no course', { hasCourse: false }, 5],
  ['12 classes, students and course', {}, 7],
];

describe('every line of the table', () => {
  test.each(LINES)('line %s', (_name, facts, stage) => expect(stageOf({ ...base, ...facts })).toBe(stage));
  test('none match gives stage 7', () => expect(stageOf({ ...base, hasClasses: false, hasStudents: false, hasCourse: false })).toBe(7));
  test('a course with no class and no student is still stage 7', () => expect(stageOf({ ...base, hasClasses: false, hasStudents: false })).toBe(7));
});

describe('two facts true at once: the earlier line wins', () => {
  // Lines 1 to 7 are single switches, so any two can be true together; lines 8 to 12 describe what the coach has.
  const pairs = LINES.slice(0, 7).flatMap((a, i) => LINES.slice(i + 1).map(b => [a[0], b[0], a, b] as const))
    .filter(([, , a, b]) => !Object.keys(a[1]).some(k => k in b[1])); // the two away lines share one fact
  test.each(pairs)('%s beats %s', (_a, _b, a, b) => expect(stageOf({ ...base, ...b[1], ...a[1] })).toBe(a[2]));
  test('every line 1 to 7 is paired with every later line', () => expect(pairs.length).toBe(7 * 6 / 2 + 7 * 5 - 1));
});

describe('time away: 7 and 30 days', () => {
  test.each([[null, 7], [0, 7], [6, 7], [7, 11], [29, 11], [30, 12], [400, 12]] as const)('%s days away gives stage %s', (daysAway, stage) =>
    expect(stageOf({ ...base, daysAway })).toBe(stage));
});

describe('days away are calendar days where the academy is', () => {
  const at = (last: string | undefined, now: string, zone = 'Asia/Kolkata') => awayDays(last, new Date(now), zone);
  test('no record of a last visit is unknown, not zero', () => expect(at(undefined, '2026-12-23T10:00:00Z')).toBeNull());
  test('an unreadable time is unknown', () => expect(at('yesterday', '2026-12-23T10:00:00Z')).toBeNull());
  test('a visit in the future counts as today', () => expect(at('2026-12-25T10:00:00Z', '2026-12-23T10:00:00Z')).toBe(0));
  test('23:50 to 00:10 is one day in India', () => expect(at('2026-12-16T18:20:00Z', '2026-12-16T18:40:00Z')).toBe(1));
  test('the same two instants are the same day in London', () => expect(at('2026-12-16T18:20:00Z', '2026-12-16T18:40:00Z', 'Europe/London')).toBe(0));
  test('a week is seven days across a clock change', () => expect(at('2026-03-05T17:00:00Z', '2026-03-12T16:00:00Z', 'America/New_York')).toBe(7));
  test('a zone that cannot be read falls back to UTC dates', () => expect(at('2026-12-16T01:00:00Z', '2026-12-23T23:00:00Z', 'Not/AZone')).toBe(7));
});
