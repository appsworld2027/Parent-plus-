import { describe, expect, it } from 'vitest';
import { endTime, failureMessage, MAX_QUICK_CHILDREN, parseChildNames, runQuickStart, shouldOfferQuickStart, validateQuickStart, type Deps, type Plan } from '../src/quickstart/plan';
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
  it('QS-04 names split on lines and commas, are trimmed and de-duplicated ignoring case; max 12', () => {
    expect(parseChildNames('Aarav, bela\n  Bela \n\nChirag').names).toEqual(['Aarav', 'bela', 'Chirag']);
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
