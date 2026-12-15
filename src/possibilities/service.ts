// Requirement 7.08: saved growth scenarios (table growth_scenarios, owner-only RLS; candidate
// supabase/candidates/202612141850_growth_scenarios.sql; APPLIED on parentplus-dev 14 Dec 2026 as 20261214061720 by P125). Mapping only:
// values are validated by the simulator first, the database sets user_id from the session, errors become plain words.
import { compareFees, simulate } from './simulator';
import type { SimInput } from './types';

type Result = PromiseLike<{ data: unknown; error: { message?: string; code?: string } | null }>;
type Chain = Result & {
  insert(row: Record<string, unknown>): Chain; select(cols?: string): Chain; order(col: string, o: { ascending: boolean }): Chain;
  limit(n: number): Chain; delete(): Chain; eq(col: string, v: unknown): Chain;
};
export type ScenarioClient = { from(table: 'growth_scenarios'): Chain };
export type SavedScenario = { id: string; name: string; input: Required<SimInput>; compareFees: number[]; createdAt: string };
type Row = { id: string; name: string; batches: number; students_per_batch: number; fee_per_month: number; compare_fees: number[] | null; weekly_minutes_per_batch: number; created_at: string };

const TABLE = 'growth_scenarios' as const;
export const SCENARIO_LIMIT = 20;

export async function saveScenario(client: ScenarioClient, scenario: SimInput & { name: string }, fees: number[] = []): Promise<{ ok: boolean; error?: string }> {
  const name = scenario.name.trim().slice(0, 60);
  if (!name) return { ok: false, error: 'Give this scenario a name.' };
  const r = simulate(scenario);
  const { error } = await client.from(TABLE).insert({
    name, batches: r.batches, students_per_batch: r.studentsPerBatch, fee_per_month: r.feePerMonth,
    compare_fees: compareFees(scenario, fees).rows.map(x => x.fee),
    weekly_minutes_per_batch: Number.isFinite(scenario.weeklyMinutesPerBatch) ? Math.min(10080, Math.max(0, Math.round(scenario.weeklyMinutesPerBatch!))) : 0,
  });
  if (!error) return { ok: true };
  return { ok: false, error: error.code === 'P0001' ? `You can keep up to ${SCENARIO_LIMIT} scenarios. Delete one to save another.` : 'This scenario could not be saved. Please try again.' };
}

export async function listScenarios(client: ScenarioClient): Promise<{ ok: boolean; scenarios: SavedScenario[]; error?: string }> {
  const { data, error } = await client.from(TABLE).select('id, name, batches, students_per_batch, fee_per_month, compare_fees, weekly_minutes_per_batch, created_at')
    .order('created_at', { ascending: false }).limit(SCENARIO_LIMIT);
  if (error) return { ok: false, scenarios: [], error: 'Saved scenarios could not be loaded.' };
  return { ok: true, scenarios: ((data as Row[] | null) ?? []).map(r => ({
    id: r.id, name: r.name, compareFees: r.compare_fees ?? [], createdAt: r.created_at,
    input: { batches: r.batches, studentsPerBatch: r.students_per_batch, feePerMonth: r.fee_per_month, weeklyMinutesPerBatch: r.weekly_minutes_per_batch },
  })) };
}

export async function deleteScenario(client: ScenarioClient, id: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await client.from(TABLE).delete().eq('id', id);
  return error ? { ok: false, error: 'This scenario could not be deleted.' } : { ok: true };
}
