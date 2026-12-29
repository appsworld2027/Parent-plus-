// V6-ACT-34: Confirm my week saves real batches and weekly classes once. Double tap, retry and holidays.
import { describe, expect, test } from 'vitest';
import { lookWeek, saveWeek, stableId, type SaveDeps } from '../src/v6/week/save';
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
    expect(r).toEqual({ partly: [], real: parseWeek('Mon Fri 4pm Beginners, Mon 5pm Advanced, Tue 6pm Beginners').sort((a, b) => ['16:00Beginners', '17:00Advanced', '18:00Beginners'].indexOf(a.start + a.name) - ['16:00Beginners', '17:00Advanced', '18:00Beginners'].indexOf(b.start + b.name)), classes: 3, sessions: 4, failed: 0, error: null, startsLater: null, created: [['Beginners', 0, '16:00'], ['Beginners', 4, '16:00'], ['Advanced', 0, '17:00'], ['Beginners', 1, '18:00']].map(([name, day, start]) => ({ batch: w.batches.find(b => b.name === name)!.id, day, start })) });
    expect(w.batches.map(b => b.name)).toEqual(['Beginners', 'Advanced']);
    // 8 Mondays and 8 Fridays at 4, 8 Mondays at 5, 8 Tuesdays at 6. V6 knows no exception for a public holiday: the coach cancels that date if there is no class.
    expect(w.classes.size).toBe(32);
    expect([...w.classes.values()].map(c => c.startDate)).toEqual(expect.arrayContaining(['2026-12-25', '2027-01-26']));
  });
  test('a class of today that has ended is not made; one still to come or running now is (P377)', async () => {
    const w = world(), r = await save(w.deps, 'Wed 8:15am Ended, Wed 9am Just ended, Wed 9:30am Running, Wed 4pm Later');
    const today = [...w.classes.values()].filter(c => c.startDate === '2026-12-23');
    expect(today.map(c => [c.startTime, c.endTime]).sort()).toEqual([['09:30', '10:30'], ['16:00', '17:00']]); expect(r.failed).toBe(0); expect(w.classes.size).toBe(30);
  });
  test('a class running now starts today, so no later first date is told', async () => { expect((await save(world().deps, 'Wed 9:30am Running')).startsLater).toBeNull(); });
  test('an hour already gone today: the first date is told; later today or another day is not', async () => {
    expect((await save(world().deps, 'Wed 9am Early')).startsLater).toEqual({ day: 'Wed', date: '2026-12-30' });
    expect((await save(world().deps, 'Wed 4pm Later')).startsLater).toBeNull(); expect((await save(world().deps, 'Mon 9am Art')).startsLater).toBeNull();
    expect((await save(world({ holidays: async () => ['2026-12-30'] }).deps, 'Wed 9am Early')).startsLater).toEqual({ day: 'Wed', date: '2027-01-06' });
  });
  test('the coach’s own holidays are respected', async () => {
    const w = world({ holidays: async () => ['2026-12-28'] }); await save(w.deps, 'Mon 4pm Art');
    expect(w.classes.size).toBe(7);
  });
  test('each class is saved with the place said for it; without one there is none', async () => {
    const rooms: string[] = [], w = world(), good = w.deps.saveClass; w.deps.saveClass = async d => { rooms.push(`${d.startDate} ${d.room}`); await good(d); };
    await save(w.deps, 'Mon 4pm Art at Kothrud, Wed 4pm Art at Baner, Thu 4pm Clay'); expect(w.batches).toHaveLength(2); expect(rooms).toEqual(expect.arrayContaining(['2026-12-28 Kothrud', '2026-12-30 Baner', '2026-12-24 ']));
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

// P280 finding 9: "Turn them into a class. Tell us when you teach and we group everyone." Students added without a class are put in it.
describe('students who have no class yet', () => {
  function withStudents(ids: string[], over: Partial<SaveDeps> = {}) {
    const enrolled: [string, string[]][] = [];
    const w = world({ ungrouped: async () => (enrolled.length ? [] : ids), enrol: async (batch, students) => { enrolled.push([batch, students]); }, ...over });
    return { ...w, enrolled };
  }
  test('are all enrolled in the class the coach just described', async () => {
    const w = withStudents(['s1', 's2']); const r = await save(w.deps, 'Mon 4pm Art');
    expect(w.enrolled).toEqual([[w.batches[0].id, ['s1', 's2']]]); expect(r.grouped).toEqual({ name: 'Art', count: 2 }); expect(r.failed).toBe(0);
  });
  test('go to the first class said when there are several', async () => {
    const w = withStudents(['s1']); const r = await save(w.deps, 'Tue 5pm Clay, Mon 4pm Art');
    expect(w.enrolled).toEqual([[w.batches.find(b => b.name === 'Clay')!.id, ['s1']]]); expect(r.grouped).toEqual({ name: 'Clay', count: 1 });
  });
  test('nobody is moved when students already have classes, or when there are none', async () => {
    const w = withStudents([]); const r = await save(w.deps, 'Mon 4pm Art'); expect(w.enrolled).toEqual([]); expect(r.grouped).toBeUndefined();
  });
  test('a failed enrolment is reported, and trying again finishes it', async () => {
    let tries = 0; const done: string[][] = [];
    const w = world({ ungrouped: async () => (done.length ? [] : ['s1']), enrol: async (_b, s) => { if (++tries === 1) throw new Error('line lost'); done.push(s); } });
    expect((await save(w.deps, 'Mon 4pm Art')).failed).toBe(1);
    expect((await save(w.deps, 'Mon 4pm Art')).failed).toBe(0); expect(done).toEqual([['s1']]);
  });
});
describe('a class added by hand where one was moved away (QA-DEF-14602)', () => {
  const add = (deps: SaveDeps, text: string) => saveWeek('academy-1', 'Asia/Kolkata', parseWeek(text), deps, { byHand: true });
  const moved = async () => { const w = world(); await save(w.deps, 'Mon 4pm Beginners'); const one = [...w.classes.values()].find(c => c.startDate === '2027-01-04')!; classesAt(w, one.id, '2027-01-05'); return w; };
  const classesAt = (w: ReturnType<typeof world>, id: string, date: string) => { const c = w.classes.get(id)!; w.classes.set(id, { ...c, startDate: date, starts_at: new Date(`${date}T16:00:00+05:30`).toISOString() }); };
  test('is made on the empty date, beside the moved one, and only once', async () => {
    const w = await moved(); expect(w.classes.size).toBe(8);
    expect((await add(w.deps, 'Mon 4pm Beginners')).nothingNew).toBeUndefined();
    expect(w.classes.size).toBe(9); expect([...w.classes.values()].filter(c => c.startDate === '2027-01-04')).toHaveLength(1); expect([...w.classes.values()].filter(c => c.startDate === '2027-01-05')).toHaveLength(1);
    expect((await add(w.deps, 'Mon 4pm Beginners')).nothingNew).toBe(true); expect(w.classes.size).toBe(9);
  });
  test('says so when every class was there already', async () => { const w = world(); await save(w.deps, 'Mon 4pm Beginners'); expect((await add(w.deps, 'Mon 4pm Beginners')).nothingNew).toBe(true); expect(w.classes.size).toBe(8); });
  test('a new day fills no date the coach moved away from', async () => { const w = await moved(); const r = await add(w.deps, 'Mon Tue 5pm Beginners'); expect(r.nothingNew).toBeUndefined(); expect([...w.classes.values()].filter(c => c.startDate === '2027-01-04' && c.startTime === '16:00')).toEqual([]); });
  test('confirming the same week again leaves a moved class moved', async () => { const w = await moved(); await save(w.deps, 'Mon 4pm Beginners'); expect(w.classes.size).toBe(8); });
});
describe('what a save really made (V6-R-57): only that is told as set up', () => {
  const by = (text: string, way: 'voice' | 'manual') => parseWeek(text).map(s => ({ ...s, way })), put = (deps: SaveDeps, week: ReturnType<typeof by>) => saveWeek('academy-1', 'Asia/Kolkata', week, deps);
  test('every new weekly sitting once, with its class, day, hour and way', async () => {
    const w = world(), r = await put(w.deps, [...by('Mon Wed 4pm Art', 'voice'), ...by('Tue 5:30pm Clay', 'manual')]), id = (name: string) => w.batches.find(b => b.name === name)!.id;
    expect(r.created).toEqual([{ batch: id('Art'), day: 0, start: '16:00', way: 'voice' }, { batch: id('Art'), day: 2, start: '16:00', way: 'voice' }, { batch: id('Clay'), day: 1, start: '17:30', way: 'manual' }]);
  });
  test('an old class confirmed again by voice is not made, also when weeks are added to it; a new one beside it is', async () => {
    const w = world(); await put(w.deps, by('Mon 4pm Art', 'manual')); for (const [id, c] of [...w.classes].slice(4)) { if (c.startDate > '2027-01-10') w.classes.delete(id); }
    const again = await put(w.deps, by('Mon 4pm Art', 'voice')); expect(again.nothingNew).toBeUndefined(); expect(again.created).toEqual([]);
    expect((await put(w.deps, by('Mon 4pm Art, Mon 6pm Art, Fri 4pm Art', 'voice'))).created?.map(c => [c.day, c.start])).toEqual([[4, '16:00'], [0, '18:00']]);
  });
  test('a sitting of which no class could be saved is not there; the next try has it', async () => {
    const w = world(), good = w.deps.saveClass; w.deps.saveClass = async d => { if (d.startTime === '17:00') throw new Error('no'); await good(d); };
    expect((await put(w.deps, by('Mon 4pm Art, Mon 5pm Clay', 'voice'))).created?.map(c => c.start)).toEqual(['16:00']); w.deps.saveClass = good;
    expect((await put(w.deps, by('Mon 4pm Art, Mon 5pm Clay', 'voice'))).created?.map(c => c.start)).toEqual(['17:00']);
  });
});
describe('Back on Building while the week is being saved (review of 975c411e5, F1)', () => {
  /** Seven sittings: six are made at a time, so one has not begun when the first are on their way. */
  const SEVEN = 'Mon 4pm Art, Tue 4pm Art, Wed 4pm Art, Thu 4pm Art, Fri 4pm Art, Sat 4pm Art, Sun 4pm Clay';
  const held = () => { const waiting: (() => void)[] = [], w = world(), good = w.deps.saveClass; let open = false; w.deps.saveClass = async d => { if (!open) await new Promise<void>(ok => waiting.push(ok)); await good(d); }; return { ...w, waiting, open: () => { open = true; waiting.splice(0).forEach(f => f()); } }; };
  test('no sitting begins after it, those begun are finished whole, and a class that was not begun has no empty group', async () => {
    const w = held(); let here = true; const begun: string[] = [];
    const job = saveWeek('academy-1', 'Asia/Kolkata', parseWeek(SEVEN), w.deps, { go: () => here, begin: s => { begun.push(s.day); } });
    await expect.poll(() => w.waiting.length).toBe(6); here = false; w.open(); const r = await job;
    expect(begun).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']); expect(r.stopped).toBe(true); expect(r.failed).toBe(0); expect(r.real?.map(s => s.day)).toEqual(begun); expect(r.created).toHaveLength(6);
    expect(w.batches.map(b => b.name)).toEqual(['Art']); expect(w.classes.size).toBe(48);
    const second = await saveWeek('academy-1', 'Asia/Kolkata', parseWeek(SEVEN), w.deps); expect(second.created?.map(c => c.day)).toEqual([6]); expect(w.classes.size).toBe(56); expect(w.writes()).toBe(58);
  });
  test('the weeks of a sitting are made in the order of their dates and stop at the first that fails: it is not made yet, only begun, and is told of once, when the last week is there', async () => {
    const w = world(), good = w.deps.saveClass, asked: string[] = []; w.deps.saveClass = async d => { asked.push(d.startDate); if (asked.length === 3) throw new Error('line lost'); await good(d); };
    const r = await save(w.deps, 'Mon 4pm Art'); expect(asked).toEqual(['2026-12-28', '2027-01-04', '2027-01-11']); expect([...w.classes.values()].map(c => c.startDate)).toEqual(asked.slice(0, 2)); expect([r.real, r.partly?.map(s => s.name), r.failed, r.created]).toEqual([[], ['Art'], 1, []]);
    const owed = r.partly!; const again = await saveWeek('academy-1', 'Asia/Kolkata', owed, w.deps); expect([w.classes.size, asked.length, again.real?.length, again.partly, again.created?.length]).toEqual([8, 9, 1, [], 1]);
  });
  test('a class the coach had for long, with weeks missing, is finished and never told of as new', async () => {
    const w = world(); await save(w.deps, 'Mon 4pm Art'); [...w.classes.keys()].slice(3).forEach(id => w.classes.delete(id)); const good = w.deps.saveClass; w.deps.saveClass = async () => { throw new Error('line lost'); };
    const r = await save(w.deps, 'Mon 4pm Art'); expect([r.real, r.partly?.length, r.created]).toEqual([[], 1, []]); w.deps.saveClass = good; const again = await saveWeek('academy-1', 'Asia/Kolkata', r.partly!, w.deps); expect([w.classes.size, again.real?.length, again.created]).toEqual([8, 1, []]);
  });
  test('looking only: which are made, which have some weeks, which have none; nothing is written', async () => {
    const w = world(); await save(w.deps, 'Mon 4pm Art, Tue 5pm Clay'); [...w.classes.values()].filter(c => c.startTime === '17:00').slice(3).forEach(c => w.classes.delete(c.id)); const before = w.writes(), week = parseWeek('Mon 4pm Art, Tue 5pm Clay, Wed 6pm Dance').map(s => ({ ...s, owed: true as const }));
    const r = await lookWeek('academy-1', 'Asia/Kolkata', week, w.deps); expect([r.real?.map(s => s.name), r.partly?.map(s => s.name), r.created?.length, w.writes()]).toEqual([['Art'], ['Clay'], 1, before]);
  });
  test('students waiting go into the first class said, also when the coach goes back before a later one began', async () => {
    let waiting = ['s1', 's2']; const into: string[] = [], w = held(); w.deps.ungrouped = async () => waiting; w.deps.enrol = async (batch, list) => { into.push(`${w.batches.find(b => b.id === batch)!.name}:${list.length}`); waiting = []; };
    let here = true; const job = saveWeek('academy-1', 'Asia/Kolkata', parseWeek('Mon 1pm Aqua, Mon 2pm Bells, Mon 3pm Craft, Mon 4pm Drums, Mon 5pm Easel, Mon 6pm Flute, Tue 5pm Last'), w.deps, { go: () => here });
    await expect.poll(() => w.waiting.length).toBe(6); here = false; w.open(); const r = await job; expect([r.stopped, into, r.grouped]).toEqual([true, ['Aqua:2'], { name: 'Aqua', count: 2 }]);
    await saveWeek('academy-1', 'Asia/Kolkata', parseWeek('Tue 5pm Last'), w.deps); expect(into).toEqual(['Aqua:2']);
  });
  test('what could not be made is not real', async () => {
    const w = world(), good = w.deps.saveClass; w.deps.saveClass = async d => { if (d.startTime === '17:00') throw new Error('no'); await good(d); };
    expect((await save(w.deps, 'Mon 4pm Art, Mon 5pm Clay')).real?.map(s => s.name)).toEqual(['Art']);
  });
  test('two presses on the same week: it goes on while one of them wants it', async () => {
    const w = world(), week = parseWeek('Mon 4pm Art'), a = saveWeek('academy-1', 'Asia/Kolkata', week, w.deps, { go: () => false }), b = saveWeek('academy-1', 'Asia/Kolkata', week, w.deps); expect((await a).stopped).toBeUndefined(); expect((await b).real).toHaveLength(1);
  });
});
describe('holidays on every date (QA-DEF-14992)', () => {
  const MONDAYS = Array.from({ length: 8 }, (_, i) => new Date(Date.UTC(2026, 11, 28 + i * 7)).toISOString().slice(0, 10)), WEDNESDAYS = Array.from({ length: 8 }, (_, i) => new Date(Date.UTC(2026, 11, 23 + i * 7)).toISOString().slice(0, 10));
  test('no class is made, so none is counted or told of, and no empty group is left', async () => {
    const w = world({ holidays: async () => MONDAYS }), r = await save(w.deps, 'Mon 4pm Art, Tue 5pm Clay');
    expect([r.classes, r.sessions, r.failed, r.nothingNew]).toEqual([1, 1, 0, undefined]); expect(r.holiday?.map(s => s.name)).toEqual(['Art']); expect(r.real?.map(s => s.name)).toEqual(['Clay']); expect(r.created).toHaveLength(1); expect(w.batches.map(b => b.name)).toEqual(['Clay']);
  });
  test('an hour gone today and holidays after it: none is made either; one free date is enough for a class', async () => {
    expect((await save(world({ holidays: async () => WEDNESDAYS.slice(1) }).deps, 'Wed 9am Early')).holiday).toHaveLength(1); const r = await save(world({ holidays: async () => WEDNESDAYS.slice(2) }).deps, 'Wed 9am Early'); expect([r.holiday, r.classes]).toEqual([undefined, 1]);
  });
  test('a class that is there already is there, holidays or not', async () => { const w = world(); await save(w.deps, 'Mon 4pm Art'); w.deps.holidays = async () => MONDAYS; const r = await save(w.deps, 'Mon 4pm Art'); expect([r.holiday, r.nothingNew, r.classes]).toEqual([undefined, true, 1]); });
  test('waiting students go into the first class that is made', async () => { const into: string[] = [], w = world({ holidays: async () => MONDAYS, ungrouped: async () => ['s1'], enrol: async b => { into.push(b); } }); const r = await save(w.deps, 'Mon 4pm Art, Tue 5pm Clay'); expect(r.grouped).toEqual({ name: 'Clay', count: 1 }); expect(into).toEqual([w.batches[0].id]); });
});
describe('the write arrives and its answer is lost (QA-DEF-14996)', () => {
  const lost = () => { const w = world(), good = w.deps.saveClass; let n = 0; w.deps.saveClass = async d => { await good(d); if (++n === 1) throw new Error('line lost'); }; return w; };
  test('the schedule is looked at again: the class is begun, not missing, and the next save tells of it', async () => {
    const w = lost(), r = await save(w.deps, 'Mon 4pm Art'); expect(r.failed).toBe(1); expect(r.partly?.map(s => [s.name, s.owed])).toEqual([['Art', true]]); expect(r.unseen).toBeUndefined();
    const next = await saveWeek('academy-1', 'Asia/Kolkata', r.partly!, w.deps); expect(w.classes.size).toBe(8); expect(next.created).toHaveLength(1);
  });
  test('it cannot be looked at: that is said, and nothing is taken for missing', async () => { const w = lost(), read = w.deps.sessionsFrom; let n = 0; w.deps.sessionsFrom = async iso => { if (++n > 1) throw new Error('offline'); return read(iso); }; const r = await save(w.deps, 'Mon 4pm Art, Tue 5pm Clay'); expect(r.unseen?.map(s => s.name)).toEqual(['Art']); expect(r.partly).toEqual([]); expect(r.real?.map(s => s.name)).toEqual(['Clay']); });
  test('a write that was refused is not there', async () => { const w = world({ saveClass: async () => { throw new Error('no'); } }), r = await save(w.deps, 'Mon 4pm Art'); expect([r.partly, r.unseen]).toEqual([[], undefined]); });
});
