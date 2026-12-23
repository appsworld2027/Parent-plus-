// V6-ACT-34: Confirm my week saves real batches and weekly classes once. Double tap, retry and holidays.
import { describe, expect, test } from 'vitest';
import { saveWeek, stableId, type SaveDeps } from '../src/v6/week/save';
import { parseWeek } from '../src/v6/week/week';

// Wednesday 23 December 2026, 10:00 in India.
const NOW = new Date('2026-12-23T04:30:00Z');
function world(over: Partial<SaveDeps> = {}) {
  const batches: { id: string; name: string; archived_at: string | null }[] = [];
  const classes = new Map<string, { id: string; batch_id: string; starts_at: string; startDate: string; startTime: string; endTime: string }>();
  let writes = 0;
  const deps: SaveDeps = {
    now: () => NOW,
    batches: async () => batches.map(b => ({ ...b })),
    sessionsFrom: async () => [...classes.values()],
    holidays: async () => [],
    saveBatch: async (id, name) => { writes++; if (!batches.some(b => b.id === id)) batches.push({ id, name, archived_at: null }); },
    saveClass: async d => { writes++; classes.set(d.id, { id: d.id, batch_id: d.batch, starts_at: new Date(`${d.startDate}T${d.startTime}:00+05:30`).toISOString(), startDate: d.startDate, startTime: d.startTime, endTime: d.endTime }); },
    ...over,
  };
  return { deps, batches, classes, writes: () => writes };
}
const save = (deps: SaveDeps, text: string) => saveWeek('academy-1', 'Asia/Kolkata', parseWeek(text), deps);

test('ids are the same every time and shaped like a UUID', () => {
  expect(stableId('a', 'b')).toBe(stableId('a', 'b'));
  expect(stableId('a', 'b')).not.toBe(stableId('a', 'c'));
  expect(stableId('a', 'b')).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
});
describe('saveWeek', () => {
  test('one batch per class name, eight weeks of each weekly sitting', async () => {
    const w = world();
    const r = await save(w.deps, 'Mon Fri 4pm Beginners, Mon 5pm Advanced, Tue 6pm Beginners');
    expect(r).toEqual({ classes: 2, sessions: 4, failed: 0, error: null, startsLater: null });
    expect(w.batches.map(b => b.name)).toEqual(['Beginners', 'Advanced']);
    // 8 Mondays and 8 Fridays at 4, 8 Mondays at 5, 8 Tuesdays at 6. V6 knows no exception for a public holiday: the coach cancels that date if there is no class.
    expect(w.classes.size).toBe(32);
    expect([...w.classes.values()].map(c => c.startDate)).toEqual(expect.arrayContaining(['2026-12-25', '2027-01-26']));
  });
  test('a time already past today is not created as a class', async () => {
    const w = world(); await save(w.deps, 'Wed 9am Early, Wed 4pm Later');
    const today = [...w.classes.values()].filter(c => c.startDate === '2026-12-23');
    expect(today.map(c => c.startTime)).toEqual(['16:00']);
  });
  test('an hour already gone today: the first date is told; later today or another day is not', async () => {
    expect((await save(world().deps, 'Wed 9am Early')).startsLater).toEqual({ day: 'Wed', date: '2026-12-30' });
    expect((await save(world().deps, 'Wed 4pm Later')).startsLater).toBeNull(); expect((await save(world().deps, 'Mon 9am Art')).startsLater).toBeNull();
    expect((await save(world({ holidays: async () => ['2026-12-30'] }).deps, 'Wed 9am Early')).startsLater).toEqual({ day: 'Wed', date: '2027-01-06' });
  });
  test('the coach’s own holidays are respected', async () => {
    const w = world({ holidays: async () => ['2026-12-28'] }); await save(w.deps, 'Mon 4pm Art');
    expect(w.classes.size).toBe(7);
  });
  test('saving the same week again creates nothing new', async () => {
    const w = world(); await save(w.deps, 'Mon 4pm Art'); const before = w.writes();
    await save(w.deps, 'Mon 4pm Art');
    expect([w.batches.length, w.classes.size, w.writes()]).toEqual([1, 8, before]);
  });
  test('a double tap is one save', async () => {
    const w = world();
    const [a, b] = await Promise.all([save(w.deps, 'Mon 4pm Art'), save(w.deps, 'Mon 4pm Art')]);
    expect(a).toEqual(b); expect(w.writes()).toBe(9);
  });
  test('an active class of the same name is reused, not renamed or duplicated', async () => {
    const w = world(); w.batches.push({ id: 'mine', name: 'Art', archived_at: null });
    await save(w.deps, 'Mon 4pm art');
    expect(w.batches).toHaveLength(1); expect([...w.classes.values()].every(c => c.batch_id === 'mine')).toBe(true);
  });
  test('an archived class of the same name is left alone and a new one is made', async () => {
    const w = world(); w.batches.push({ id: stableId('academy-1', 'batch', 'art', 0), name: 'Art', archived_at: '2026-12-01' });
    const r = await save(w.deps, 'Mon 4pm Art');
    expect(r.failed).toBe(0); expect(w.batches).toHaveLength(2);
  });
  test('a failure is reported, and trying again finishes the job without copies', async () => {
    let calls = 0;
    const w = world(); const good = w.deps.saveClass;
    w.deps.saveClass = async d => { if (++calls === 3) throw new Error('line lost'); await good(d); };
    const first = await save(w.deps, 'Mon 4pm Art');
    expect(first.failed).toBe(1); expect(first.error).toBeInstanceOf(Error);
    const second = await save(w.deps, 'Mon 4pm Art');
    expect([second.failed, w.classes.size, w.batches.length]).toEqual([0, 8, 1]);
  });
  test('a refused batch stops its classes only', async () => {
    const w = world(); const good = w.deps.saveBatch;
    w.deps.saveBatch = async (id, name) => { if (name === 'Art') throw new Error('refused'); await good(id, name); };
    const r = await save(w.deps, 'Mon 4pm Art, Tue 4pm Clay');
    expect(r.failed).toBe(1); expect(w.classes.size).toBe(8);
  });
  test('a class the coach has since moved is not put back', async () => {
    const w = world(); await save(w.deps, 'Mon 4pm Art');
    const moved = [...w.classes.values()][0]; moved.starts_at = '2026-12-29T12:00:00.000Z'; moved.startTime = '17:30';
    await save(w.deps, 'Mon 4pm Art');
    expect(w.classes.get(moved.id)!.startTime).toBe('17:30');
  });
});
