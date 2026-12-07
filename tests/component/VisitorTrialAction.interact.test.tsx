// @vitest-environment happy-dom
// QA-PC-010 (PROVISIONAL, 7 Dec): every page (visitor) request that is not yet in Trial requests has one clear action into a batch as a
// trial request, so the coach never retypes it in Students. Reuses move_visitor_request_to_trials (QA-DEF-2407). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { VisitorRequestsCard } from '../../src/visitors/VisitorRequestsCard';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const click = async (l: string) => { const e = el(l); if (!e) throw new Error(`missing ${l}`); await act(async () => { e.click(); }); await tick(); };
const vreq = (o: Record<string, unknown>) => ({ id: 'v1', child_name: 'Fictional Ria', guardian_phone: '9876543210', note: null, status: 'new', created_at: '2026-12-06T00:00:00Z', batch_id: null, kind: 'trial', child_age: null, parent_first_name: null, trial_request_id: null, ...o });
const client = (rows: Record<string, unknown>[], rpc: (n: string, a: unknown) => unknown) => {
  const mk = (t: string) => { const c: any = { _st: null as string | null, select: () => c, eq: (_: string, v: string) => { c._st = v; return c; }, is: () => c, order: () => c, limit: () => c,
    then: (f: any) => Promise.resolve({ data: t === 'batches' ? [{ id: 'b1', name: 'Fictional Pots' }] : rows.filter(r => !c._st || r.status === c._st), error: null }).then(f) }; return c; };
  return { from: (t: string) => mk(t), rpc: async (n: string, a: unknown) => rpc(n, a) } as any;
};
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('QA-PC-010 page requests become batch trial requests', () => {
  it('a request without a batch offers "Add <child> to a batch as a trial request", then the batch, and moves once', async () => {
    const calls: unknown[] = [];
    await act(async () => { root.render(<VisitorRequestsCard client={client([vreq({}), vreq({ id: 'v2', child_name: 'Fictional Aarav', status: 'seen' })], (n, a) => { calls.push([n, a]); return { data: 't1', error: null }; })} />); }); await tick();
    expect(el('Add Fictional Ria to a batch as a trial request')).not.toBeNull();
    expect(el('Add Fictional Aarav to a batch as a trial request')).not.toBeNull(); // seen requests too
    await click('Add Fictional Ria to a batch as a trial request');
    await click('Move Fictional Ria to Fictional Pots');
    expect(calls).toEqual([['move_visitor_request_to_trials', { target_request: 'v1', target_batch: 'b1' }]]);
    expect(host.textContent).toContain('Fictional Ria is now in Trial requests. Propose a time there.');
  });
  it('a request already moved shows no add action', async () => {
    await act(async () => { root.render(<VisitorRequestsCard client={client([vreq({ trial_request_id: 't9' })], () => ({ data: null, error: null }))} />); }); await tick();
    expect(el('Add Fictional Ria to a batch as a trial request')).toBeNull();
    expect(host.textContent).toContain('Moved to Trial requests');
  });
});
