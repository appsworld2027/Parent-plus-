// Insights Engine (module 24) W4: milestones from real events (5.07, 15.09), progressive dashboard after 4 weeks of data
// (5.08) and the time-saving estimator from the coach's own inputs (5.09). Pure; fictional data only.
import { describe, expect, it } from 'vitest';
import { dataInsights, ESTIMATE_LABEL, milestones, timeSavedEstimate } from '../../src/insights';
import { NOW, session } from './fixtures';

const taught = (n: number, from = '2026-10-01') => Array.from({ length: n }, (_, i) => ({
  ...session('m1', new Date(Date.parse(`${from}T12:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10), '16:00'), status: 'completed' as const }));

describe('5.07 and 15.09 milestones from real events only', () => {
  it('first class, 10 classes and first parent connected, each dated by the real event', () => {
    const m = milestones({ sessions: taught(12), parentConnections: [{ connected_at: '2026-11-02T10:00:00Z' }], now: NOW });
    expect(m.map(x => [x.key, x.title, x.reachedOn])).toEqual([
      ['first_class', 'First class taught', '2026-10-01'],
      ['classes_10', '10 classes taught', '2026-10-10'],
      ['first_parent', 'First parent connected', '2026-11-02'],
    ]);
  });
  it('never counts scheduled, cancelled or future classes, and shows no progress score or projection', () => {
    const future = { ...session('m1', '2026-12-20', '16:00'), status: 'completed' as const };
    const m = milestones({ sessions: [...taught(9), session('m1', '2026-12-15', '16:00'), { ...taught(1)[0], status: 'cancelled' as const }, future], parentConnections: [], now: NOW });
    expect(m.map(x => x.key)).toEqual(['first_class']);
    for (const x of m) expect(Object.keys(x).sort()).toEqual(['key', 'reachedOn', 'title']);
  });
  it('a new coach has no milestones yet (empty, not zero-percent)', () => {
    expect(milestones({ sessions: [], parentConnections: [], now: NOW })).toEqual([]);
  });
  it('later class counts (25, 50, 100) appear only when reached', () => {
    expect(milestones({ sessions: taught(50), parentConnections: [], now: NOW }).map(x => x.key)).toEqual(['first_class', 'classes_10', 'classes_25', 'classes_50']);
  });
});

describe('5.08 progressive dashboard: insights only with at least 4 weeks of data', () => {
  const day = (offset: number) => new Date(NOW.getTime() - offset * 86_400_000).toISOString().slice(0, 10);
  const attendance = Array.from({ length: 10 }, (_, i) => ({ date: day(35 - i * 3), present: 8, marked: 10 }));
  it('attendance, enrolment and fee insights from aggregate counts once 28 days of each exist', () => {
    const r = dataInsights({ now: NOW, attendance, enrolments: [{ starts_on: day(40), ends_on: null }, { starts_on: day(10), ends_on: null }, { starts_on: day(60), ends_on: day(5) }],
      fees: [{ due_on: day(30), paid: true }, { due_on: day(20), paid: true }, { due_on: day(3), paid: false }] });
    expect(r.insights).toEqual([
      { kind: 'attendance', title: 'Attendance', body: '80% of marked places were present over the last 4 weeks.' },
      { kind: 'enrolment', title: 'Enrolments', body: '1 learner joined and 1 left over the last 4 weeks.' },
      { kind: 'fees', title: 'Fees', body: 'Marked paid: 1 of 2 fees due over the last 4 weeks.' },
    ]);
  });
  it('under 4 weeks of a kind of data: that insight waits and says how long', () => {
    const r = dataInsights({ now: NOW, attendance: attendance.slice(4), enrolments: [], fees: [] });
    expect(r.insights).toEqual([]);
    expect(r.waiting).toEqual([
      { kind: 'attendance', note: 'Attendance insights appear after 4 weeks of marked classes.' },
      { kind: 'enrolment', note: 'Enrolment insights appear after 4 weeks of records.' },
      { kind: 'fees', note: 'Fee insights appear after 4 weeks of records.' },
    ]);
  });
  it('never names a child: bodies hold only counts and percentages', () => {
    const r = dataInsights({ now: NOW, attendance, enrolments: [], fees: [] });
    expect(JSON.stringify(r)).not.toMatch(/name|student_id|guardian/i);
  });
});

describe('5.08 robustness (QA on #465)', () => {
  const day = (offset: number) => new Date(NOW.getTime() - offset * 86_400_000).toISOString().slice(0, 10);
  it('present above marked is counted as marked and flagged, never over 100%', () => {
    const r = dataInsights({ now: NOW, attendance: [{ date: day(35), present: 5, marked: 5 }, { date: day(10), present: 15, marked: 12 }], enrolments: [], fees: [] });
    expect(r.insights[0].body).toBe('100% of marked places were present over the last 4 weeks.');
    expect(r.issues).toEqual(['Some classes record more present than marked; counted as marked.']);
  });
  it('fee copy reads correctly for any count (no verb agreement to get wrong)', () => {
    const r = dataInsights({ now: NOW, attendance: [], enrolments: [], fees: [{ due_on: day(40), paid: true }, { due_on: day(5), paid: false }] });
    expect(r.insights[0].body).toBe('Marked paid: 0 of 1 fee due over the last 4 weeks.');
  });
  it('handles 200,000 rows without a stack overflow', () => {
    const rows = Array.from({ length: 200_000 }, (_, i) => ({ date: day(40 - (i % 40)), present: 1, marked: 1 }));
    expect(() => dataInsights({ now: NOW, attendance: rows, enrolments: [], fees: [] })).not.toThrow();
  });
});

describe('5.09 time-saving estimator from the coach\'s own inputs', () => {
  it('weekly and monthly hours, labelled "your estimate", showing the inputs used', () => {
    expect(timeSavedEstimate({ minutesPerClass: 10, weeklyClasses: 9 })).toEqual({
      label: 'your estimate', minutesPerClass: 10, weeklyClasses: 9, weeklyHours: 1.5, monthlyHours: 6.5, adjusted: [],
      text: 'About 1.5 hours a week, by your estimate (10 minutes × 9 classes).',
    });
    expect(ESTIMATE_LABEL).toBe('your estimate');
  });
  it('keeps minutes within 0–30 and classes within 0–200; zero gives zero, not an invented saving', () => {
    expect(timeSavedEstimate({ minutesPerClass: 99, weeklyClasses: 9 }).minutesPerClass).toBe(30);
    expect(timeSavedEstimate({ minutesPerClass: Number.NaN, weeklyClasses: 9 })).toMatchObject({ minutesPerClass: 0, weeklyHours: 0 });
    expect(timeSavedEstimate({ minutesPerClass: 0, weeklyClasses: 9 }).text).toBe('Enter the minutes you save per class to see your estimate.');
  });
  it('singular wording, no "About 0 hours", and the caps are named (QA on #465)', () => {
    expect(timeSavedEstimate({ minutesPerClass: 1, weeklyClasses: 1 }).text).toBe('Less than 0.1 hours a week, by your estimate (1 minute × 1 class).');
    expect(timeSavedEstimate({ minutesPerClass: 10, weeklyClasses: 0 }).text).toBe('Add your classes to see your estimate.');
    const capped = timeSavedEstimate({ minutesPerClass: 45, weeklyClasses: 1000 });
    expect([capped.minutesPerClass, capped.weeklyClasses, capped.adjusted]).toEqual([30, 200, ['minutesPerClass', 'weeklyClasses']]);
    expect(timeSavedEstimate({ minutesPerClass: 10, weeklyClasses: 9 }).adjusted).toEqual([]);
  });
});
