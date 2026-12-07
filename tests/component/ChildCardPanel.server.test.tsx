// @vitest-environment happy-dom
// V7 S-27 T9 client leg: the card panel stores the approval in public.child_cards (approve_child_card) and withdraws it there
// (withdraw_child_card) on reopen or when the records change. Approval fails closed: if the server refuses, nothing is approved.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const send = vi.hoisted(() => vi.fn(async (..._a: any[]) => ['h1']));
const rpc = vi.hoisted(() => vi.fn(async (..._a: any[]) => ({ data: null, error: null as unknown })));
const state = vi.hoisted(() => ({ att: [{ session_id: 's1', status: 'present' }] as any[] }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-fixed' }));
vi.mock('../../src/reports/sendReport', async () => ({ ...(await vi.importActual<object>('../../src/reports/sendReport')), sendMonthlyReportInApp: send }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/auth/client', async () => {
  const { fakeSupabase } = await import('../support/fakeSupabase');
  const now = new Date().toISOString();
  const { client } = fakeSupabase(c => c.table === 'class_sessions' ? { data: [{ id: 's1', starts_at: now, status: 'held' }, { id: 's2', starts_at: now, status: 'held' }] } : c.table === 'attendance' ? { data: state.att } : { data: [] });
  return { supabase: { ...client, rpc } };
});
import { ChildCardPanel, SNAPSHOT_V4 } from '../../src/reports/ChildCardPanel';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement, store: Record<string, string>;
const kv = { getItem: async (k: string) => store[k] ?? null, setItem: async (k: string, v: string) => { store[k] = v; }, removeItem: async (k: string) => { delete store[k]; } };
const tick = async () => { for (let i = 0; i < 14; i++) await act(async () => { await Promise.resolve(); }); };
const q = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const click = async (l: string) => { await act(async () => { q(l)!.click(); }); await tick(); };
const mount = async () => { await act(async () => { root.render(<ChildCardPanel academy="a" academyName="Fictional Academy" timezone="Asia/Kolkata" student="s" name="Fictional Ria" disabled={false} kv={kv} />); }); await tick(); };
const calls = (fn: string) => rpc.mock.calls.filter(c => c[0] === fn);
beforeEach(() => { send.mockClear(); rpc.mockReset(); rpc.mockImplementation(async () => ({ data: null, error: null })); store = {}; state.att = [{ session_id: 's1', status: 'present' }]; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('ChildCardPanel server card (S-27 T9)', () => {
  it('CS-01 Approve stores the card on the server with month, signature, idea and text', async () => {
    await mount(); await click('Approve card');
    expect(host.textContent).toContain('Approved. Send it to this family inside Parent Plus.');
    const [[, args]] = calls('approve_child_card') as any;
    expect(args).toMatchObject({ target_academy: 'a', target_student: 's', card_idea: '' });
    expect(args.card_month).toMatch(/^\d{4}-\d{2}$/); expect(args.card_signature).toBe(JSON.parse(Object.values(store)[0]).fingerprint);
    expect(args.card_body).toContain('Fictional Ria');
  });
  it('CS-02 the server refuses: nothing is approved on the device and the coach is told', async () => {
    rpc.mockImplementation(async () => ({ data: null, error: { code: '42501' } }));
    await mount(); await click('Approve card');
    expect(host.textContent).not.toContain('Approved. Send it'); expect(Object.keys(store)).toEqual([]);
    expect(host.textContent).toContain('The card could not be approved. Check the connection and try again.');
  });
  it('CS-03 Reopen to edit withdraws the server card', async () => {
    await mount(); await click('Approve card'); await click('Reopen to edit');
    expect(calls('withdraw_child_card').length).toBe(1);
    expect(calls('withdraw_child_card')[0][1]).toMatchObject({ target_academy: 'a', target_student: 's' });
  });
  it('CS-04 records changed after approval: the server card is withdrawn on the next load', async () => {
    await mount(); await click('Approve card'); await act(async () => { root.unmount(); });
    state.att = [{ session_id: 's1', status: 'present' }, { session_id: 's2', status: 'absent' }]; root = createRoot(host); await mount();
    expect(host.textContent).toContain('The records changed after you approved this card. Check it again.');
    expect(calls('withdraw_child_card').length).toBe(1);
  });
  it('CS-05 records changed between approval and Send: nothing is sent and the server card is withdrawn', async () => {
    await mount(); await click('Approve card'); state.att = [{ session_id: 's1', status: 'present' }, { session_id: 's2', status: 'absent' }];
    await click('Send card in Parent Plus');
    expect(send).not.toHaveBeenCalled(); expect(calls('withdraw_child_card').length).toBe(1);
  });
  it('CS-06 (G7 P98) Reopen waits for the server withdraw; if it fails the card stays approved and the coach is told', async () => {
    await mount(); await click('Approve card');
    rpc.mockImplementation(async (fn: string) => fn === 'withdraw_child_card' ? { data: null, error: { code: '08006' } } : { data: null, error: null });
    await click('Reopen to edit');
    expect(host.textContent).toContain('The card could not be withdrawn. Check the connection and try again.');
    expect(q('Reopen to edit')).not.toBeNull(); expect(Object.keys(store).length).toBe(1);
  });
  it('CS-07 (G7 P98) records changed and the server withdraw fails: the coach is told and nothing can be sent', async () => {
    await mount(); await click('Approve card'); await act(async () => { root.unmount(); });
    rpc.mockImplementation(async (fn: string) => fn === 'withdraw_child_card' ? { data: null, error: { code: '08006' } } : { data: null, error: null });
    state.att = [{ session_id: 's1', status: 'present' }, { session_id: 's2', status: 'absent' }]; root = createRoot(host); await mount();
    expect(host.textContent).toContain('The records changed after you approved this card. Check it again.');
    expect(host.textContent).toContain('The card could not be withdrawn. Check the connection and try again.');
    expect(q('Send card in Parent Plus')).toBeNull();
  });
  it('CS-08 (G7 P98) the server refuses promise wording in the card: the coach sees the reason, nothing is approved', async () => {
    rpc.mockImplementation(async () => ({ data: null, error: { code: '22023', message: 'The card promises an outcome. Edit the note so it says what happened in class.' } }));
    await mount(); await click('Approve card');
    expect(host.textContent).toContain('The card promises an outcome. Edit the note so it says what happened in class.');
    expect(Object.keys(store)).toEqual([]);
  });
  it('CS-09 (G7 P98, S-27 c) a sent card is a dated snapshot: the panel says a later change makes a new card and the sent one is not edited', async () => {
    await mount(); await click('Approve card'); await click('Send card in Parent Plus');
    expect(host.textContent).toContain(SNAPSHOT_V4);
  });
});

