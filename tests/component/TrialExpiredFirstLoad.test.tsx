// @vitest-environment happy-dom
// QA-DEF-2411: a proposal whose window passed shows Expired on the first load (the sweep finishes before the list is read), and "Already decided" reads as S-10 "That change is not allowed now." Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { TrialRequestsCard } from '../../src/trials/TrialRequestsCard';
import { decideTrial } from '../../src/trials/rules';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const row = (status: string) => ({ id: 'r1', batch_id: 'b', child_name: 'Fictional Aditya', guardian_phone: '+910000000001', note: null, status, decision_note: null, created_at: '2026-11-01T00:00:00Z', proposed_time: 'Thu 5 pm', seat_offered_at: null, family_reply: null, enrolled_student_id: null, hold_expires_at: null });
function client(sweep: () => Promise<{ data: unknown; error: unknown }>) {
  const db = { rows: [row('proposed')] };
  const mk = (table: string) => { const c: any = { select: () => c, eq: () => c, in: (_: string, st: string[]) => { c._st = st; return c; }, order: () => c, limit: () => c,
    then: (f: any) => Promise.resolve({ data: table === 'students' ? [] : db.rows.filter(r => c._st.includes(r.status)), error: null }).then(f) }; return c; };
  return { from: (t: string) => mk(t), rpc: async (n: string) => { if (n === 'sweep_trial_requests') { const r = await sweep(); db.rows = [row('expired')]; return r; } return { data: null, error: null }; } } as any;
}
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });
describe('QA-DEF-2411', () => {
  it('first load shows Expired with no Accept when the sweep expires the proposal', async () => {
    let release!: () => void; const gate = new Promise<void>(r => { release = r; });
    await act(async () => { root.render(<TrialRequestsCard academy="a" academyName="Fictional Studio" batch="b" batchName="Fictional Clay" client={client(async () => { await gate; return { data: 1, error: null }; })} />); });
    await tick(); release(); await tick();
    expect(host.textContent).toContain('Fictional Aditya · Expired'); expect(host.textContent).not.toContain('Fictional Aditya · Proposed');
    expect(host.querySelector('[aria-label^="Accept"]')).toBeNull();
  });
  it('a failing sweep does not block the list', async () => {
    await act(async () => { root.render(<TrialRequestsCard academy="a" academyName="Fictional Studio" batch="b" batchName="Fictional Clay" client={client(async () => { throw new Error('offline'); })} />); });
    await tick(); expect(host.textContent).toContain('Fictional Aditya');
  });
  it('"Already decided" from the database reads "That change is not allowed now."', async () => {
    const r = await decideTrial({ rpc: async () => ({ data: null, error: { message: 'Already decided' } }) }, 'r1', 'accepted', '');
    expect(r).toEqual({ ok: false, reason: 'That change is not allowed now.' });
  });
});
