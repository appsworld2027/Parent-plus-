// @vitest-environment happy-dom
// V7 S-42 (prototype v4 V.feetypes "Packs, terms and camps", type Camp): records-only page; "Add a camp" takes capacity, fee and kit fee
// and lists them as separate lines. Saves through create_workshop (fails closed: an unconfirmed save shows an error and adds nothing).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('expo-crypto', () => ({ randomUUID: () => 'camp-1' }));
import { PacksTermsCamps } from '../../src/workshops/PacksTermsCamps';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement, rows: any[], fail: boolean, calls: any[];
const db = {
  rpc: async (name: string, args: any) => { calls.push([name, args]); if (fail) return { data: null, error: { message: 'Fictional failure' } };
    rows.push({ id: args.workshop_id, title: args.title_in, starts_on: args.starts_on_in, ends_on: args.ends_on_in, capacity: args.capacity_in, fee_paise: args.fee_paise_in, kit_fee_paise: args.kit_fee_paise_in, status: 'open' }); return { data: args.workshop_id, error: null }; },
  from: (t: string) => { const b: any = { select: () => b, eq: () => b, order: () => b, limit: () => b, then: (r: any) => Promise.resolve({ data: t === 'workshops' ? rows : [], error: null }).then(r) }; return b; },
};
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const q = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const click = async (l: string) => { await act(async () => { q(l)!.click(); }); await tick(); };
const type = async (l: string, v: string) => { const el = q(l) as HTMLInputElement; await act(async () => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!; set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
const mount = async () => { await act(async () => { root.render(<PacksTermsCamps academy="a" db={db as never} today="2026-12-20" />); }); await tick(); };
beforeEach(() => { rows = []; fail = false; calls = []; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const texts = () => [...host.querySelectorAll('*')].filter(e => e.children.length === 0).map(e => e.textContent);
describe('PacksTermsCamps', () => {
  it('PTC-01 shows the v4 heading and the records-only line; empty state says no camps yet', async () => {
    await mount(); expect(host.textContent).toContain('Packs, terms and camps');
    expect(host.textContent).toContain('Records only. No money moves through the app. Monthly fees stay under Fees.');
    expect(host.textContent).toContain('No camps yet.'); expect(q('Add a camp')).not.toBeNull();
  });
  it('PTC-02 Add a camp: capacity 10, fee 2000, kit 300 saved as separate lines', async () => {
    await mount(); await click('Add a camp');
    await type('Camp capacity', '10'); await type('Camp fee', '2000'); await type('Camp kit fee', '300'); await click('Save camp');
    expect(calls[0][1]).toMatchObject({ target_academy: 'a', title_in: 'Camp', starts_on_in: '2026-12-20', ends_on_in: '2026-12-20', capacity_in: 10, fee_paise_in: 200000, kit_fee_paise_in: 30000 });
    const t = texts(); expect(t).toContain('Fee ₹2,000'); expect(t).toContain('Kit ₹300'); expect(t).toContain('Capacity 10');
  });
  it('PTC-03 no kit fee: no kit line is shown', async () => {
    await mount(); await click('Add a camp'); await type('Camp capacity', '5'); await type('Camp fee', '800'); await click('Save camp');
    expect(texts()).toContain('Fee ₹800'); expect(texts().some(x => x?.startsWith('Kit '))).toBe(false);
  });
  it('PTC-04 a capacity of 0 or a bad fee is refused with a clear message and nothing is saved', async () => {
    await mount(); await click('Add a camp'); await type('Camp capacity', '0'); await type('Camp fee', '100'); await click('Save camp');
    expect(host.textContent).toContain('Capacity must be at least 1.'); expect(calls.length).toBe(0);
    await type('Camp capacity', '3'); await type('Camp fee', 'abc'); await click('Save camp');
    expect(host.textContent).toContain('Fee must be an amount in rupees, zero or more.'); expect(calls.length).toBe(0);
  });
  it('PTC-05 the server refuses: an error is shown and no camp appears', async () => {
    fail = true; await mount(); await click('Add a camp'); await type('Camp capacity', '10'); await type('Camp fee', '2000'); await click('Save camp');
    expect(host.textContent).toContain('Fictional failure'); expect(texts()).not.toContain('Capacity 10');
  });
});
