// @vitest-environment happy-dom
// P69 (lane L6) fixes after the first G6 review: pack 08 Proposed/Cancelled states (S-10), pack refusal wording (S-09 T1),
// same-name warning with parent confirmation (S-11 T8, prototype v4 `convert`), one oldest-first seat offer (S-12 T12, prototype v4 `waitlist`).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { TrialRequestsCard } from '../../src/trials/TrialRequestsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const els = (prefix: string) => Array.from(host.querySelectorAll('[aria-label]')).filter(e => (e.getAttribute('aria-label') ?? '').startsWith(prefix));
const text = () => host.textContent ?? '';
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const row = (id: string, name: string, status: string, extra: Record<string, unknown> = {}) => ({ id, batch_id: 'b', child_name: name, guardian_phone: '+910000000001', note: null, status, decision_note: null, created_at: '2026-11-01T00:00:00Z', proposed_time: null, seat_offered_at: null, family_reply: null, enrolled_student_id: null, ...extra });
function client(rows: any[], rpc: (n: string, a: any) => any = () => ({ data: null, error: null }), students: { name: string; archived_at: string | null }[] = []) {
  const mk = (table: string) => {
    const c: any = { _asc: true, _lim: 1e9, select: () => c, eq: () => c, is: () => c, in: (_: string, st: string[]) => { c._st = st; return c; }, order: (_: string, o: any) => { c._asc = o.ascending; return c; }, limit: (n: number) => { c._lim = n; return c; },
      then: (f: any) => { if (table === 'students') return Promise.resolve({ data: students, error: null }).then(f); const d = rows.filter(r => c._st.includes(r.status)).sort((a, b) => (Date.parse(a.created_at) - Date.parse(b.created_at)) * (c._asc ? 1 : -1)).slice(0, c._lim); return Promise.resolve({ data: d, error: null }).then(f); } };
    return c;
  };
  return { from: (t: string) => mk(t), rpc: async (n: string, a: any) => rpc(n, a) } as any;
}
const mount = async (c: any) => { await act(async () => { root.render(<TrialRequestsCard academy="a" academyName="Fictional Studio" batch="b" batchName="Fictional Clay" client={c} />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('S-10 Proposed and Cancelled', () => {
  it('TF-1 a Proposed request reads "· Proposed", says it is not booked, and can still be accepted', async () => {
    await mount(client([row('r1', 'Fictional Aditya', 'proposed', { proposed_time: 'Thu 5 pm' })]));
    expect(text()).toContain('Fictional Aditya · Proposed'); expect(text()).toContain('Not booked. The parent must confirm.');
    expect(el('Accept Fictional Aditya')).toBeTruthy();
  });
  it('TF-2 the coach can cancel an open or accepted request; a Cancelled request offers no actions', async () => {
    const calls: any[] = [];
    await mount(client([row('r1', 'Fictional Aditya', 'proposed', { proposed_time: 'Thu' }), row('r2', 'Fictional Kiara', 'accepted', { proposed_time: 'Thu' }), row('r3', 'Fictional Old', 'cancelled')], (n, a) => { if (n !== 'sweep_trial_requests') calls.push([n, a.decision]); return { data: a.decision ?? null, error: null }; }));
    expect(el('Cancel request for Fictional Kiara')).toBeTruthy(); expect(el('Cancel request for Fictional Old')).toBeNull();
    expect(text()).toContain('Fictional Old · Cancelled'); expect(el('Propose a time for Fictional Old')).toBeNull();
    await click('Cancel request for Fictional Aditya'); expect(calls).toEqual([['decide_trial_request', 'cancelled']]);
  });
});
describe('S-09 T1 refusal wording', () => {
  it('TF-3 a refused accept for the last seat shows the pack wording', async () => {
    await mount(client([row('r1', 'Fictional Ria', 'proposed', { proposed_time: 'Thu' })], n => n === 'decide_trial_request' ? { data: null, error: { message: 'The last place is taken. Propose another time.' } } : { data: null, error: null }));
    await click('Accept Fictional Ria'); expect(text()).toContain('The last place is taken. Propose another time.');
  });
});
describe('S-11 T8 same-name warning, parent confirmation, never merge', () => {
  const ready = row('r1', 'Fictional Ria', 'accepted', { proposed_time: 'Thu', family_reply: 'accepted' });
  it('TF-4 an accepted child named like a roster child shows the warning; Enrol needs "Yes, confirmed" and then creates a new child', async () => {
    const calls: any[] = [];
    await mount(client([ready], (n, a) => { if (n !== 'sweep_trial_requests') calls.push([n, a.confirm_new_child]); return { data: 'new-id', error: null }; }, [{ name: 'fictional ria', archived_at: null }]));
    expect(text()).toContain('A child with this name already exists. Records are never merged by name.'); expect(text()).toContain('Parent confirmed joining?');
    await click('Enrol Fictional Ria'); expect(calls).toEqual([]); expect(text()).toContain('Record the parent’s confirmation first.');
    await click('Yes, confirmed for Fictional Ria'); await click('Enrol Fictional Ria'); expect(calls).toEqual([['enrol_trial_child', true]]);
  });
  it('TF-5 no same-name child: no warning, enrol is the normal path', async () => {
    const calls: any[] = [];
    await mount(client([ready], (n, a) => { if (n !== 'sweep_trial_requests') calls.push([n, a.confirm_new_child]); return { data: 'new-id', error: null }; }, [{ name: 'Fictional Ria', archived_at: '2026-01-01' }]));
    expect(text()).not.toContain('Records are never merged by name.'); await click('Enrol Fictional Ria'); expect(calls).toEqual([['enrol_trial_child', undefined]]);
  });
  it('TF-6 when the database refuses a same-name enrol the warning appears even if the roster could not be read', async () => {
    await mount(client([ready], n => n === 'enrol_trial_child' ? { data: null, error: { message: 'A child named Fictional Ria is already in your academy with this phone. Ask the family' } } : { data: null, error: null }));
    await click('Enrol Fictional Ria'); expect(text()).toContain('A child with this name already exists. Records are never merged by name.');
  });
});
describe('S-12 T12 waitlist offers one family at a time, oldest first', () => {
  it('TF-7 only the oldest waiting family has an Offer seat button, and the copy says so', async () => {
    await mount(client([row('w2', 'Fictional Veer', 'waitlisted', { created_at: '2026-11-02T00:00:00Z', waitlisted_at: '2026-11-02T00:00:00Z' }), row('w1', 'Fictional Mira', 'waitlisted', { created_at: '2026-11-01T00:00:00Z', waitlisted_at: '2026-11-01T00:00:00Z' })]));
    expect(text()).toContain('A free seat is offered to one waiting family at a time, oldest first.');
    expect(els('Offer seat')).toHaveLength(1); expect(el('Offer seat to Fictional Mira')).toBeTruthy();
  });
  it('TF-8 while an offer is open nobody else can be offered', async () => {
    const future = new Date(Date.now() + 3_600_000).toISOString();
    await mount(client([row('w1', 'Fictional Mira', 'waitlisted', { seat_offered_at: '2026-11-03T00:00:00Z', hold_expires_at: future }), row('w2', 'Fictional Veer', 'waitlisted', { created_at: '2026-11-02T00:00:00Z' })]));
    expect(els('Offer seat')).toHaveLength(0);
  });
});
