// @vitest-environment happy-dom
// Review of 975c411e5, F1: what is being made is no draft any more, what was made is in the week, what was not made is a draft again, and all of it outlives a reload. Fictional data only.
import { beforeEach, describe, expect, test, vi } from 'vitest';
vi.mock('../../src/v6/week/service', () => ({ loadCoachFacts: async () => null }));
import { keptMaking, keptWeek } from '../../src/v6/week/kept';
import { begin, doubt, firstSaid, known, setWeek, settle, startOver, weekState } from '../../src/v6/week/store';
import { confirmWeek, type Visit } from '../../src/v6/week/confirm';
import { lookWeek, saveWeek, type SaveDeps } from '../../src/v6/week/save';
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
  test('after that, the classes that are there decide', () => { setWeek([DANCE]); begin(DANCE); setWeek([ART]); begin(ART); setWeek([CLAY]); known([{ ...ART, end: '18:00' }], []); expect(now()).toEqual(['Dance,Clay', '', 'Art']); });
  test('one with some of its weeks is no draft and not made: it is kept as unfinished, also on the device, until a save finishes it', async () => {
    setWeek([ART, CLAY]); begin(ART, true); settle([ART, CLAY], [], [ART]); expect([...now(), names(weekState().unfinished)]).toEqual(['Clay', '', '', 'Art']); await Promise.resolve(); expect((await keptMaking('u')).map(s => [s.name, s.owed])).toEqual([['Art', true]]);
    begin(weekState().unfinished[0]); expect(weekState().unfinished).toEqual([]); settle([ART], [ART]); expect([...now(), names(weekState().unfinished)]).toEqual(['Clay', '', 'Art', '']); expect(weekState().saved[0].owed).toBeUndefined();
  });
});

/** The academy: what is really there after the writes, which can be held back or refused. */
function academy() {
  const batches: { id: string; name: string; archived_at: null }[] = [], classes: { id: string; batch_id: string; starts_at: string; day: string }[] = [], waiting: (() => void)[] = [], on = { held: false, bad: '', refuse: (_start: string, _nth: number) => false }, tried: Record<string, number> = {};
  const deps: SaveDeps = { now: () => new Date('2026-12-23T04:30:00Z'), batches: async () => [...batches], sessionsFrom: async () => [...classes], holidays: async () => [], saveBatch: async (id, name) => { batches.push({ id, name, archived_at: null }); },
    saveClass: async d => { if (on.held) await new Promise<void>(ok => waiting.push(ok)); if (batches.find(b => b.id === d.batch)!.name === on.bad) throw new Error('line lost'); tried[d.startTime] = (tried[d.startTime] ?? 0) + 1; if (on.refuse(d.startTime, tried[d.startTime])) throw new Error('refused'); classes.push({ id: d.id, batch_id: d.batch, starts_at: new Date(`${d.startDate}T${d.startTime}:00+05:30`).toISOString(), day: `${batches.find(b => b.id === d.batch)!.name}` }); } };
  return { on, deps, waiting, at: (start: string) => classes.filter(c => new Date(Date.parse(c.starts_at) + 19_800_000).toISOString().slice(11, 16) === start).length, look: async () => { const r = await lookWeek('a', 'Asia/Kolkata', weekState().making, deps); known(r.real ?? [], r.partly ?? []); return r; }, open: () => { on.held = false; waiting.splice(0).forEach(f => f()); }, count: (name: string) => classes.filter(c => c.day === name).length, made: () => [...new Set(classes.map(c => c.day))].sort().join(), ids: () => new Set(classes.map(c => c.id)).size === classes.length,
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
    const a = academy(), one = a.visit(); a.on.held = true; setWeek([...SIX, ...LAST]); const job = one.save(); await expect.poll(() => a.waiting.length).toBe(6); one.back(); const again = a.visit().save(); await new Promise(ok => setTimeout(ok, 30)); expect(a.waiting.length).toBe(6); /* the second has begun nothing while the first still writes */ a.open();
    expect((await job)?.created).toHaveLength(6); const r = await again; expect(r?.created).toHaveLength(1); expect([r?.classes, r?.failed]).toEqual([7, 0]); expect([a.count('Aqua'), a.count('Last'), a.ids()]).toEqual([8, 8, true]);
  });
  test('a write that fails after Back is a draft again, and the next save makes it', async () => {
    const a = academy(), one = a.visit(); a.on.held = true; a.on.bad = 'Clay'; setWeek([ART, CLAY]); const job = one.save(); await expect.poll(() => a.waiting.length).toBe(2); one.back(); a.open(); const r = await job;
    expect(r?.failed).toBe(1); expect(r?.created).toHaveLength(1); expect(now()).toEqual(['Clay', '', 'Art']); a.on.bad = ''; expect((await a.visit().save())?.classes).toBe(2); expect(a.count('Clay')).toBe(8);
  });
  test('Try again on the same screen asks for the whole week again and tells all of it', async () => {
    const a = academy(), one = a.visit(); a.on.bad = 'Clay'; setWeek([ART, CLAY]); expect((await one.save())?.failed).toBe(1); a.on.bad = ''; const r = await one.save(); expect([r?.failed, r?.classes, r?.created?.length]).toEqual([0, 2, 1]);
  });
  test('Try again twice on the same screen: a class finished by the first is not told of by the second', async () => {
    const a = academy(), one = a.visit(); a.on.refuse = (start, n) => start === '16:00' && n === 3; setWeek([ART, CLAY]); await one.save(); one.back(); const two = a.visit(); a.on.bad = 'Clay'; setWeek(w => [...w, DANCE]); a.on.refuse = start => start === '17:00'; a.on.bad = '';
    const first = await two.save(); expect(first?.created?.map(c => c.start)).toEqual(['16:00']); a.on.refuse = () => false; expect((await two.save())?.created?.map(c => c.start)).toEqual(['17:00']);
  });
  test('the classes cannot even be read: everything still waits; a week that was unsure after a reload is asked for again', async () => {
    const v: Visit = {}; setWeek([ART]); await expect(confirmWeek(v, () => true, async () => { throw new Error('offline'); })).rejects.toThrow('offline'); expect(now()).toEqual(['Art', '', '']);
    const a = academy(); begin(ART); doubt(); setWeek([CLAY]); expect((await a.visit().save())?.classes).toBe(2); expect(now()).toEqual(['', '', 'Art,Clay']);
  });
  for (const [what, words] of [['the same name on the same day', 'Mon 4pm Art, Mon 6pm Art'], ['different names', 'Mon 4pm Art, Mon 6pm Clay']] as const) for (const nth of [3, 1]) for (const reload of [false, true])
    test(`${what}, week ${nth} of the first refused, Back${reload ? ', opened again' : ''}, Confirm: every week of both is there, none twice, each told once`, async () => {
      const a = academy(), one = a.visit(); a.on.refuse = (start, n) => start === '16:00' && n === nth; setWeek(parseWeek(words)); const first = await one.save(); expect(first?.failed).toBe(1); one.back();
      expect([a.at('16:00'), a.at('18:00')]).toEqual([nth - 1, 8]); const left = () => [weekState().week, weekState().unfinished].map(l => l.map(s => s.start).join()); expect(left()).toEqual(nth === 1 ? ['16:00', ''] : ['', '16:00']); expect(first?.created?.map(c => c.start)).toEqual(['18:00']);
      if (reload) { await Promise.resolve(); const week = await keptWeek('u'), making = await keptMaking('u'); startOver('u'); setWeek(week); making.forEach(s => begin(s)); doubt(); await a.look(); expect(left()).toEqual(nth === 1 ? ['16:00', ''] : ['', '16:00']); }
      const second = await a.visit().save(); expect([a.at('16:00'), a.at('18:00'), a.ids(), second?.failed]).toEqual([8, 8, true, 0]); expect(second?.created?.map(c => c.start)).toEqual(['16:00']); if (!reload) expect(second?.sessions).toBe(2); expect(left()).toEqual(['', '']);
    });
  test('the app closed after four writes: opened again, both are unfinished, and Confirm makes the rest', async () => {
    const a = academy(); let n = 0; a.on.refuse = () => ++n > 4; const one = a.visit(); setWeek(parseWeek('Mon 4pm Art, Mon 6pm Art')); let kept: Awaited<ReturnType<typeof keptMaking>> = []; const job = one.save(); await expect.poll(() => n).toBeGreaterThan(3); kept = await keptMaking('u'); await job;
    startOver('u'); kept.forEach(s => begin(s)); doubt(); await a.look(); expect(weekState().unfinished.map(s => s.start).sort()).toEqual(['16:00', '18:00']); a.on.refuse = () => false; const r = await a.visit().save(); expect([a.at('16:00'), a.at('18:00'), a.ids(), r?.created?.length, r?.sessions]).toEqual([8, 8, true, 2, 2]);
  });
  test('closed when all was written but nothing noted yet: opened again it is made, and still told of once', async () => {
    const a = academy(), one = a.visit(); setWeek([ART]); a.on.held = true; const job = one.save(); await expect.poll(() => a.waiting.length).toBe(1); const kept = await keptMaking('u'); a.open(); await job; startOver('u'); kept.forEach(s => begin(s)); doubt();
    expect((await a.look()).created).toHaveLength(1); expect([...now(), names(weekState().unfinished)]).toEqual(['', '', 'Art', '']);
  });
  test('where the waiting students went is told by the save that tells the rest', async () => {
    const v = [{}, {}] as Visit[]; setWeek([ART, CLAY]); const base = { classes: 1, sessions: 1, failed: 0, error: null }; await confirmWeek(v[0], () => false, async () => { begin(ART); return { ...base, real: [ART], stopped: true as const, grouped: { name: 'Art', count: 3 } }; });
    expect((await confirmWeek(v[1], () => true, async () => ({ ...base, real: [CLAY] })))?.grouped).toEqual({ name: 'Art', count: 3 });
  });
  test('nothing at all to save: the caller counts the classes that were given', async () => { expect(await confirmWeek({}, () => true, async () => { throw new Error('not asked'); })).toBeNull(); });
  test('the answer of a write is lost and nobody can look: the class stays in doubt, no draft that could be removed while a date of it is there (QA-DEF-14996)', async () => {
    setWeek([ART, CLAY]); const base = { classes: 2, sessions: 2, failed: 1, error: null }; await confirmWeek({}, () => true, async () => { begin(ART, true); begin(CLAY, true); return { ...base, real: [CLAY], partly: [], unseen: [ART] }; });
    expect([...now(), weekState().unsure]).toEqual(['', 'Art', 'Clay', true]); await Promise.resolve(); expect(names(await keptMaking('u'))).toBe('Art');
  });
  test('holidays on every date: the class waits, and is not in what is counted (QA-DEF-14992)', async () => {
    setWeek([ART, CLAY]); const r = await confirmWeek({}, () => true, async () => ({ classes: 1, sessions: 1, failed: 0, error: null, real: [CLAY], holiday: [ART] })); expect([r?.classes, r?.sessions]).toEqual([1, 1]); expect(now()).toEqual(['Art', '', 'Clay']);
  });
});
describe('students who wait for a class (QA-DEF, backlog A6)', () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); startOver('u'); });
  test('the first class said keeps them, whichever class a later save makes first', async () => {
    const a = academy(); let waiting = ['s1', 's2']; const into: string[] = []; Object.assign(a.deps, { ungrouped: async () => waiting, enrol: async (id: string, s: string[]) => { into.push(`${(await a.deps.batches()).find(b => b.id === id)!.name}:${s.length}`); waiting = []; } });
    a.on.bad = 'Art'; const good = a.deps.saveBatch; a.deps.saveBatch = async (id, name) => { if (name === a.on.bad) throw new Error('refused'); await good(id, name); };
    const one = a.visit(); setWeek([ART, CLAY]); await one.save(); one.back(); expect(into).toEqual([]);
    await saveWeek('a', 'Asia/Kolkata', [POT], a.deps, { byHand: true, into: firstSaid() }); expect(into).toEqual([]); // "Add a class" from an empty day, while Art waits
    a.on.bad = ''; setWeek([DANCE, ...weekState().week]); const r = await a.visit().save(); expect(into).toEqual(['Art:2']); expect(r?.grouped).toEqual({ name: 'Art', count: 2 }); expect(firstSaid()).toBeUndefined();
  });
  test('taken off the week, it keeps nobody', async () => {
    const a = academy(); const into: string[] = []; Object.assign(a.deps, { ungrouped: async () => ['s1'], enrol: async (id: string) => { into.push((await a.deps.batches()).find(b => b.id === id)!.name); } });
    a.deps.saveBatch = async () => { throw new Error('refused'); }; const one = a.visit(); setWeek([ART, CLAY]); await one.save(); one.back(); setWeek([CLAY]); expect(firstSaid()).toBeUndefined();
  });
  test('the first class has only holidays: they go into the first that is made (P316, W2)', async () => {
    const a = academy(); const into: string[] = []; Object.assign(a.deps, { ungrouped: async () => into.length ? [] : ['s1', 's2'], enrol: async (id: string) => { into.push((await a.deps.batches()).find(b => b.id === id)!.name); }, holidays: async () => Array.from({ length: 9 }, (_, i) => new Date(Date.UTC(2026, 11, 21 + i * 7)).toISOString().slice(0, 10)) });
    setWeek([ART, CLAY]); const r = await a.visit().save(); expect(into).toEqual(['Clay']); expect([r?.grouped, r?.holiday?.map(s => s.name)]).toEqual([{ name: 'Clay', count: 2 }, ['Art']]);
  });
  test('and when that one is refused at first, they wait for it, not for the one with the holidays', async () => {
    const a = academy(); const into: string[] = [], good = a.deps.saveBatch; let bad = true; Object.assign(a.deps, { ungrouped: async () => into.length ? [] : ['s1'], enrol: async (id: string) => { into.push((await a.deps.batches()).find(b => b.id === id)!.name); }, holidays: async () => Array.from({ length: 9 }, (_, i) => new Date(Date.UTC(2026, 11, 21 + i * 7)).toISOString().slice(0, 10)), saveBatch: async (id: string, name: string) => { if (bad) throw new Error('refused'); await good(id, name); } });
    setWeek([ART, CLAY, DANCE]); const one = a.visit(); await one.save(); one.back(); bad = false; setWeek(w => [...w].reverse()); await a.visit().save(); expect(into).toEqual(['Clay']);
  });
});
