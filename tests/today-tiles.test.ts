import { describe, expect, it } from 'vitest';
import { attendanceMetric, bellCount, bellState, childrenUpdatedMetric, feesMetric, nextClass, tileKeysFor } from '../src/today/todayTiles';
import type { Invoice } from '../src/fees/model';

const now = new Date('2026-12-01T06:00:00Z');
const st = (id: string, archived_at: string | null = null) => ({ id, name: id, age_years: 6, archived_at }) as never;
const en = (student_id: string) => ({ student_id, batch_id: 'b1', starts_on: '2026-01-01', ends_on: null }) as never;
const inv = (o: Partial<Invoice>) => ({ id: 'i', amount_paise: 100000, paid_paise: 0, voided_at: null, ...o }) as Invoice;

describe('Today stat tiles', () => {
  it('shows Fees collected to Owner and Admin and hides it from Coach', () => {
    expect(tileKeysFor('Owner')).toEqual(['fees', 'att', 'upd']);
    expect(tileKeysFor('Admin')).toEqual(['fees', 'att', 'upd']);
    expect(tileKeysFor('Coach')).toEqual(['att', 'upd']);
  });
  it('children updated = active children with recorded feedback in 7 days', () => {
    const m = childrenUpdatedMetric([st('a'), st('b'), st('c'), st('gone', '2026-11-01')], [en('a'), en('b'), en('c'), en('gone')],
      [{ id: 'o1', status: 'recorded', recorded_at: '2026-11-30T00:00:00Z' }] as never, [{ observation_id: 'o1', student_id: 'a' }] as never, 'Asia/Kolkata', now);
    expect(m).toMatchObject({ available: true, value: '33%', src: '1 of 3 children', period: 'Last 7 days' });
    expect(m.def).toContain('does not measure parent reading');
  });
  it('children updated with no active children is "No data", not 0%', () => {
    expect(childrenUpdatedMetric([], [], [], [], 'Asia/Kolkata', now)).toMatchObject({ available: true, value: 'No data' });
  });
  it('children updated whose feedback failed to load is unavailable, not 0%', () => {
    expect(childrenUpdatedMetric([st('a')], [en('a')], [], [], 'Asia/Kolkata', now, true)).toMatchObject({ available: false, value: 'Not available' });
  });
  it('fees collected = paid / invoiced, capped per invoice, voided excluded', () => {
    const m = feesMetric([inv({ paid_paise: 50000 }), inv({ paid_paise: 150000 }), inv({ voided_at: 'x', paid_paise: 0 })], 'December 2026');
    expect(m).toMatchObject({ available: true, value: '75%', period: 'December 2026' });
    expect(m.src).toContain('2 invoices');
    expect(feesMetric([inv({ paid_paise: 25000 })], 'December 2026').value).toBe('25%');
  });
  it('fees with no invoices is No data; failed load is honestly unavailable', () => {
    expect(feesMetric([], 'December 2026').value).toBe('No data');
    expect(feesMetric(null, 'December 2026')).toMatchObject({ available: false, value: 'Not available' });
  });
  it('attendance without a window is honestly not available', () => {
    expect(attendanceMetric()).toMatchObject({ available: false, value: 'Not available', key: 'att' });
  });
  it('next class is the earliest scheduled future session, ignoring cancelled and past', () => {
    const s = (id: string, starts_at: string, status = 'scheduled') => ({ id, batch_id: 'b1', starts_at, status }) as never;
    const r = nextClass([s('p', '2026-11-30T10:00:00Z'), s('c', '2026-12-02T10:00:00Z', 'cancelled'), s('n2', '2026-12-04T10:00:00Z'), s('n1', '2026-12-03T10:00:00Z')], [{ id: 'b1', name: 'Colour Explorers' }] as never, now, 'Asia/Kolkata');
    expect(r).toMatchObject({ id: 'n1', batchName: 'Colour Explorers' });
    expect(nextClass([], [], now, 'Asia/Kolkata')).toBeNull();
  });
  it('bell count sums the Needs you items and is 0 when nothing waits', () => {
    expect(bellCount(4, 2)).toBe(6);
    expect(bellCount(0, 0)).toBe(0);
  });
});

describe('bell state', () => {
  const base = { academyId: 'a' as string | undefined, loadedFor: 'a' as string | null, error: false, feedbackError: false, feesError: false, feedbackChildren: 4, overdueStudents: 2 };
  it('first frame (nothing loaded yet) is loading, never zero', () => {
    expect(bellState({ ...base, loadedFor: null, feedbackChildren: 0, overdueStudents: 0 })).toBe('loading');
  });
  it('lists loaded for another academy are not trusted: loading again', () => {
    expect(bellState({ ...base, loadedFor: 'other', feedbackChildren: 0, overdueStudents: 0 })).toBe('loading');
  });
  it('loaded lists give the sum, and a true zero is 0', () => {
    expect(bellState(base)).toBe(6);
    expect(bellState({ ...base, feedbackChildren: 0, overdueStudents: 0 })).toBe(0);
  });
  it('any failure is error, even before loaded', () => {
    expect(bellState({ ...base, error: true })).toBe('error');
    expect(bellState({ ...base, feedbackError: true })).toBe('error');
    expect(bellState({ ...base, loadedFor: null, feesError: true })).toBe('error');
  });
  it('no academy is 0 (nothing to check)', () => {
    expect(bellState({ ...base, academyId: undefined })).toBe(0);
  });
});

describe('Attendance tile (real figure, last 30 days)', () => {
  const sess = (id: string, starts_at: string, status = 'scheduled') => ({ id, starts_at, status });
  const mk = (session_id: string, status: string, n = 1) => Array.from({ length: n }, () => ({ session_id, status }));
  const win = (sessions: ReturnType<typeof sess>[], marks: { session_id: string; status: string }[]) => ({ sessions, marks });
  it('present+late over present+late+absent; excused and unmarked left out', () => {
    const m = attendanceMetric(win([sess('s1', '2026-11-20T10:00:00Z')], [...mk('s1', 'present', 6), ...mk('s1', 'late', 1), ...mk('s1', 'absent', 3), ...mk('s1', 'excused', 4)]), now);
    expect(m).toMatchObject({ available: true, value: '70%', period: 'Last 30 days', key: 'att' });
    expect(m.src).toContain('7 attended');
    expect(m.src).toContain('3 absent');
    expect(m.src).toContain('4 excused');
    expect(m.src).toContain('1 class');
    expect(m.def).toContain('Excused');
  });
  it('cancelled, future and older-than-30-day classes are not counted', () => {
    const m = attendanceMetric(win([sess('c', '2026-11-20T10:00:00Z', 'cancelled'), sess('f', '2026-12-05T10:00:00Z'), sess('o', '2026-10-01T10:00:00Z'), sess('ok', '2026-11-25T10:00:00Z')],
      [...mk('c', 'absent', 5), ...mk('f', 'absent', 5), ...mk('o', 'absent', 5), ...mk('ok', 'present', 1)]), now);
    expect(m.value).toBe('100%');
  });
  it('failed load is Not available, never 0%', () => {
    expect(attendanceMetric(null, now)).toMatchObject({ available: false, value: 'Not available' });
    expect(attendanceMetric(undefined, now).value).toBe('Not available');
  });
  it('no data (no classes, or only excused marks) is No data, not 0%', () => {
    expect(attendanceMetric(win([], []), now)).toMatchObject({ available: true, value: 'No data' });
    expect(attendanceMetric(win([sess('s1', '2026-11-20T10:00:00Z')], mk('s1', 'excused', 2)), now).value).toBe('No data');
  });
  it('all absent is a real 0%', () => {
    expect(attendanceMetric(win([sess('s1', '2026-11-20T10:00:00Z')], mk('s1', 'absent', 2)), now).value).toBe('0%');
  });
  it('window opens at academy-local midnight 30 days back (boundary at 19:00 UTC) and uses the loader clock', () => {
    const late = new Date('2026-12-01T19:00:00Z'); // IST date Dec 2 -> window starts Nov 2 00:00 IST (2026-11-01T18:30Z)
    const sessions = [sess('in', '2026-11-01T18:45:00Z'), sess('out', '2026-11-01T18:00:00Z')];
    const marks = [...mk('in', 'present'), ...mk('out', 'absent', 3)];
    const m = attendanceMetric(win(sessions, marks), late);
    expect(m.value).toBe('100%'); expect(m.def).toContain('2026-11-02');
    // A window fixed by the loader wins over the render-time clock.
    const fixed = { ...win(sessions, marks), from: '2026-11-01T18:30:00.000Z', to: '2026-12-01T19:00:00.000Z', startDate: '2026-11-02' };
    expect(attendanceMetric(fixed, new Date('2027-06-01T00:00:00Z')).value).toBe('100%');
  });
});
