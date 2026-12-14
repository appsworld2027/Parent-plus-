// Contract test for the Growth Engine (module 25): imports only src/possibilities/index.ts and checks the documented
// interface in MODULE-CONTRACTS.md (freeWindows, opportunities, simulate), defaults and failure results. Requirements 6.01,
// 6.10, 7.04, 7.05. Fictional fixtures only.
import { describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import * as growth from '../../src/possibilities';
import { neha, NOW, TZ } from './fixtures';

describe('Growth Engine contract (module 25)', () => {
  const windows = growth.freeWindows({ batches: neha.batches, sessions: neha.sessions, now: NOW, timezone: TZ });
  it('freeWindows returns { day, from, to } (plus minutes and weekend)', () => {
    expect(windows[0]).toEqual({ day: 'Monday', from: '07:00', to: '16:00', minutes: 540, weekend: false });
  });
  it('opportunities(pack, windows) returns at least { title, note }, each "to consider"', () => {
    const list = growth.opportunities(getPack('phonetics'), windows);
    expect(list.length).toBeGreaterThan(0);
    for (const o of list) { expect(typeof o.title).toBe('string'); expect(typeof o.note).toBe('string'); expect(o.label).toBe('to consider'); }
  });
  it('simulate({ feePerMonth, batches, studentsPerBatch }) returns { monthly, perHour, label: "illustrative" }', () => {
    expect(growth.simulate({ feePerMonth: 1500, batches: 3, studentsPerBatch: 10 })).toMatchObject({ monthly: 45000, perHour: null, label: 'illustrative' });
  });
  it('failure results: a non-convertible idea throws a plain message; the service refuses an empty name', async () => {
    const trial = growth.opportunities(getPack('drawing'), windows).find(o => o.kind === 'trial')!;
    expect(() => growth.toBatchDraft(trial)).toThrow('This idea cannot be turned into a batch.');
    const client = { from: () => { throw new Error('must not be called'); } } as unknown as growth.ScenarioClient;
    expect(await growth.saveScenario(client, { name: '', batches: 1, studentsPerBatch: 1, feePerMonth: 0 })).toEqual({ ok: false, error: 'Give this scenario a name.' });
  });
  it('exports the honest-copy constants', () => {
    expect(growth.FREE_WINDOW_LABEL).toBe('Free in Coach Plus (you may be busy)');
    expect(growth.SIM_FOOTER).toBe('Scenario calculation only. Not actual enrolments, income or profit.');
    expect(growth.formatINR(540000)).toBe('₹5,40,000');
  });
});
