// Approved-plan source for the Post update screen (parent-engagement lane; requirements 14.03 and 14.05). Reads the coach's own
// saved session plans (session_plans, owner-only RLS, candidate 202612141820): the newest APPROVED plan of one class. Coach-only
// data; the plan is used to order observation areas and to suggest optional home practice, which still needs the coach's approval
// before any family sees it. Fails closed: a read error, a draft, another subject or a malformed plan gives null, and the studio
// falls back to the subject pack's own areas.
import type { PackCode } from '../curriculum';
import type { SessionPlan } from '../teaching';

type Res = { data: unknown; error: { message?: string } | null };
type Builder = { select(c: string): Builder; eq(c: string, v: unknown): Builder; order(c: string, o: { ascending: boolean }): Builder; limit(n: number): PromiseLike<Res> };
export type PlanClient = { from: (table: string) => unknown };

const isPlan = (p: unknown, pack: PackCode): p is SessionPlan => {
  const x = p as Partial<SessionPlan> | null;
  return !!x && typeof x === 'object' && x.pack === pack && typeof x.title === 'string' && Array.isArray(x.stages) && Array.isArray(x.observe) && x.observe.every(o => typeof o === 'string')
    && x.stages.every(s => !!s && Array.isArray((s as { steps?: unknown }).steps));
};

export async function loadApprovedPlanForBatch(client: PlanClient | null | undefined, batchId: string, pack: PackCode): Promise<SessionPlan | null> {
  if (!client || !batchId) return null;
  try {
    const r = await (client.from('session_plans') as Builder).select('status,pack,plan').eq('batch_id', batchId).eq('status', 'approved').order('updated_at', { ascending: false }).limit(1);
    if (r.error || !Array.isArray(r.data)) return null;
    const row = r.data[0] as { status?: string; pack?: string; plan?: unknown } | undefined;
    return row && row.status === 'approved' && row.pack === pack && isPlan(row.plan, pack) ? row.plan : null;
  } catch { return null; }
}
