// FB18 lane E: class setup flow order and reuse of the setup answer for class length. Fictional data only.
import { describe, expect, it } from 'vitest';
import { CLASS_SETUP_ORDER, endTime, runQuickStart, type Plan } from '../src/quickstart/plan';
describe('FB18-E class setup flow', () => {
  it('CS-01 order is class, then students, then sessions (no suggested session before students)', () => {
    expect(CLASS_SETUP_ORDER).toEqual(['class', 'students', 'sessions']);
  });
  it('CS-02 the class length given at setup is reused for the end time (no second ask)', () => {
    expect(endTime('16:30')).toBe('17:30'); expect(endTime('16:30', 45)).toBe('17:15'); expect(endTime('16:30', 90)).toBe('18:00');
  });
  it('CS-03 a missing or nonsense length falls back to 60 minutes', () => {
    expect(endTime('16:30', 0)).toBe('17:30'); expect(endTime('16:30', Number.NaN)).toBe('17:30');
  });
  it('CS-04 the saved class uses the reused length', async () => {
    const plan: Plan = { batchId: 'b', classId: 'c', childIds: ['k'], names: ['Aarav'], batchName: 'Art', startTime: '16:30' };
    const saved: string[] = [];
    const r = await runQuickStart(plan, { saveBatch: async () => {}, saveChild: async () => {}, saveClass: async (_i, _b, s, e) => { saved.push(`${s}-${e}`); } }, new Set(), 45);
    expect(r.failed).toBeNull(); expect(saved).toEqual(['16:30-17:15']);
  });
  it('CS-05 order of work: the class exists, then students, then the first session', async () => {
    const plan: Plan = { batchId: 'b', classId: 'c', childIds: ['k'], names: ['Aarav'], batchName: 'Art', startTime: '16:30' };
    const log: string[] = [];
    await runQuickStart(plan, { saveBatch: async () => { log.push('class'); }, saveChild: async () => { log.push('students'); }, saveClass: async () => { log.push('sessions'); } });
    expect(log).toEqual([...CLASS_SETUP_ORDER]);
  });
});
