// @vitest-environment happy-dom
// Browserless component test for DEF-A4 (time + family reply before accept/enrol) and DEF-A5 (accepted rows stay visible).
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
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const row = (id: string, name: string, status: string, extra: Record<string, unknown> = {}) => ({ id, batch_id: 'b', child_name: name, guardian_phone: '+910000000001', note: null, status, decision_note: null, created_at: '2026-11-01T00:00:00Z', proposed_time: null, seat_offered_at: null, family_reply: null, enrolled_student_id: null, ...extra });
// A fake that honours order and limit like the database does.
function client(rows: any[], rpc: (n: string, a: any) => any = () => ({ data: null, error: null })) {
  const mk = () => {
    const c: any = { _asc: true, _lim: 1e9, select: () => c, eq: () => c, in: (_: string, st: string[]) => { c._st = st; return c; }, order: (_: string, o: any) => { c._asc = o.ascending; return c; }, limit: (n: number) => { c._lim = n; return c; },
      then: (f: any) => { const d = rows.filter(r => c._st.includes(r.status)).sort((a, b) => (Date.parse(a.created_at) - Date.parse(b.created_at)) * (c._asc ? 1 : -1)).slice(0, c._lim); return Promise.resolve({ data: d, error: null }).then(f); } };
    return c;
  };
  return { from: () => mk(), rpc: async (n: string, a: any) => rpc(n, a) } as any;
}
const mount = async (c: any) => { await act(async () => { root.render(<TrialRequestsCard academy="a" academyName="Fictional Studio" batch="b" batchName="Fictional Clay" client={c} />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('trial guards card', () => {
  it('TG-C1 DEF-A5 an old accepted request stays visible after many newer closed ones', async () => {
    const closed = Array.from({ length: 30 }, (_, i) => row(`d${i}`, `Fictional Closed ${i}`, 'declined', { created_at: `2026-11-${String(2 + (i % 20)).padStart(2, '0')}T00:00:00Z` }));
    await mount(client([row('old', 'Fictional Oldaccept', 'accepted', { created_at: '2026-10-01T00:00:00Z', proposed_time: 'Sat' }), ...closed]));
    expect(text()).toContain('Fictional Oldaccept · Accepted');
  });
  it('TG-C2 DEF-A5 more than five accepted requests are all shown', async () => {
    const acc = Array.from({ length: 8 }, (_, i) => row(`a${i}`, `Fictional Acc ${i}`, 'accepted', { proposed_time: 'Sat', created_at: `2026-11-0${i + 1}T00:00:00Z` }));
    await mount(client(acc));
    for (let i = 0; i < 8; i++) expect(text()).toContain(`Fictional Acc ${i} · Accepted`);
  });
  it('TG-C3 DEF-A4 Accept is not offered, and says why, until a time is proposed', async () => {
    const calls: string[] = []; await mount(client([row('r1', 'Fictional Ria', 'requested')], n => { if (n !== 'sweep_trial_requests') calls.push(n); return { data: null, error: null }; }));
    expect(el('Accept Fictional Ria')).toBeNull(); expect(text()).toContain('Propose a time before accepting');
    expect(calls).toEqual([]);
  });
  it('TG-C4 DEF-A4 Accept appears once the request has a proposed time', async () => {
    await mount(client([row('r1', 'Fictional Ria', 'requested', { proposed_time: 'Sat 4 pm' })])); expect(el('Accept Fictional Ria')).toBeTruthy();
  });
  it('TG-C5 DEF-A4 an accepted request shows family-reply buttons and no Enrol until yes', async () => {
    await mount(client([row('r1', 'Fictional Tara', 'accepted', { proposed_time: 'Sat 4 pm' })]));
    expect(el('Enrol Fictional Tara')).toBeNull(); expect(el('Family said yes for Fictional Tara')).toBeTruthy(); expect(el('Family said no for Fictional Tara')).toBeTruthy();
  });
  it('TG-C6 DEF-A4 logging the family yes calls log_seat_reply and then Enrol appears', async () => {
    const rows: any[] = [row('r1', 'Fictional Tara', 'accepted', { proposed_time: 'Sat 4 pm' })]; const calls: any[] = [];
    await mount(client(rows, (n, a) => { if (n !== 'sweep_trial_requests') calls.push([n, a]); if (n === 'log_seat_reply') rows[0].family_reply = 'accepted'; return { data: null, error: null }; }));
    await click('Family said yes for Fictional Tara');
    expect(calls).toEqual([['log_seat_reply', { target_request: 'r1', reply_in: 'accepted' }]]); expect(el('Enrol Fictional Tara')).toBeTruthy();
  });
  it('TG-C7 DEF-A4 a refused family reply shows a readable message and enrol stays hidden', async () => {
    await mount(client([row('r1', 'Fictional Tara', 'accepted', { proposed_time: 'Sat' })], () => ({ data: null, error: { message: 'No open offer' } })));
    await click('Family said yes for Fictional Tara'); expect(text()).toContain('Could not save the family reply'); expect(el('Enrol Fictional Tara')).toBeNull();
  });
  it('TG-C8 review: a refused enrol shows the database reason to the coach', async () => {
    const msg = 'A child with this name already exists without a matching phone. Add the phone in the roster or confirm the child first';
    await mount(client([row('r1', 'Fictional Tara', 'accepted', { proposed_time: 'Sat', family_reply: 'accepted' })], () => ({ data: null, error: { message: msg } })));
    await click('Enrol Fictional Tara'); expect(text()).toContain(msg);
  });
});
