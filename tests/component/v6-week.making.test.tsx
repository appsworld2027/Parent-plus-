// @vitest-environment happy-dom
// Review of 975c411e5, F1: what is being made is no draft any more, what was made is in the week, what was not made is a draft again, and all of it outlives a reload. Fictional data only.
import { beforeEach, describe, expect, test, vi } from 'vitest';
vi.mock('../../src/v6/week/service', () => ({ loadCoachFacts: async () => null }));
import { keptMaking, keptWeek } from '../../src/v6/week/kept';
import { begin, doubt, known, setWeek, settle, startOver, weekState } from '../../src/v6/week/store';
import { confirmWeek, type Visit } from '../../src/v6/week/confirm';
import { saveWeek, type SaveDeps } from '../../src/v6/week/save';
import { parseWeek } from '../../src/v6/week/week';

const [ART, CLAY, DANCE, POT] = parseWeek('Mon 4pm Art, Tue 5pm Clay, Wed 5pm Dance, Sat 10am Pottery'), names = (l: readonly { name: string }[]) => l.map(s => s.name).join();
const now = () => { const s = weekState(); return [names(s.week), names(s.making), names(s.saved)]; };
describe('the week while it is saved', () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); startOver('u'); });
  test('a sitting that began leaves the draft; added and removed meanwhile, the save touches neither', () => {
    setWeek([ART, CLAY, DANCE]); begin(ART); expect(now()).toEqual(['Clay,Dance', 'Art', '']);
    setWeek(w => [...w.filter(s => s !== CLAY), POT]); settle([ART], [ART]); expect(now()).toEqual(['Dance,Pottery', '', 'Art']);
  });
  test('one that could not be made is a draft again', () => { setWeek([ART, CLAY]); begin(ART); begin(CLAY); settle([ART, CLAY], [CLAY]); expect(now()).toEqual(['Art', '', 'Clay']); });
  test('closing the app during it: both are kept, and what is being made is not taken for a draft', async () => {
    setWeek([ART, CLAY]); begin(ART); await Promise.resolve(); expect(names(await keptWeek('u'))).toBe('Clay'); expect(names(await keptMaking('u'))).toBe('Art'); expect(await keptMaking('someone else')).toEqual([]);
    settle([ART], [ART]); setWeek([]); await Promise.resolve(); expect(await keptMaking('u')).toEqual([]); expect(await keptWeek('u')).toEqual([]);
  });
  test('after that, the classes that are there decide', () => { setWeek([DANCE]); begin(DANCE); setWeek([ART]); begin(ART); setWeek([CLAY]); known([{ ...ART, end: '18:00' }]); expect(now()).toEqual(['Dance,Clay', '', 'Art']); });
});

/** The academy: what is really there after the writes, which can be held back or refused. */
function academy() {
  const batches: { id: string; name: string; archived_at: null }[] = [], classes: { id: string; batch_id: string; starts_at: string; day: string }[] = [], waiting: (() => void)[] = [], on = { held: false, bad: '' };
  const deps: SaveDeps = { now: () => new Date('2026-12-23T04:30:00Z'), batches: async () => [...batches], sessionsFrom: async () => [...classes], holidays: async () => [], saveBatch: async (id, name) => { batches.push({ id, name, archived_at: null }); },
    saveClass: async d => { if (on.held) await new Promise<void>(ok => waiting.push(ok)); if (batches.find(b => b.id === d.batch)!.name === on.bad) throw new Error('line lost'); classes.push({ id: d.id, batch_id: d.batch, starts_at: new Date(`${d.startDate}T${d.startTime}:00+05:30`).toISOString(), day: `${batches.find(b => b.id === d.batch)!.name}` }); } };
  return { on, waiting, open: () => { on.held = false; waiting.splice(0).forEach(f => f()); }, count: (name: string) => classes.filter(c => c.day === name).length, made: () => [...new Set(classes.map(c => c.day))].sort().join(), ids: () => new Set(classes.map(c => c.id)).size === classes.length,
    visit() { const v: Visit = {}, screen = { here: true }; return { back: () => { screen.here = false; }, save: () => confirmWeek(v, () => screen.here, (week, how) => saveWeek('a', 'Asia/Kolkata', week, deps, how)) }; } };
}
const SIX = parseWeek('Mon 1pm Aqua, Mon 2pm Bells, Mon 3pm Craft, Mon 4pm Drums, Mon 5pm Easel, Mon 6pm Flute'), LAST = parseWeek('Tue 5pm Last');
describe('Back on Building while the week is saved, the whole way', () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); startOver('u'); });
  test('a class added meanwhile is kept and saved by the next save; nothing is made twice; the counts are of all that is there', async () => {
    const a = academy(), one = a.visit(); a.on.held = true; setWeek([ART, CLAY]); const job = one.save(); await expect.poll(() => a.waiting.length).toBe(2);
    one.back(); setWeek(w => [...w, POT]); a.open(); const first = await job; expect(first?.created).toHaveLength(2); expect(now()).toEqual(['Pottery', '', 'Art,Clay']); expect(names(weekState().untold)).toBe('Art,Clay');
    const second = await a.visit().save(); expect(second?.created).toHaveLength(1); expect([second?.classes, second?.sessions, second?.failed]).toEqual([3, 3, 0]); expect(now()).toEqual(['', '', 'Art,Clay,Pottery']); expect([a.count('Art'), a.count('Pottery'), a.ids()]).toEqual([8, 8, true]); expect(weekState().untold).toEqual([]);
  });
  test('a class removed meanwhile is not made', async () => {
    const a = academy(), one = a.visit(); a.on.held = true; setWeek([...SIX, ...LAST]); const job = one.save(); await expect.poll(() => a.waiting.length).toBe(6); expect(names(weekState().week)).toBe('Last');
    one.back(); setWeek([]); a.open(); await job; expect(a.made()).toBe('Aqua,Bells,Craft,Drums,Easel,Flute'); expect(now()).toEqual(['', '', 'Aqua,Bells,Craft,Drums,Easel,Flute']);
  });
  test('Back and Confirm again at once: the second save waits for the first and makes only the rest', async () => {
    const a = academy(), one = a.visit(); a.on.held = true; setWeek([...SIX, ...LAST]); const job = one.save(); await expect.poll(() => a.waiting.length).toBe(6); one.back(); const again = a.visit().save(); a.open();
    expect((await job)?.created).toHaveLength(6); const r = await again; expect(r?.created).toHaveLength(1); expect([r?.classes, r?.failed]).toEqual([7, 0]); expect([a.count('Aqua'), a.count('Last'), a.ids()]).toEqual([8, 8, true]);
  });
  test('a write that fails after Back is a draft again, and the next save makes it', async () => {
    const a = academy(), one = a.visit(); a.on.held = true; a.on.bad = 'Clay'; setWeek([ART, CLAY]); const job = one.save(); await expect.poll(() => a.waiting.length).toBe(2); one.back(); a.open(); const r = await job;
    expect(r?.failed).toBe(1); expect(r?.created).toHaveLength(1); expect(now()).toEqual(['Clay', '', 'Art']); a.on.bad = ''; expect((await a.visit().save())?.classes).toBe(2); expect(a.count('Clay')).toBe(8);
  });
  test('Try again on the same screen asks for the whole week again and tells all of it', async () => {
    const a = academy(), one = a.visit(); a.on.bad = 'Clay'; setWeek([ART, CLAY]); expect((await one.save())?.failed).toBe(1); a.on.bad = ''; const r = await one.save(); expect([r?.failed, r?.classes, r?.created?.length]).toEqual([0, 2, 1]);
  });
  test('the classes cannot even be read: everything still waits; a week that was unsure after a reload is asked for again', async () => {
    const v: Visit = {}; setWeek([ART]); await expect(confirmWeek(v, () => true, async () => { throw new Error('offline'); })).rejects.toThrow('offline'); expect(now()).toEqual(['Art', '', '']);
    const a = academy(); begin(ART); doubt(); setWeek([CLAY]); expect((await a.visit().save())?.classes).toBe(2); expect(now()).toEqual(['', '', 'Art,Clay']);
  });
  test('nothing at all to save: the caller counts the classes that were given', async () => { expect(await confirmWeek({}, () => true, async () => { throw new Error('not asked'); })).toBeNull(); });
});
