// P280 finding 8: "tell us once". The weekly classes do not stop after eight weeks; cancelled and moved dates stay as the coach left them.
import { describe, expect, test } from 'vitest';
import { saveWeek, type SaveDeps } from '../src/v6/week/save';
import { topUpWeek } from '../src/v6/week/topUp';
import { parseWeek } from '../src/v6/week/week';

type Row = { id: string; batch_id: string; starts_at: string; ends_at: string; status: string; room?: string | null };
// Wednesday 23 December 2026, 10:00 in India.
const START = Date.parse('2026-12-23T04:30:00Z'), DAY = 86_400_000;
function world() {
  let now = START;
  const batches: { id: string; name: string; archived_at: string | null }[] = [], classes = new Map<string, Row>();
  let writes = 0, fail = 0, refused = '';
  const deps: SaveDeps & { sessionsBetween(from: string): Promise<Row[]> } = {
    now: () => new Date(now), batches: async () => batches, holidays: async () => [],
    sessionsFrom: async () => [...classes.values()], sessionsBetween: async () => [...classes.values()].map(c => ({ ...c })),
    saveBatch: async (id, name) => { batches.push({ id, name, archived_at: null }); },
    saveClass: async d => { if (++writes === fail) throw new Error('line lost'); if (batches.find(b => b.id === d.batch)!.name === refused) throw new Error('refused'); classes.set(d.id, { id: d.id, batch_id: d.batch, status: 'scheduled', room: d.room,
      starts_at: new Date(`${d.startDate}T${d.startTime}:00+05:30`).toISOString(), ends_at: new Date(`${d.endDate}T${d.endTime}:00+05:30`).toISOString() }); },
  };
  const dates = (hhmm = '16:00') => [...classes.values()].filter(c => c.starts_at === new Date(`${c.starts_at.slice(0, 10)}T${hhmm}:00+05:30`).toISOString()).map(c => c.starts_at.slice(0, 10)).sort();
  return { deps, batches, classes, dates, later: (days: number) => { now += days * DAY; }, writes: () => writes, breakOn: (n: number) => { fail = writes + n; }, refuse: (name: string) => { refused = name; },
    save: (text: string) => saveWeek('academy-1', 'Asia/Kolkata', parseWeek(text), deps), top: () => topUpWeek('academy-1', 'Asia/Kolkata', deps) };
}

describe('the weekly timetable is kept topped up', () => {
  test('opened again while a class runs: the one of today is made; one that has ended today is not (P377)', async () => {
    const w = world(); await w.save('Wed 9:30am Art, Wed 9am Clay'); expect([w.dates('09:30').at(-1), w.dates('09:00').at(-1)]).toEqual(['2027-02-10', '2027-02-10']);
    w.later(56); await w.top(); expect(w.dates('09:30')).toContain('2027-02-17'); expect(w.dates('09:00')).not.toContain('2027-02-17'); expect(w.dates('09:00')).toContain('2027-02-24');
  });
  test('a month later there are eight weeks ahead again, and nothing is doubled', async () => {
    const w = world(); await w.save('Mon 4pm Art'); expect(w.dates().at(-1)).toBe('2027-02-15');
    w.later(30); await w.top();
    expect(w.dates().at(-1)).toBe('2027-03-15'); expect(new Set(w.dates()).size).toBe(w.dates().length);
    const before = w.writes(); await w.top(); expect(w.writes()).toBe(before);
  });
  test('a public holiday is planned like any other date, as in the first eight weeks: the coach cancels it if there is no class', async () => {
    const w = world(); await w.save('Sat 4pm Art');
    for (let i = 0; i < 8; i++) { w.later(30); await w.top(); }
    expect(w.dates()).toContain('2027-10-02'); // Gandhi Jayanti, a Saturday
  });
  test('later weeks keep the place of the class', async () => {
    const w = world(); await w.save('Mon 4pm Art at Kothrud'); w.later(30); await w.top(); const last = [...w.classes.values()].sort((a, b) => a.starts_at.localeCompare(b.starts_at)).at(-1)!;
    expect([last.starts_at.slice(0, 10), last.room]).toEqual(['2027-03-15', 'Kothrud']);
  });
  test('a cancelled date stays cancelled and a moved one stays moved, also the last one', async () => {
    const w = world(); await w.save('Mon 4pm Art');
    const all = [...w.classes.values()].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    const cancelled = all[5], moved = all.at(-1)!;
    cancelled.status = 'cancelled'; moved.starts_at = '2027-02-16T12:00:00.000Z'; moved.ends_at = '2027-02-16T13:00:00.000Z';
    w.later(30); await w.top();
    expect(w.classes.get(cancelled.id)!.status).toBe('cancelled'); expect(w.classes.get(moved.id)!.starts_at).toBe('2027-02-16T12:00:00.000Z');
    expect(w.dates()).not.toContain('2027-02-15'); expect(w.dates().at(-1)).toBe('2027-03-15');
  });
  test('a class moved to another day or time once does not become a second weekly class', async () => {
    const w = world(); await w.save('Mon 4pm Art');
    const one = [...w.classes.values()].sort((a, b) => a.starts_at.localeCompare(b.starts_at))[4];
    one.starts_at = '2027-01-23T12:30:00.000Z'; one.ends_at = '2027-01-23T13:30:00.000Z'; // a Saturday, 6 PM
    w.later(30); await w.top();
    expect([...w.classes.values()].filter(c => new Date(c.starts_at).getUTCDay() === 6)).toHaveLength(1);
  });
  test('when the coach gives a new time for a day, only the new time carries on', async () => {
    const w = world(); await w.save('Mon 4pm Art'); w.later(14); await w.save('Mon 5pm Art'); w.later(30); await w.top();
    expect(w.dates('16:00').at(-1)).toBe('2027-02-15'); expect(w.dates('17:00').at(-1)! > '2027-03-01').toBe(true);
  });
  test('two classes on the same day both carry on, and so does a class after weeks away', async () => {
    const w = world(); await w.save('Mon 4pm Art, Mon 6pm Art'); w.later(70); await w.top();
    for (const at of ['16:00', '18:00']) expect(w.dates(at).at(-1)! > '2027-04-01').toBe(true);
    expect(w.dates().some(d => d > '2027-02-15' && d < '2027-03-03')).toBe(false); // nothing is invented for the past
  });
  test('an archived class stops; classes made some other way are left alone', async () => {
    const w = world(); await w.save('Mon 4pm Art');
    w.classes.set('by-hand', { id: 'by-hand', batch_id: w.batches[0].id, status: 'scheduled', starts_at: '2027-01-08T10:30:00.000Z', ends_at: '2027-01-08T11:30:00.000Z' });
    w.later(30); await w.top(); expect([...w.classes.values()].filter(c => new Date(c.starts_at).getUTCDay() === 5)).toHaveLength(1);
    w.batches[0].archived_at = '2027-01-22'; const before = w.writes(); w.later(30); await w.top(); expect(w.writes()).toBe(before);
  });
  test('a lost line is finished the next time', async () => {
    const w = world(); await w.save('Mon 4pm Art'); w.later(30); w.breakOn(2);
    await expect(w.top()).resolves.toMatchObject({ failed: 1 }); await w.top();
    expect(w.dates().at(-1)).toBe('2027-03-15'); expect(w.dates()).toContain('2027-03-01');
  });
  test('one class that is refused for good does not stop the others (QA-DEF-14990)', async () => {
    const w = world(); await w.save('Mon 4pm Art, Tue 5pm Clay'); w.later(30); w.refuse('Art'); await expect(w.top()).resolves.toMatchObject({ failed: 1 });
    expect(w.dates('16:00').at(-1)).toBe('2027-02-15'); expect(w.dates('17:00').at(-1)).toBe('2027-03-16');
  });
  test('two hours of one class on one day: one is refused once, after the other of that day was written, and still carries on (P316, W3)', async () => {
    for (const nth of [1, 2, 3, 4]) { const w = world(); await w.save('Mon 4pm Art, Mon 5pm Art'); w.later(30); w.breakOn(nth); await w.top(); w.later(7); await w.top(); w.later(7); await w.top(); for (const at of ['16:00', '17:00']) expect(w.dates(at).at(-1), `${at}, write ${nth}`).toBe('2027-03-29'); }
  });
  test('the same when the second hour was given weeks later', async () => {
    for (const nth of [1, 2, 3, 4]) { const w = world(); await w.save('Mon 4pm Art'); w.later(14); await w.top(); await w.save('Mon 5pm Art'); w.later(30); w.breakOn(nth); await w.top(); w.later(1); await w.top(); w.later(7); await w.top(); for (const at of ['16:00', '17:00']) expect(w.dates(at).at(-1), `${at}, write ${nth}`).toBe('2027-04-05'); }
  });
  test('an hour that is refused for good does not stop the other hour of that day for long', async () => {
    const w = world(); await w.save('Mon 4pm Art'); w.later(14); await w.top(); await w.save('Mon 5pm Art'); const good = w.deps.saveClass; w.deps.saveClass = async d => { if (d.startTime === '16:00') throw new Error('refused'); await good(d); };
    for (let i = 0; i < 16; i++) { w.later(7); await w.top(); } expect(w.dates('17:00').at(-1)! > '2027-06-15').toBe(true); expect(w.dates('17:00').length).toBeGreaterThan(20);
  });
  test('a time that was replaced stays so, also after four months away, when its first weeks are no longer read', async () => {
    const w = world(); await w.save('Mon 4pm Art'); w.later(14); await w.save('Mon 5pm Art'); w.later(120); await w.top(); expect(w.dates('16:00').at(-1)).toBe('2027-02-15'); expect(w.dates('17:00').at(-1)! > '2027-06-01').toBe(true);
  });
  test('a class that Your week still calls unfinished is left to Confirm; the others are renewed (QA-DEF-14990)', async () => {
    const w = world(); await w.save('Mon 4pm Art, Mon 6pm Art, Tue 5pm Clay'); w.later(30); await topUpWeek('academy-1', 'Asia/Kolkata', w.deps, parseWeek('Mon 4pm art'));
    expect([w.dates('16:00').at(-1), w.dates('18:00').at(-1), w.dates('17:00').at(-1)]).toEqual(['2027-02-15', '2027-03-15', '2027-03-16']); await w.top(); expect(w.dates('16:00').at(-1)).toBe('2027-03-15');
  });
});
