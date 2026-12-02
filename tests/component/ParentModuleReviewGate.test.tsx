// @vitest-environment happy-dom
// Privacy gate: nothing is shared to Parent until the coach ticks the review checkbox. Covers the pre-existing gap noted in the independent review of PR #111.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
const rpc = vi.hoisted(() => vi.fn(async () => ({ data: ['h1'], error: null })));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-req' }));
vi.mock('../../src/auth/client', () => {
  const chain: any = { select: () => chain, eq: () => chain, order: () => chain, limit: async () => ({ data: [], error: null }) };
  return { supabase: { rpc, from: () => chain } };
});
vi.mock('../../src/observations/service', () => ({ getObservation: async () => ({ observation: { status: 'recorded', revision: 2, session_id: null, note: 'Fictional note' }, recipients: ['s1'], versions: [] }) }));
vi.mock('../../src/class-media/service', () => ({ loadClassMedia: async () => ({ media: [], consents: [] }), mediaSetupError: (e: unknown) => String(e) }));
vi.mock('../../src/roster/service', () => ({ loadRoster: async () => ({ students: [{ id: 's1', name: 'Fictional Ria' }] }) }));
vi.mock('../../src/observations/OpenParentFeedback', () => ({ OpenParentFeedback: () => null }));
import { ParentModuleReview } from '../../src/observations/ParentModuleReview';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 15; i++) await act(async () => { await Promise.resolve(); }); };
const byLabel = (name: string, role: string) => [...host.querySelectorAll(`[role="${role}"]`)].find(n => (n.getAttribute('aria-label') ?? n.textContent) === name) as HTMLElement | undefined;
const press = async (name: string, role = 'button') => { const n = byLabel(name, role); if (!n) throw new Error(`missing ${name}`); await act(async () => { n.click(); }); await tick(); };
beforeEach(async () => {
  rpc.mockClear(); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<ParentModuleReview academy="a1" observation="o1" revision={2} disabled={false} onWorking={() => {}} />); }); await tick();
  await press('Review and share to Parent');
});
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('Parent share privacy gate', () => {
  it('PRV-01 "Share approved feedback to Parent" is disabled and sends nothing until the review checkbox is ticked', async () => {
    const share = byLabel('Share approved feedback to Parent', 'button')!;
    expect(share.getAttribute('aria-disabled') === 'true' || (share as HTMLButtonElement).disabled).toBe(true);
    await act(async () => { share.click(); }); await tick();
    expect(rpc).not.toHaveBeenCalled();
  });
  it('PRV-02 after the checkbox is ticked the share goes through once; unticking blocks it again', async () => {
    await press('I reviewed the feedback, recipients and media for parents', 'checkbox');
    await press('I reviewed the feedback, recipients and media for parents', 'checkbox');
    await act(async () => { byLabel('Share approved feedback to Parent', 'button')!.click(); }); await tick();
    expect(rpc).not.toHaveBeenCalled();
    await press('I reviewed the feedback, recipients and media for parents', 'checkbox');
    await press('Share approved feedback to Parent');
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});
