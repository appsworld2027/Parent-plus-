// @vitest-environment happy-dom
// S-35 coach screen: pending requests, slots with capacity (full / 7 of 8), propose, empty / error / offline states.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { MakeupProposeCard } from '../../../../src/classes/MakeupProposeCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const members = [{ id: 'a', name: 'Fictional Ria', phone: null }];
type D = { requests: any[]; slots: any[] };
function client(d: D, rpc: (n: string, a: any) => any, failLoad = false) {
  const mk = (t: string) => { const c: any = { select: () => c, eq: () => c, in: () => c, order: () => c, limit: () => c, then: (f: any) => Promise.resolve(failLoad ? { data: null, error: { message: 'x' } } : { data: t === 'makeup_slots' ? d.slots : d.requests, error: null }).then(f) }; return c; };
  return { from: (t: string) => mk(t), rpc: async (n: string, a: any) => rpc(n, a) } as any;
}
const mount = async (c: any) => { await act(async () => { root.render(<MakeupProposeCard academy="ac" batch="b" timezone="Asia/Kolkata" members={members} client={c} />); }); await tick(); };
const req = (o: any = {}) => ({ id: 'r1', student_id: 'a', original_session_id: 's1', reason: 'excused', status: 'requested', slot_id: null, expires_at: null, ...o });
const slot = (o: any = {}) => ({ id: 'sl1', batch_id: 'b', starts_at: '2026-12-12T10:30:00Z', capacity: 8, booked_base: 7, ...o });
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('MakeupProposeCard (S-35)', () => {
  it('empty state', async () => { await mount(client({ requests: [], slots: [] }, () => ({ data: null, error: null }))); expect(text()).toContain('No make-up requests right now.'); });
  it('shows 7 of 8 and proposes once; slot call carries ids only', async () => {
    const calls: any[] = []; await mount(client({ requests: [req()], slots: [slot()] }, (n, a) => { calls.push([n, a]); return { data: '2026-12-19T10:30:00Z', error: null }; }));
    expect(text()).toContain('Fictional Ria'); expect(text()).toContain('7 of 8 booked');
    await click('Propose this class to Fictional Ria: 7 of 8 booked');
    expect(calls).toEqual([['propose_makeup_slot', { target_request: 'r1', target_slot: 'sl1' }]]);
    expect(text()).toContain('Proposed. The family sees it in the app only.');
  });
  it('a full slot cannot be proposed', async () => {
    const calls: any[] = []; await mount(client({ requests: [req()], slots: [slot({ booked_base: 8 })] }, (n, a) => { calls.push(n); return { data: 'x', error: null }; }));
    expect(text()).toContain('Full, 8 of 8'); expect(el('Propose this class to Fictional Ria: Full, 8 of 8')?.getAttribute('aria-disabled')).toBe('true');
    await click('Propose this class to Fictional Ria: Full, 8 of 8'); expect(calls).toEqual([]);
  });
  it('accepted requests count toward booked', async () => {
    await mount(client({ requests: [req(), req({ id: 'r2', status: 'accepted', slot_id: 'sl1', student_id: 'z' })], slots: [slot({ booked_base: 6 })] }, () => ({ data: null, error: null })));
    expect(text()).toContain('7 of 8 booked');
  });
  it('creates a class with a size check and refuses bad capacity without a call', async () => {
    const calls: any[] = []; await mount(client({ requests: [req()], slots: [] }, (n, a) => { calls.push([n, a]); return { data: 'sl9', error: null }; }));
    await type('Make-up class date', '2026-12-12'); await type('Make-up class time', '16:00'); await type('Make-up class capacity', '0'); await click('Add make-up class');
    expect(text()).toContain('Class size must be 1 to 100.'); expect(calls).toEqual([]);
    await type('Make-up class capacity', '8'); await type('Make-up class already booked', '3'); await click('Add make-up class');
    expect(calls).toEqual([['create_makeup_slot', { target_batch: 'b', starts_in: '2026-12-12T10:30:00.000Z', capacity_in: 8, booked_in: 3 }]]);
  });
  it('a failed propose shows a reason and keeps the request', async () => {
    await mount(client({ requests: [req()], slots: [slot()] }, () => ({ data: null, error: { message: 'full' } })));
    await click('Propose this class to Fictional Ria: 7 of 8 booked'); expect(text()).toContain('Could not propose that class.'); expect(text()).toContain('Fictional Ria');
  });
  it('load failure and offline show an honest message', async () => {
    await mount(client({ requests: [], slots: [] }, () => ({ data: null, error: null }), true)); expect(text()).toContain('could not be loaded'); expect(text()).toContain('Nothing was changed');
    await act(async () => { root.unmount(); }); root = createRoot(host); await mount(null); expect(text()).toContain('could not be loaded');
  });
});
