// Session plans service (W2.6; requirements 11.10 Save to upcoming class, 11.11 Reuse and adapt plans). Reads and writes
// session_plans (candidate 202612141820, owner-only RLS, class-visibility guard). Mapping only: the reuse rule is reusePlan
// in planner.ts (same pack only). Coach-only data; no parent surface reads it.
import type { PackCode } from '../curriculum';
import { reusePlan, type SessionPlan } from './planner';

type Res = { data: unknown; error: { message?: string } | null };
type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<Res> };
type ReadClient = { from: (table: string) => unknown };
type Builder = { select(c: string): Builder; eq(c: string, v: unknown): Builder; maybeSingle(): PromiseLike<Res> };
export type PlanStatus = 'draft' | 'approved';
export type SavedPlan = { id: string; status: PlanStatus; version: number; plan: SessionPlan; sourcePlanId: string | null };
type Row = { id: string; status: PlanStatus; version: number; plan: SessionPlan; source_plan_id: string | null };
const COLUMNS = 'id,status,version,plan,source_plan_id';
const toSaved = (r: Row): SavedPlan => ({ id: r.id, status: r.status, version: r.version, plan: r.plan, sourcePlanId: r.source_plan_id });

// Contract (MODULE-CONTRACTS module 11): savePlan(client, plan, status). The plan carries its batch and class session.
export async function savePlan(client: RpcLike, plan: SessionPlan, status: PlanStatus, sourcePlanId: string | null = null): Promise<{ ok: boolean; version?: number; error?: string }> {
  if (!plan.batchId || !plan.sessionId) return { ok: false, error: 'Choose the class this plan is for.' };
  if (status !== 'draft' && status !== 'approved') return { ok: false, error: 'Unknown plan status.' };
  try {
    const r = await client.rpc('save_session_plan', { batch: plan.batchId, session: plan.sessionId, pack: plan.pack, plan_status: status, plan, source: sourcePlanId });
    if (r.error || typeof r.data !== 'number') return { ok: false, error: 'Could not save the plan. Try again.' };
    return { ok: true, version: r.data };
  } catch { return { ok: false, error: 'Could not save the plan. Try again.' }; }
}

type Written = PromiseLike<{ data: unknown; error: { code?: string; message?: string } | null }>;
type Update = Written & { eq(c: string, v: unknown): Update; select(c: string): Update };
/** Saves over the very version that was read (0: none yet), as the next one. false: another phone, or the app, saved meanwhile; nothing is written then. Throws a refusal. The row rules let a coach reach only their own plans. */
export async function savePlanOver(client: { from: (table: string) => unknown }, plan: SessionPlan & { batchId: string; sessionId: string }, read: number): Promise<boolean> {
  const row = { batch_id: plan.batchId, pack: plan.pack, status: 'approved', plan, source_plan_id: null }, table = client.from('session_plans') as { insert(r: object): Written; update(r: object): Update };
  if (!read) { const { error } = await table.insert({ ...row, session_id: plan.sessionId }); if (error && error.code !== '23505') throw error; return !error; }
  const { data, error } = await table.update({ ...row, version: read + 1 }).eq('session_id', plan.sessionId).eq('version', read).select('id'); if (error) throw error; return Array.isArray(data) && data.length > 0;
}

async function readOne(client: ReadClient, column: 'session_id' | 'id', value: string): Promise<{ ok: boolean; saved: SavedPlan | null; error?: string }> {
  try {
    const r = await (client.from('session_plans') as Builder).select(COLUMNS).eq(column, value).maybeSingle();
    if (r.error) return { ok: false, saved: null, error: 'Could not load the plan.' };
    return { ok: true, saved: r.data ? toSaved(r.data as Row) : null };
  } catch { return { ok: false, saved: null, error: 'Could not load the plan.' }; }
}

// The coach's saved plan for one class session, or null when none is saved yet.
export function loadSessionPlan(client: ReadClient, sessionId: string) { return readOne(client, 'session_id', sessionId); }

// 11.11: apply an approved plan to another class of a batch with the same pack. Lands as a draft (D-V4P-L3-01).
export async function reuseSavedPlan(client: RpcLike & ReadClient, sourceId: string, target: { batchId: string; sessionId: string; pack: PackCode }): Promise<{ ok: boolean; version?: number; error?: string }> {
  const src = await readOne(client, 'id', sourceId);
  if (!src.ok) return { ok: false, error: src.error };
  if (!src.saved) return { ok: false, error: 'Plan not found.' };
  if (src.saved.status !== 'approved') return { ok: false, error: 'Only an approved plan can be reused.' };
  const copy = reusePlan(src.saved.plan, target.pack, target.batchId);
  if (!copy) return { ok: false, error: 'This plan is for another subject.' };
  return savePlan(client, { ...copy, sessionId: target.sessionId }, 'draft', src.saved.id);
}

// 11.12: the last approved plan of each batch (newest first), for the "follows" line and the next suggestion. Advisory: a failed
// or unreadable read is ok:false with an empty map and the studio simply shows no continuity line.
type ListBuilder = { select(c: string): ListBuilder; eq(c: string, v: unknown): ListBuilder; order(c: string, o?: object): ListBuilder; limit(n: number): PromiseLike<Res> };
// One small read per batch (newest approved plan), so a busy batch can never crowd another batch's plan out of a shared page.
export async function loadLastApprovedPlans(client: ReadClient, batchIds: string[]): Promise<{ ok: boolean; byBatch: Record<string, SessionPlan> }> {
  const ids = [...new Set(batchIds.filter(Boolean))];
  if (!ids.length) return { ok: true, byBatch: {} };
  try {
    const reads = await Promise.all(ids.map(id => (client.from('session_plans') as ListBuilder).select(COLUMNS).eq('status', 'approved').eq('batch_id', id).order('updated_at', { ascending: false }).limit(1)));
    const byBatch: Record<string, SessionPlan> = {};
    for (let i = 0; i < ids.length; i++) {
      const r = reads[i];
      if (r.error || !Array.isArray(r.data)) return { ok: false, byBatch: {} };
      const row = r.data[0] as Row | undefined;
      if (row && row.plan && typeof row.plan === 'object') byBatch[ids[i]] = row.plan;
    }
    return { ok: true, byBatch };
  } catch { return { ok: false, byBatch: {} }; }
}
