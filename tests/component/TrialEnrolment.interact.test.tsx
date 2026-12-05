// @vitest-environment happy-dom
// Browserless interaction test for G1 (TE-01..07): propose a time, seat offer, family reply, enrol; double tap and failure recovery.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { TrialRequestsCard } from '../../src/trials/TrialRequestsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const row = (id: string, name: string, status: string, extra: Record<string, unknown> = {}) => ({ id, batch_id: 'b', child_name: name, guardian_phone: '+910000000001', note: null, status, decision_note: null, created_at: '2026-11-01T00:00:00Z', proposed_time: null, seat_offered_at: null, family_reply: null, enrolled_student_id: null, ...extra });
const READY = { proposed_time: 'Sat 4 pm', family_reply: 'accepted' }; // DEF-A4: enrol needs a time and a family yes
function client(rows: any[], rpc: (n: string, a: any) => any) {
  const mk = () => { const c: any = { select: () => c, eq: () => c, in: (_: string, st: string[]) => { c._st = st; return c; }, order: () => c, limit: () => c, then: (f: any) => Promise.resolve({ data: rows.filter(r => c._st.includes(r.status)), error: null }).then(f) }; return c; };
  return { from: () => mk(), rpc: async (n: string, a: any) => rpc(n, a) } as any;
}
const mount = async (c: any) => { await act(async () => { root.render(<TrialRequestsCard academy="a" academyName="Fictional Studio" batch="b" batchName="Fictional Clay" client={c} />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('trial enrolment card', () => {
  it('TE-01/02 propose a time: blank refused without a call; valid one calls once and offers a WhatsApp message', async () => {
    const calls: string[] = []; const rows = [row('r1', 'Fictional Tara', 'requested')];
    await mount(client(rows, (n) => { if (n !== 'sweep_trial_requests') calls.push(n); if (n === 'propose_trial_time') rows[0] = { ...rows[0], proposed_time: 'Saturday 4 pm' } as any; return { data: 'ok', error: null }; }));
    await click('Propose a time for Fictional Tara'); expect(text()).toContain('Enter a day and time'); expect(calls).toEqual([]);
    await type('Proposed day and time for Fictional Tara', 'Saturday 4 pm'); await click('Propose a time for Fictional Tara');
    expect(calls).toEqual(['propose_trial_time']); expect(el('Send proposed time to Fictional Tara on WhatsApp')).toBeTruthy();
  });
  it('TE-03 a waitlisted request can get a seat offer; reply buttons appear after; plain requests get no seat offer', async () => {
    const calls: string[] = []; const rows = [row('r1', 'Fictional Ben', 'waitlisted'), row('r2', 'Fictional Tara', 'requested')];
    await mount(client(rows, (n) => { if (n !== 'sweep_trial_requests') calls.push(n); if (n === 'offer_trial_seat') rows[0] = { ...rows[0], seat_offered_at: 'x' } as any; return { data: true, error: null }; }));
    expect(el('Send seat offer to Fictional Tara')).toBeNull(); expect(el('Family said yes for Fictional Ben')).toBeNull();
    await click('Send seat offer to Fictional Ben'); expect(calls).toEqual(['offer_trial_seat']);
    expect(el('Family said yes for Fictional Ben')).toBeTruthy(); expect(el('Family said no for Fictional Ben')).toBeTruthy(); expect(el('Enrol Fictional Ben')).toBeNull();
  });
  it('TE-04/05 after an accepted seat offer, Enrol is available and calls enrol once even on a double tap', async () => {
    let n = 0; let release!: () => void; const gate = new Promise<void>(r => { release = r; }); const rows = [row('r1', 'Fictional Ben', 'waitlisted', { seat_offered_at: 'x', family_reply: 'accepted', proposed_time: 'Sat 4 pm' })];
    await mount(client(rows, async (name) => { if (name === 'enrol_trial_child') { n++; await gate; rows[0] = { ...rows[0], status: 'enrolled' } as any; return { data: 'stu1', error: null }; } return { data: null, error: null }; }));
    await type('Guardian name for Fictional Ben (optional)', 'Fictional Parent');
    const b = el('Enrol Fictional Ben')!; await act(async () => { b.click(); b.click(); }); await tick(); release(); await tick();
    expect(n).toBe(1); expect(text()).toContain('Fictional Ben is enrolled'); expect(el('Send welcome to Fictional Ben on WhatsApp')).toBeTruthy();
  });
  it('TE-05 an accepted request offers Enrol; a declined or new one does not', async () => {
    await mount(client([row('r1', 'Fictional Tara', 'accepted', READY), row('r2', 'Fictional Kid', 'declined'), row('r3', 'Fictional New', 'requested')], () => ({ data: null, error: null })));
    expect(el('Enrol Fictional Tara')).toBeTruthy(); expect(el('Enrol Fictional Kid')).toBeNull(); expect(el('Enrol Fictional New')).toBeNull();
  });
  it('TE-07 a failed enrol shows a readable message and keeps the guardian text; retry then works', async () => {
    let fail = true; const rows = [row('r1', 'Fictional Tara', 'accepted', READY)];
    await mount(client(rows, (name) => name === 'enrol_trial_child' ? (fail ? { data: null, error: { message: 'x' } } : { data: 's', error: null }) : { data: null, error: null }));
    await type('Guardian name for Fictional Tara (optional)', 'Fictional Parent'); await click('Enrol Fictional Tara');
    expect(text()).toContain('Could not enrol'); expect((el('Guardian name for Fictional Tara (optional)') as HTMLInputElement).value).toBe('Fictional Parent');
    fail = false; await click('Enrol Fictional Tara'); expect(text()).toContain('Fictional Tara is enrolled');
  });
  it('TE-03 a family "no" is logged through the database function', async () => {
    const calls: [string, any][] = []; await mount(client([row('r1', 'Fictional Ben', 'waitlisted', { seat_offered_at: 'x' })], (n, a) => { if (n !== 'sweep_trial_requests') calls.push([n, a]); return { data: 'declined', error: null }; }));
    await click('Family said no for Fictional Ben'); expect(calls[0]).toEqual(['log_seat_reply', { target_request: 'r1', reply_in: 'declined' }]);
  });
  it('TE-07 review fix: guardian and time typed for one child never apply to another', async () => {
    const calls: [string, any][] = []; const rows = [row('r1', 'Fictional Tara', 'accepted', READY), row('r2', 'Fictional Ben', 'accepted', READY)];
    await mount(client(rows, (n, a) => { if (n !== 'sweep_trial_requests') calls.push([n, a]); return { data: 'x', error: null }; }));
    await type('Guardian name for Fictional Tara (optional)', 'Mrs Fictional Rao'); await type('Proposed day and time for Fictional Tara', 'Saturday 4 pm');
    await click('Enrol Fictional Ben'); await click('Propose a time for Fictional Ben');
    expect(calls[0]).toEqual(['enrol_trial_child', { target_request: 'r2', guardian_name_in: '' }]);
    expect(text()).toContain('Enter a day and time'); expect(calls.map(c => c[0])).not.toContain('propose_trial_time');
  });
  it('TE-03 review fix: a family that declined the seat gets no generic decline message', async () => {
    await mount(client([row('r1', 'Fictional Ben', 'declined', { seat_offered_at: 'x', family_reply: 'declined' })], () => ({ data: null, error: null })));
    expect(el('Reply to Fictional Ben on WhatsApp')).toBeNull(); expect(text()).toContain('The family declined the seat offer.');
  });
  it('TE-07 review fix: after a failed enrol the list is reloaded so the card shows the real state', async () => {
    const rows = [row('r1', 'Fictional Tara', 'accepted', READY)]; let loads = 0;
    const c = client(rows, (n) => { if (n === 'enrol_trial_child') { rows[0] = { ...rows[0], status: 'enrolled' } as any; return { data: null, error: { message: 'Not ready' } }; } return { data: null, error: null }; });
    const orig = c.from; c.from = () => { loads++; return orig(); };
    await mount(c); const before = loads; await click('Enrol Fictional Tara'); expect(loads).toBeGreaterThan(before); expect(el('Enrol Fictional Tara')).toBeNull();
  });
});
