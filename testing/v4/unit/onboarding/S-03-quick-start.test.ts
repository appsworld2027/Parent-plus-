// S-03 (CP-A5, CP-C1): quick start creates one batch, the children and today's class, exactly once.
// Oracle: 05-scenarios.md S-03, 03-coach-journeys.md stage 2 ("must never create duplicates if tapped twice"),
// 08-rules-states-data.md rule 3 (never merge children by name), prototype v4 view `quick` (A.qmake).
import { describe, expect, it } from 'vitest';
import { blocked, readText } from '../../helpers';
import { buildQuickStartDeps, todayInZone, type Services } from '../../../../src/quickstart/wire';
import { nextPlan, parseChildNames, runQuickStart, validateQuickStart } from '../../../../src/quickstart/plan';

/** A fake backend that upserts by id (the real services use fixed ids), so a repeated call cannot add a second row. */
function backend(failOnce: string[] = []) {
  const batches = new Map<string, any>(), children = new Map<string, any>(), classes = new Map<string, any>(); const calls: string[] = [];
  const svc: Services = {
    saveBatch: async (academy, d) => { calls.push(`batch:${academy}`); if (failOnce.includes('batch')) { failOnce.splice(failOnce.indexOf('batch'), 1); throw new Error('lost'); } batches.set(d.id, { ...d, academy }); },
    saveStudent: async (academy, d) => { calls.push(`student:${academy}`); children.set(d.id, { ...d, academy }); },
    saveClass: async (academy, d, tz) => { calls.push(`class:${academy}`); classes.set(d.id, { ...d, academy, tz }); },
  };
  return { svc, batches, children, classes, calls };
}
let n = 0; const mint = () => `id-${++n}`;
const names = ['Ria', 'Aarav', 'Kiara'];
const input = { batchName: 'Pinch pots', startTime: '17:00', childText: names.join('\n') };

describe('S-03 quick start creates batch, children and today\'s class once', () => {
  it('S-03 T1 class "Pinch pots" with Ria, Aarav, Kiara creates 1 batch, 3 children linked to it and 1 class today 17:00-18:00', async () => {
    expect(validateQuickStart(input)).toBeNull();
    const b = backend(); const deps = buildQuickStartDeps('academy-1', 'Asia/Kolkata', b.svc, () => '2026-12-10');
    const plan = nextPlan(null, { batchName: input.batchName, startTime: input.startTime, names: parseChildNames(input.childText).names }, mint);
    const r = await runQuickStart(plan, deps);
    expect(r.failed).toBeNull();
    expect(b.batches.size).toBe(1); expect([...b.batches.values()][0].name).toBe('Pinch pots');
    expect([...b.children.values()].map(c => c.name)).toEqual(names);
    expect([...b.children.values()].every(c => c.batches.length === 1 && c.batches[0] === plan.batchId)).toBe(true);
    expect(b.classes.size).toBe(1);
    expect([...b.classes.values()][0]).toMatchObject({ batch: plan.batchId, startDate: '2026-12-10', endDate: '2026-12-10', startTime: '17:00', endTime: '18:00', status: 'scheduled' });
  });

  it('S-03 T2 tapping Create twice at once creates one batch, three children and one class (same ids, no second copy)', async () => {
    const b = backend(); const deps = buildQuickStartDeps('academy-1', 'Asia/Kolkata', b.svc, () => '2026-12-10');
    const plan = nextPlan(null, { batchName: 'Pinch pots', startTime: '17:00', names }, mint);
    await Promise.all([runQuickStart(plan, deps, new Set()), runQuickStart(plan, deps, new Set())]);
    expect([b.batches.size, b.children.size, b.classes.size]).toEqual([1, 3, 1]);
  });

  it('S-03 T3 a lost response then a retry (edited form, same plan) still ends with one batch, 3 children, 1 class', async () => {
    const b = backend(['batch']); const deps = buildQuickStartDeps('academy-1', 'Asia/Kolkata', b.svc, () => '2026-12-10');
    const first = nextPlan(null, { batchName: 'Pinch pots', startTime: '17:00', names }, mint);
    const done = new Set<string>(); const r1 = await runQuickStart(first, deps, done);
    expect(r1.failed).toBe('batch'); expect(b.batches.size).toBe(0);
    const again = nextPlan(first, { batchName: 'Pinch pots ', startTime: '17:00', names: ['ria', 'Aarav', 'Kiara'] }, mint);
    expect(again.batchId).toBe(first.batchId); expect(again.classId).toBe(first.classId); expect(again.childIds).toEqual(first.childIds);
    const r2 = await runQuickStart(again, deps, done);
    expect(r2.failed).toBeNull(); expect([b.batches.size, b.children.size, b.classes.size]).toEqual([1, 3, 1]);
  });

  it('S-03 T4 every write carries the coach own academy id and the academy time zone, so another academy sees nothing', async () => {
    const b = backend(); const deps = buildQuickStartDeps('academy-A', 'Asia/Kolkata', b.svc, () => '2026-12-10');
    await runQuickStart(nextPlan(null, { batchName: 'Pinch pots', startTime: '17:00', names }, mint), deps);
    expect(new Set(b.calls.map(c => c.split(':')[1]))).toEqual(new Set(['academy-A']));
    expect([...b.classes.values()][0].tz).toBe('Asia/Kolkata');
  });

  it('S-03 T5 "today" is the academy date, not the device date: 23:30 UTC on 9 Dec is already 10 Dec in Kolkata', () => {
    expect(todayInZone('Asia/Kolkata', new Date('2026-12-09T23:30:00Z'))).toBe('2026-12-10');
    expect(todayInZone('UTC', new Date('2026-12-09T23:30:00Z'))).toBe('2026-12-09');
  });

  it('S-03 T6 refusals: blank class name, zero names, 13 names (over the quick-start limit) and an over-long class name are each refused with a message', () => {
    expect(validateQuickStart({ ...input, batchName: '   ' })).toBe('Enter a class name, up to 100 characters.');
    expect(validateQuickStart({ ...input, childText: ' \n \n' })).toBe('Add at least one child so you can mark attendance.');
    expect(validateQuickStart({ ...input, childText: Array.from({ length: 13 }, (_, i) => `Child${i}`).join('\n') })).toBe('Add up to 12 children now; you can add more later.');
    expect(validateQuickStart({ ...input, batchName: 'x'.repeat(101) })).toBe('Enter a class name, up to 100 characters.');
    expect(validateQuickStart({ ...input, batchName: 'x'.repeat(100) })).toBeNull();
    expect(validateQuickStart({ ...input, childText: Array.from({ length: 12 }, (_, i) => `Child${i}`).join('\n') })).toBeNull();
  });

  it('S-03 T7 Hindi and Roman Hindi first names are kept exactly, with spaces trimmed', () => {
    expect(parseChildNames('  आरव \nKiara\n  रिया   शाह ').names).toEqual(['आरव', 'Kiara', 'रिया शाह']);
  });

  blocked('P41', 'S-03 T8 two children with the same first name are both created (and warned about), never merged by name', () => {
    const r = parseChildNames('Ria\nRia');
    expect(r.names, 'rule 3: "a child record is never merged by name"; quick start silently drops the second Ria').toEqual(['Ria', 'Ria']);
  }, 'V6');

  blocked('P41', 'S-03 T9 the quick start screen uses the prototype v4 copy: "Start with one class" and "Create my class"', () => {
    const screen = readText('src/quickstart/QuickStart.tsx');
    expect(screen).toContain('Start with one class');
    expect(screen).toContain('Create my class');
    expect(screen).toContain('First names, one per line');
  }, 'V6');

  blocked('P41', 'S-03 T10 a class name that already exists is refused (prototype: "A class with this name already exists.")', () => {
    expect(readText('src/quickstart/plan.ts') + readText('src/quickstart/QuickStart.tsx')).toContain('A class with this name already exists.');
  }, 'V6');
});
