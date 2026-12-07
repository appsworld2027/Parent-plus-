// @vitest-environment happy-dom
// Browserless interaction test for G6 (ST-01, 02, 04): file, confirm step, once-only request, failure, double tap.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { DataRequestsCard } from '../../src/settings/DataRequestsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const data = async () => ({ students: [{ id: 's', name: 'Fictional Ria' }], enrolments: [], batches: [] });
const mount = async (p: any) => { await act(async () => { root.render(<DataRequestsCard academy="a" academyName="Fictional Arts" timezone="Asia/Kolkata" today="2026-11-30" loadData={data} loadOpen={async () => []} {...p} />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('DataRequestsCard', () => {
  it('ST-01 download delivers a JSON file of the coach\'s data', async () => {
    const deliver = vi.fn(async () => true); await mount({ deliver, client: { rpc: async () => ({ data: { id: 'r', already: false }, error: null }) } }); await click('Download my data');
    expect(deliver).toHaveBeenCalledTimes(1); const [n, content, mime] = deliver.mock.calls[0] as unknown as string[]; expect(n).toBe('coach-plus-data-2026-11-30.json'); expect(JSON.parse(content).students[0].name).toBe('Fictional Ria'); expect(mime).toBe('application/json'); expect(text()).toContain('Your data file is ready.');
  });
  it('ST-04 a failed load or refused share changes nothing and says so', async () => {
    await mount({ loadData: async () => { throw new Error('x'); }, deliver: vi.fn() }); await click('Download my data'); expect(text()).toContain('Your data could not be loaded. Nothing was changed.');
    await act(async () => { root.unmount(); }); root = createRoot(host); await mount({ deliver: async () => false }); await click('Download my data'); expect(text()).toContain('Sharing is not available here. Nothing was changed.');
  });
  it('ST-02 closure needs a confirm tap, cancel does nothing, confirm records once', async () => {
    const rpc = vi.fn(async () => ({ data: { id: 'r', already: false }, error: null })); await mount({ client: { rpc } });
    await click('Request account closure'); expect(text()).toContain('It does not delete anything yet.'); expect(rpc).not.toHaveBeenCalled();
    await click('Cancel'); expect(el('Request account closure')).not.toBeNull(); await click('Request account closure');
    const b = el('Confirm closure request')!; await act(async () => { b.click(); b.click(); }); await tick(); expect(rpc).toHaveBeenCalledTimes(1); expect(rpc).toHaveBeenCalledWith('request_account_action', { target_academy: 'a', kind_in: 'closure' }); expect(text()).toContain('Closure request received. Nothing is deleted yet.');
  });
  it('ST-02 an open request shows its status and hides the button; an existing one is reported', async () => {
    await mount({ loadOpen: async () => ['closure'] }); expect(text()).toContain('Received · awaiting verification'); expect(el('Request account closure')).toBeNull();
    await act(async () => { root.unmount(); }); root = createRoot(host); await mount({ client: { rpc: async () => ({ data: { id: 'r', already: true }, error: null }) } });
    await click('Request account closure'); await click('Confirm closure request'); expect(text()).toContain('You already have an open closure request.');
  });
  it('ST-04 a failed closure request keeps the screen usable', async () => {
    await mount({ client: { rpc: async () => ({ data: null, error: { message: 'x' } }) } }); await click('Request account closure'); await click('Confirm closure request');
    expect(text()).toContain('Could not record the request. Nothing was changed.'); expect(el('Request account closure')).not.toBeNull();
  });
  it('ST-05 (S-45, G8 P96) a verified closure request read from account_requests shows "Verified", a received one "Received · awaiting verification"', async () => {
    const rows = (status: string) => ({ rpc: async () => ({ data: null, error: null }), from: (t: string) => { const c: any = {}; for (const k of ['select', 'eq', 'order']) c[k] = () => c; c.range = () => Promise.resolve({ data: t === 'account_requests' ? [{ id: 'r1', kind: 'closure', status }] : [], error: null }); return c; } });
    await mount({ client: rows('verified'), loadOpen: undefined }); expect(text()).toContain('Account closure request: Verified'); expect(el('Request account closure')).toBeNull();
    await act(async () => { root.unmount(); }); root = createRoot(host); await mount({ client: rows('received'), loadOpen: undefined }); expect(text()).toContain('Account closure request: Received · awaiting verification');
  });
});
