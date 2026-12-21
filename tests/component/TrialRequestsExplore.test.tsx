// @vitest-environment happy-dom
// FB19 C34 (founder: "This should be in Explore Section and Not in this section"): Trial requests live in Explore (the growth studio) behind a batch picker, not on the batch page. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { TrialRequestsHost, TrialRequestsPanel } from '../../src/trials/TrialRequestsPanel';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const chain: any = { select: () => chain, eq: () => chain, in: () => chain, order: () => chain, limit: () => chain, then: (f: any) => Promise.resolve({ data: [], error: null }).then(f) };
const client: any = { from: () => chain, rpc: async () => ({ data: null, error: null }) };
const batches = [{ id: 'b1', name: 'Fictional Clay Class', archived_at: null }, { id: 'b2', name: 'Fictional Sketch Class', archived_at: null }, { id: 'b3', name: 'Fictional Old Class', archived_at: '2026-01-01' }];
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const mount = async (b = batches) => { await act(async () => { root.render(<TrialRequestsPanel academy="a" academyName="Fictional Studio" batches={b} client={client} />); }); await tick(); };

describe('Explore trial requests mount', () => {
  it('offers one picker button per active batch and the first batch is opened', async () => {
    await mount();
    expect(el('Trial requests for Fictional Clay Class')).toBeTruthy(); expect(el('Trial requests for Fictional Sketch Class')).toBeTruthy();
    expect(el('Trial requests for Fictional Old Class')).toBeNull();
    expect(text()).toContain('Trial requests'); expect(text()).toContain('No trial requests yet.');
  });
  it('picking another batch shows that batch card', async () => {
    await mount(); await act(async () => { el('Trial requests for Fictional Sketch Class')!.click(); }); await tick();
    expect(el('Trial requests for Fictional Sketch Class')!.getAttribute('aria-pressed')).toBe('true');
    expect(el('Add a trial request')).toBeTruthy();
  });
  it('no batch yet: says so and mounts no card', async () => {
    await mount([]);
    expect(text()).toContain('Create a batch to log trial requests.'); expect(el('Add a trial request')).toBeNull();
  });
});

describe('Trials page host', () => {
  const ch = (rows: unknown[], err: unknown = null): any => { const c: any = { select: () => c, eq: () => c, is: () => c, in: () => c, order: () => c, limit: () => c, then: (f: any) => Promise.resolve({ data: rows, error: err }).then(f) }; return c; };
  it('loads the academy batches and shows the picker and card', async () => {
    const client: any = { from: (t: string) => t === 'batches' ? ch(batches.slice(0, 2)) : chain, rpc: async () => ({ data: null, error: null }) };
    await act(async () => { root.render(<TrialRequestsHost academy="a" academyName="Fictional Studio" client={client} />); }); await tick();
    expect(el('Trial requests for Fictional Sketch Class')).toBeTruthy(); expect(el('Add a trial request')).toBeTruthy();
  });
  it('a failed batch load says so and changes nothing', async () => {
    const client: any = { from: () => ch([], { message: 'x' }), rpc: async () => ({ data: null, error: null }) };
    await act(async () => { root.render(<TrialRequestsHost academy="a" academyName="Fictional Studio" client={client} />); }); await tick();
    expect(text()).toContain('Your batches could not be loaded. Nothing was changed.'); expect(el('Add a trial request')).toBeNull();
  });
});
