// @vitest-environment happy-dom
// Browserless INTERACTION test: two quick taps on Save must create one trial request (independent review P3 #3).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { TrialRequestsCard } from '../../src/trials/TrialRequestsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement;
const chain: any = { select: () => chain, eq: () => chain, order: () => chain, limit: () => chain, then: (f: any) => Promise.resolve({ data: [], error: null }).then(f) };
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('TrialRequestsCard double tap', () => {
  it('TR-RV two taps on Save call log_trial_request once', async () => {
    let calls = 0; let release!: () => void; const gate = new Promise<void>(r => { release = r; });
    const client: any = { from: () => chain, rpc: async (name: string) => { if (name === 'log_trial_request') { calls++; await gate; } return { data: 'id-1', error: null }; } };
    await act(async () => { root.render(<TrialRequestsCard academy="a" academyName="Fictional Studio" batch="b" batchName="Fictional Clay" client={client} />); }); await tick();
    await act(async () => { el('Add a trial request').click(); }); await tick();
    await type('Trial child name', 'Fictional Mira');
    const save = el('Save trial request');
    await act(async () => { save.click(); save.click(); }); await tick();
    release(); await tick();
    expect(calls).toBe(1);
  });
});
