// V6-R-28, V6-R-29, V6-FIX-11: the numbers behind the growth screens. Fictional schedules only.
import { describe, expect, it, vi } from 'vitest';
import { loadWeek, NO_WEEK, weekFacts, type WeekRows } from '../src/v6/growth/schedule';
import { snap, whatIf } from '../src/v6/growth/slide';

vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('../src/auth/AuthProvider', () => ({ useAuth: () => ({}) }));
const TZ = 'Asia/Kolkata', NOW = new Date('2026-12-21T04:11:00Z'); // Monday 9:41 in India
const at = (day: number, minutes: number) => new Date(Date.UTC(2026, 11, day) + (minutes - 330) * 60_000).toISOString();
/** A class of `batch` on each December day given, at a minute of the day. */
const on = (batch: string, days: number[], from: number, length = 60, status = 'scheduled'): WeekRows['sessions'] => days.map(d => ({ id: `${batch}${d}${from}`, batch_id: batch, starts_at: at(d, from), ends_at: at(d, from + length), status }));
const weekly = (first: number, every = 7) => [0, 1, 2, 3].map(i => first + i * every).filter(d => d <= 48);
const batches = ['a', 'b', 'c'].map(id => ({ id, name: `Fictional ${id}` }));
const facts = (sessions: WeekRows['sessions']) => weekFacts({ batches, sessions }, NOW, TZ);

describe('weekFacts', () => {
  it('one date alone is no weekly class: a workshop beside a weekly class adds nothing, and alone it is no rhythm (QA-DEF-13614)', () => {
    const plain = facts(on('a', weekly(21), 960)); expect(plain).toMatchObject({ sessions: 1, perMonth: 4, hoursYear: 52 });
    expect(facts([...on('a', weekly(21), 960), ...on('b', [26], 600)])).toEqual(plain); expect(facts([...on('a', weekly(21), 960), ...on('b', [26, 27], 600)])).toEqual(plain); expect(facts(on('b', [26], 600))).toEqual({ ...NO_WEEK, batches: 1, single: true }); expect(facts([])).toEqual(NO_WEEK);
  });
  it('V6’s own week: 9 a week, 39 a month, 468 hours, 3 batches, back to back, 36 to 42 a month', () => {
    const all = ['a', 'b', 'c'].flatMap((b, i) => [21, 23, 25].flatMap(d => on(b, weekly(d), 960 + i * 60)));
    expect(facts(all)).toEqual({ sessions: 9, rare: false, days: 3, batches: 3, perMonth: 39, hoursYear: 468, backToBack: true, low: 36, high: 42, weekdays: [1, 3, 5] });
  });
  it('nothing planned, only cancelled, only past, or only an archived batch: no numbers at all', () => {
    expect(facts([])).toEqual(NO_WEEK);
    expect(facts(on('a', weekly(22), 960, 60, 'cancelled'))).toEqual(NO_WEEK);
    expect(facts(on('a', [7, 14], 960))).toEqual(NO_WEEK);
    expect(facts(on('gone', weekly(22), 960))).toEqual(NO_WEEK);
  });
  it('a gap of 4 minutes or an overlap is back to back; 5 minutes is a buffer; the same hour on another day is not', () => {
    const pair = (second: number, day = 22) => facts([...on('a', weekly(22), 960), ...on('b', weekly(day), second)]).backToBack;
    expect([pair(1024), pair(990), pair(1025), pair(1020, 23)]).toEqual([true, true, false, false]);
  });
  it('a class every two weeks counts half and is not called one a week', () => {
    expect(facts(on('a', [22, 36], 960))).toMatchObject({ rare: true, perMonth: 2, hoursYear: 26, batches: 1 });
  });
  it('the days of the week that hold a class, Sunday as 0', () => { expect(facts([...on('a', weekly(22), 960), ...on('b', weekly(26), 600)]).weekdays).toEqual([2, 6]); expect(NO_WEEK.weekdays).toEqual([]); });
  it('days are the academy’s own: a late class is not moved to the next day', () => {
    expect(facts([...on('a', weekly(22), 1380, 30), ...on('b', weekly(22), 600)]).days).toBe(1);
  });
});
describe('loadWeek', () => {
  const client = (answer: (table: string) => unknown) => { const q = (t: string): any => new Proxy({}, { get: (_, k) => k === 'then' ? (ok: any, no: any) => Promise.resolve(answer(t)).then(ok, no) : () => q(t) }); return { from: q }; };
  const own = (_: string, read: () => any) => read();
  it('refuses to guess: no client, or either read failing, is an error and never an empty week', async () => {
    await expect(loadWeek('x', TZ, NOW, null, own as never)).rejects.toThrow();
    for (const bad of ['batches', 'class_sessions']) await expect(loadWeek('x', TZ, NOW, client(t => (t === bad ? { data: null, error: new Error('no') } : { data: [], error: null })), own as never)).rejects.toThrow('no');
  });
  it('a staff coach’s class names come from the staff list, never the table with fees', async () => {
    const asked: string[] = [];
    const w = await loadWeek('x', TZ, NOW, client(t => { asked.push(t); return { data: on('a', weekly(22), 960), error: null }; }), (async () => ({ data: [batches[0]], error: null })) as never);
    expect(asked).toEqual(['class_sessions']); expect(w.sessions).toBe(1);
  });
});
describe('the simulator', () => {
  it('multiplies only batches, students and fee; with no batch it counts one', () => { expect(whatIf(3, 12, 1500)).toEqual({ potential: 36, revenue: 54000 }); expect(whatIf(0, 12, 1500)).toEqual({ potential: 12, revenue: 18000 }); });
  it('snaps to a step inside the limits', () => { expect([snap(1549, 500, 5000, 100), snap(1551, 500, 5000, 100), snap(-9, 500, 5000, 100), snap(9999, 500, 5000, 100), snap(12.4, 4, 30, 1)]).toEqual([1500, 1600, 500, 5000, 12]); });
});
