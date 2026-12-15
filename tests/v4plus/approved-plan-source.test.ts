// Parent-engagement lane (14.03, 14.05): the approved-plan source for the Post update screen. Coach-only data (session_plans,
// owner RLS); a draft, another pack, a broken row or any failure gives null, so the studio falls back to the pack's own areas.
import { describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import { addActivityToPlan, buildPlan } from '../../src/teaching';
import { loadApprovedPlanForBatch } from '../../src/observations/approvedPlan';

const drawing = getPack('drawing');
const idea = drawing.activities.find(a => !a.equipment.length) ?? drawing.activities[0];
const plan = addActivityToPlan(buildPlan({ pack: drawing, minutes: 45, ageBand: '6-8' }), idea, drawing);
type Call = [string, unknown];
const client = (result: { data: unknown; error: unknown }, throws = false) => {
  const calls: Call[] = [];
  const b: any = { select: (c: string) => { calls.push(['select', c]); return b; }, eq: (k: string, v: unknown) => { calls.push([`eq ${k}`, v]); return b; },
    order: (k: string, o: unknown) => { calls.push([`order ${k}`, o]); return b; }, limit: (n: number) => { calls.push(['limit', n]); if (throws) throw new Error('offline'); return Promise.resolve(result); } };
  return { calls, c: { from: (t: string) => { calls.push(['from', t]); return b; } } as any };
};
const row = (over: Record<string, unknown> = {}) => ({ id: 'p1', status: 'approved', version: 2, pack: 'drawing', plan, ...over });

describe('loadApprovedPlanForBatch', () => {
  it('asks only for this batch\'s approved plans, newest first, one row', async () => {
    const x = client({ data: [row()], error: null });
    expect(await loadApprovedPlanForBatch(x.c, 'b1', 'drawing')).toEqual(plan);
    expect(x.calls).toEqual([['from', 'session_plans'], ['select', 'status,pack,plan'], ['eq batch_id', 'b1'], ['eq status', 'approved'], ['order updated_at', { ascending: false }], ['limit', 1]]);
  });
  it('no approved plan, or no client, is null', async () => {
    expect(await loadApprovedPlanForBatch(client({ data: [], error: null }).c, 'b1', 'drawing')).toBeNull();
    expect(await loadApprovedPlanForBatch(null, 'b1', 'drawing')).toBeNull();
    expect(await loadApprovedPlanForBatch(client({ data: null, error: null }).c, 'b1', 'drawing')).toBeNull();
  });
  it('fails closed: a read error, a thrown error, a draft row, another pack or a malformed plan is null', async () => {
    expect(await loadApprovedPlanForBatch(client({ data: null, error: { message: 'x' } }).c, 'b1', 'drawing')).toBeNull();
    expect(await loadApprovedPlanForBatch(client({ data: null, error: null }, true).c, 'b1', 'drawing')).toBeNull();
    expect(await loadApprovedPlanForBatch(client({ data: [row({ status: 'draft' })], error: null }).c, 'b1', 'drawing')).toBeNull();
    expect(await loadApprovedPlanForBatch(client({ data: [row()], error: null }).c, 'b1', 'phonetics')).toBeNull();
    expect(await loadApprovedPlanForBatch(client({ data: [row({ plan: { pack: 'drawing' } })], error: null }).c, 'b1', 'drawing')).toBeNull();
    expect(await loadApprovedPlanForBatch(client({ data: [row({ plan: 'nope' })], error: null }).c, 'b1', 'drawing')).toBeNull();
    expect(await loadApprovedPlanForBatch(client({ data: [row()], error: null }).c, '', 'drawing')).toBeNull();
  });
});
