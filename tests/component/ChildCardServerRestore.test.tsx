// @vitest-environment happy-dom
// QA-DEF-2503 (S-27): an approved child card stays approved after signing in again (device storage empty): the panel reads the
// approved public.child_cards row and uses it while its signature still matches the records. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const rpc = vi.hoisted(() => vi.fn(async (..._a: any[]) => ({ data: null, error: null as unknown })));
const state = vi.hoisted(() => ({ cards: [] as any[], cardsError: null as unknown, cardCalls: [] as any[] }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-fixed' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/auth/client', async () => {
  const { fakeSupabase } = await import('../support/fakeSupabase');
  const now = new Date().toISOString();
  const { client } = fakeSupabase(c => {
    if (c.table === 'child_cards') { state.cardCalls.push(c.filters); return state.cardsError ? { error: state.cardsError } : { data: state.cards }; }
    return c.table === 'class_sessions' ? { data: [{ id: 's1', starts_at: now, status: 'held' }] } : c.table === 'attendance' ? { data: [{ session_id: 's1', status: 'present' }] } : { data: [] };
  });
  return { supabase: { ...client, rpc } };
});
import { ChildCardPanel } from '../../src/reports/ChildCardPanel';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement, store: Record<string, string>;
const kv = { getItem: async (k: string) => store[k] ?? null, setItem: async (k: string, v: string) => { store[k] = v; }, removeItem: async (k: string) => { delete store[k]; } };
const tick = async () => { for (let i = 0; i < 14; i++) await act(async () => { await Promise.resolve(); }); };
const q = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const mount = async () => { await act(async () => { root.render(<ChildCardPanel academy="a" academyName="Fictional Academy" timezone="Asia/Kolkata" student="s" name="Fictional Ria" disabled={false} kv={kv} />); }); await tick(); };
const unmount = async () => { await act(async () => { root.unmount(); }); root = createRoot(host); };
async function approveOnce(): Promise<any> { await mount(); await act(async () => { q('Approve card')!.click(); }); await tick(); const args = rpc.mock.calls.find(c => c[0] === 'approve_child_card')![1]; await unmount(); store = {}; rpc.mockClear(); return args; }
beforeEach(() => { rpc.mockReset(); rpc.mockImplementation(async () => ({ data: null, error: null })); store = {}; state.cards = []; state.cardsError = null; state.cardCalls = []; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('ChildCardPanel restores the server approval (QA-DEF-2503)', () => {
  it('signed in again on an empty device: the approved server card is shown as approved, nothing is withdrawn', async () => {
    const a = await approveOnce();
    state.cards = [{ status: 'approved', signature: a.card_signature, idea: a.card_idea, card_text: a.card_body, approved_at: '2026-12-06T10:00:00Z' }];
    await mount();
    expect(host.textContent).toContain('Approved. Send it to this family inside Parent Plus.'); expect(q('Approve card')).toBeNull();
    expect(rpc.mock.calls.filter(c => c[0] === 'withdraw_child_card')).toEqual([]);
    expect(JSON.stringify(state.cardCalls[0])).toContain('"status","approved"');
  });
  it('a server card whose signature no longer matches the records is treated as withdrawn', async () => {
    const a = await approveOnce();
    state.cards = [{ status: 'approved', signature: 'old-signature', idea: a.card_idea, card_text: a.card_body, approved_at: '2026-12-01T10:00:00Z' }];
    await mount();
    expect(host.textContent).toContain('The records changed after you approved this card. Check it again.'); expect(q('Approve card')).not.toBeNull();
  });
  it('no server card, or the read fails: the card simply asks for approval (fail closed)', async () => {
    await mount(); expect(q('Approve card')).not.toBeNull(); await unmount();
    state.cardsError = { message: 'offline' }; await mount(); expect(q('Approve card')).not.toBeNull(); expect(host.textContent).not.toContain('Approved. Send it');
  });
});
