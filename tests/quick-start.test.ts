import { describe, expect, it } from 'vitest';
import { nextPlan, pendingStore, endTime, failureMessage, MAX_QUICK_CHILDREN, parseChildNames, runQuickStart, shouldOfferQuickStart, validateQuickStart, type Deps, type Plan } from '../src/quickstart/plan';
const ok = { batchName: 'Saturday Art', startTime: '16:30', childText: 'Aarav\nBela' };
const plan: Plan = { batchId: 'b', classId: 'c', childIds: ['k0', 'k1'], names: ['Aarav', 'Bela'], batchName: 'Saturday Art', startTime: '16:30' };
function deps(fail: string[] = []) { const calls: string[] = [];
  const d: Deps = {
    saveBatch: async id => { calls.push(`batch:${id}`); if (fail.includes('batch')) throw new Error('x'); },
    saveChild: async (id, _n, b) => { calls.push(`child:${id}@${b}`); if (fail.includes(`child:${id}`)) throw new Error('x'); },
    saveClass: async (id, b, s, e) => { calls.push(`class:${id}@${b} ${s}-${e}`); if (fail.includes('class')) throw new Error('x'); },
  }; return { d, calls }; }
describe('quick start rules (slice A)', () => {
  it('QS-01 a complete short form is valid', () => { expect(validateQuickStart(ok)).toBeNull(); });
  it('QS-02 blank class name, bad time, no children are each refused with a clear message', () => {
    expect(validateQuickStart({ ...ok, batchName: '  ' })).toMatch(/class name/);
    expect(validateQuickStart({ ...ok, startTime: '25:00' })).toMatch(/hours and minutes/);
    expect(validateQuickStart({ ...ok, startTime: '4pm' })).toMatch(/hours and minutes/);
    expect(validateQuickStart({ ...ok, childText: ' \n ' })).toMatch(/at least one child/);
  });
  it('QS-03 boundaries: 22:59 ok, 23:00 refused (class would cross midnight); 100/101 character names', () => {
    expect(validateQuickStart({ ...ok, startTime: '22:59' })).toBeNull(); expect(validateQuickStart({ ...ok, startTime: '23:00' })).toMatch(/before 23:00/);
    expect(parseChildNames('a'.repeat(100)).error).toBeNull(); expect(parseChildNames('a'.repeat(101)).error).toMatch(/100/);
  });
  it('QS-04 names split on lines only (a comma stays in the name), are trimmed; same names are all kept with a warning (S-03); max 12', () => {
    const dup = parseChildNames('Aarav\nbela\n  Bela \n\nChirag');
    expect(dup.names).toEqual(['Aarav', 'bela', 'Bela', 'Chirag']); expect(dup.warnings).toEqual(['Two children are called "bela". Both are added and never merged; tell them apart later.']);
    expect(parseChildNames('Aarav\nChirag').warnings).toEqual([]);
    expect(parseChildNames('Smith, John').names).toEqual(['Smith, John']);
    expect(parseChildNames(Array.from({ length: MAX_QUICK_CHILDREN }, (_, i) => `K${i}`).join('\n')).error).toBeNull();
    expect(parseChildNames(Array.from({ length: MAX_QUICK_CHILDREN + 1 }, (_, i) => `K${i}`).join('\n')).error).toMatch(/up to 12/);
  });
  it('QS-05 class ends one hour after it starts', () => { expect(endTime('16:30')).toBe('17:30'); expect(endTime('09:05')).toBe('10:05'); });
  it('QS-06 runs batch, then each child into that batch, then the class, in order', async () => {
    const { d, calls } = deps(); const r = await runQuickStart(plan, d);
    expect(r.failed).toBeNull(); expect(calls).toEqual(['batch:b', 'child:k0@b', 'child:k1@b', 'class:c@b 16:30-17:30']);
  });
  it('QS-07 a failure stops there and a retry continues without creating anything twice', async () => {
    const first = deps(['child:k1']); const r1 = await runQuickStart(plan, first.d);
    expect(r1.failed).toBe('child:1'); expect(first.calls).toEqual(['batch:b', 'child:k0@b', 'child:k1@b']);
    const second = deps(); const r2 = await runQuickStart(plan, second.d, r1.done);
    expect(r2.failed).toBeNull(); expect(second.calls).toEqual(['child:k1@b', 'class:c@b 16:30-17:30']);
  });
  it('QS-08 class failure after children keeps the children and says so', async () => {
    const { d } = deps(['class']); const r = await runQuickStart(plan, d); expect(r.failed).toBe('class'); expect(failureMessage('class')).toContain('children were added');
  });
  it('QS-09 offered only to a new coach with nothing loaded wrongly', () => {
    expect(shouldOfferQuickStart({ loading: false, error: false, students: 0, batches: 0 })).toBe(true);
    for (const o of [{ loading: true }, { error: true }, { students: 1 }, { batches: 1 }]) expect(shouldOfferQuickStart({ loading: false, error: false, students: 0, batches: 0, ...o })).toBe(false);
  });
});

describe('quick start retry safety (review findings 1-2)', () => {
  const input = { batchName: 'Saturday Art', startTime: '16:30', names: ['Aarav', 'Bela'] };
  const mk = (() => { let n = 0; return () => `id${n++}`; });
  it('QS-05 editing the form after a failure keeps the same ids, so nothing is created twice', () => {
    const a = nextPlan(null, input, mk()); const b = nextPlan(a, { ...input, batchName: 'Saturday Art ', names: ['Aarav', 'Bela', 'Chirag'] }, mk());
    expect(b.batchId).toBe(a.batchId); expect(b.classId).toBe(a.classId); expect(b.childIds.slice(0, 2)).toEqual(a.childIds); expect(b.childIds[2]).not.toBe(a.childIds[0]);
  });
  it('QS-05 a renamed child gets its own id; reordering keeps each child on its id', () => {
    const a = nextPlan(null, input, mk()); const b = nextPlan(a, { ...input, names: ['bela', 'Aarav'] }, mk());
    expect(b.childIds).toEqual([a.childIds[1], a.childIds[0]]);
  });
  it('QS-05 unfinished work survives leaving and returning to Today (store), and is cleared when done', () => {
    const plan = nextPlan(null, input, mk()); pendingStore.set('acad', { plan, done: new Set(['batch']) });
    expect(pendingStore.get('acad')?.plan.batchId).toBe(plan.batchId); expect(pendingStore.get('other')).toBeUndefined();
    pendingStore.clear('acad'); expect(pendingStore.get('acad')).toBeUndefined();
  });
});

describe('S-03 duplicate first names keep separate ids across a retry', () => {
  it('each child keeps its own id when the plan is rebuilt', () => {
    let n = 0; const id = () => `id${n++}`;
    const first = nextPlan(null, { batchName: 'Art', startTime: '16:30', names: ['Bela', 'Bela'] }, id);
    expect(new Set(first.childIds).size).toBe(2);
    const again = nextPlan(first, { batchName: 'Art', startTime: '16:30', names: ['Bela', 'Bela'] }, id);
    expect(again.childIds).toEqual(first.childIds);
  });
});

describe('S-03 class name already used', () => {
  it('a class name that already exists is refused (any case)', () => {
    const base = { batchName: 'Saturday Art', startTime: '16:30', childText: 'Aarav' };
    expect(validateQuickStart({ ...base, existingClassNames: ['saturday art'] })).toBe('A class with this name already exists.');
    expect(validateQuickStart({ ...base, existingClassNames: ['Sunday Clay'] })).toBeNull();
  });
});

// QA-DEF-2401: a server duplicate-name refusal on the batch step is reported as such, and nothing after it runs.
import { quickStartFailure } from '../src/quickstart/plan';
describe('QA-DEF-2401 duplicate class name', () => {
  it('QS-DUP-1 runQuickStart keeps the batch error; quickStartFailure maps 23505 to the duplicate copy', async () => {
    const calls: string[] = [];
    const d: Deps = { saveBatch: async () => { throw Object.assign(new Error('dup'), { code: '23505' }); }, saveChild: async id => { calls.push(id); }, saveClass: async id => { calls.push(id); } };
    const r = await runQuickStart(plan, d);
    expect(r.failed).toBe('batch'); expect(calls).toEqual([]);
    expect(quickStartFailure(r)).toBe('A class with this name already exists.');
  });
  it('QS-DUP-2 any other failure keeps the retry copy', async () => {
    const r = await runQuickStart(plan, deps(['class']).d);
    expect(quickStartFailure(r)).toBe(`${failureMessage('class')} Nothing is lost; tap again to continue.`);
  });
});
