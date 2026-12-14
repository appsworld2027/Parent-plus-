// Requirement 7.08: the scenario service validates with the simulator before saving and maps errors to plain words.
// No network: a hand-written client records every call. Fictional data only.
import { describe, expect, it } from 'vitest';
import { deleteScenario, listScenarios, saveScenario, type ScenarioClient } from '../../src/possibilities/service';

function fake(result: { data?: unknown; error?: { message?: string; code?: string } | null } = {}) {
  const calls: [string, ...unknown[]][] = [];
  const chain: Record<string, unknown> = {};
  for (const m of ['insert', 'select', 'order', 'limit', 'delete', 'eq']) chain[m] = (...a: unknown[]) => { calls.push([m, ...a]); return chain; };
  chain.then = (ok: (v: unknown) => unknown) => Promise.resolve({ data: result.data ?? null, error: result.error ?? null }).then(ok);
  const client: ScenarioClient = { from: (t: string) => { calls.push(['from', t]); return chain as never; } };
  return { client, calls };
}

describe('7.08 save scenario service', () => {
  it('saves clamped simulator values (never raw input) and no user id (the database sets it)', async () => {
    const f = fake();
    const r = await saveScenario(f.client, { name: ' Three batches ', batches: 25, studentsPerBatch: 10, feePerMonth: 1500, weeklyMinutesPerBatch: 180 }, [1500, 2000, 1200, 900]);
    expect(r).toEqual({ ok: true });
    expect(f.calls[0]).toEqual(['from', 'growth_scenarios']);
    expect(f.calls[1]).toEqual(['insert', { name: 'Three batches', batches: 20, students_per_batch: 10, fee_per_month: 1500, compare_fees: [1500, 2000, 1200], weekly_minutes_per_batch: 180 }]);
  });
  it('refuses an empty name without calling the database', async () => {
    const f = fake();
    expect(await saveScenario(f.client, { name: ' ', batches: 3, studentsPerBatch: 10, feePerMonth: 1500 })).toEqual({ ok: false, error: 'Give this scenario a name.' });
    expect(f.calls).toEqual([]);
  });
  it('explains the 20-scenario limit and fails closed on any other error', async () => {
    expect(await saveScenario(fake({ error: { code: 'P0001', message: 'scenario limit' } }).client, { name: 'x', batches: 3, studentsPerBatch: 10, feePerMonth: 1500 }))
      .toEqual({ ok: false, error: 'You can keep up to 20 scenarios. Delete one to save another.' });
    expect(await saveScenario(fake({ error: { code: '42501' } }).client, { name: 'x', batches: 3, studentsPerBatch: 10, feePerMonth: 1500 }))
      .toEqual({ ok: false, error: 'This scenario could not be saved. Please try again.' });
  });
  it('lists the newest 20 and maps rows back to simulator input', async () => {
    const f = fake({ data: [{ id: 'g1', name: 'Three batches', batches: 3, students_per_batch: 10, fee_per_month: 1500, compare_fees: [2000], weekly_minutes_per_batch: 180, created_at: '2026-12-14T04:00:00Z' }] });
    expect(await listScenarios(f.client)).toEqual({ ok: true, scenarios: [{ id: 'g1', name: 'Three batches', input: { batches: 3, studentsPerBatch: 10, feePerMonth: 1500, weeklyMinutesPerBatch: 180 }, compareFees: [2000], createdAt: '2026-12-14T04:00:00Z' }] });
    expect(f.calls).toContainEqual(['order', 'created_at', { ascending: false }]);
    expect(f.calls).toContainEqual(['limit', 20]);
  });
  it('list fails closed to an empty list with an error', async () => {
    expect(await listScenarios(fake({ error: { message: 'down' } }).client)).toEqual({ ok: false, scenarios: [], error: 'Saved scenarios could not be loaded.' });
  });
  it('deletes by id', async () => {
    const f = fake();
    expect(await deleteScenario(f.client, 'g1')).toEqual({ ok: true });
    expect(f.calls).toEqual([['from', 'growth_scenarios'], ['delete'], ['eq', 'id', 'g1']]);
  });
});
