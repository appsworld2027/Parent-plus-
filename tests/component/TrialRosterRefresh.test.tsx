// @vitest-environment happy-dom
// QA-DEF-2412 (roster part, P105): after "Enrol <child>" on a trial request, the batch roster above the card omitted the new
// child until a reload. The card now tells its screen (onEnrolled) only after a confirmed enrol, and RosterScreen reloads.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { TrialRequestsCard } from '../../src/trials/TrialRequestsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const row = (status: string) => ({ id: 'r1', batch_id: 'b', child_name: 'Fictional Aarav', guardian_phone: '+910000000001', note: null, status, decision_note: null, created_at: '2026-11-01T00:00:00Z', proposed_time: 'Sat 4 pm', seat_offered_at: null, family_reply: 'accepted', enrolled_student_id: null });
function client(rows: any[], rpc: (n: string) => any) {
  const mk = () => { const c: any = { select: () => c, eq: () => c, in: (_: string, st: string[]) => { c._st = st; return c; }, order: () => c, limit: () => c, then: (f: any) => Promise.resolve({ data: c._st ? rows.filter(r => c._st.includes(r.status)) : [], error: null }).then(f) }; return c; };
  return { from: () => mk(), rpc: async (n: string) => rpc(n) } as any;
}
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('roster refresh after a trial enrol (QA-DEF-2412)', () => {
  it('calls onEnrolled once after a confirmed enrol', async () => {
    const rows = [row('accepted')]; const onEnrolled = vi.fn();
    const c = client(rows, n => { if (n === 'enrol_trial_child') { rows[0] = { ...rows[0], status: 'enrolled' }; return { data: 'stu1', error: null }; } return { data: null, error: null }; });
    await act(async () => { root.render(<TrialRequestsCard academy="a" academyName="Fictional Studio" batch="b" batchName="Fictional Clay" client={c} onEnrolled={onEnrolled} />); }); await tick();
    await act(async () => { el('Enrol Fictional Aarav')!.click(); }); await tick();
    expect(onEnrolled).toHaveBeenCalledTimes(1);
  });
  it('does not call onEnrolled when the enrol is refused', async () => {
    const rows = [row('accepted')]; const onEnrolled = vi.fn();
    const c = client(rows, n => n === 'enrol_trial_child' ? { data: null, error: { message: 'x' } } : { data: null, error: null });
    await act(async () => { root.render(<TrialRequestsCard academy="a" academyName="Fictional Studio" batch="b" batchName="Fictional Clay" client={c} onEnrolled={onEnrolled} />); }); await tick();
    await act(async () => { el('Enrol Fictional Aarav')!.click(); }); await tick();
    expect(onEnrolled).not.toHaveBeenCalled();
  });
});
