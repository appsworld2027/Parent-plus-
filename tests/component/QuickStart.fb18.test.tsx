// @vitest-environment happy-dom
// FB18-E: the quick start asks class, then students, then the session time; the saved class reuses the class length from setup.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
let n = 0;
vi.mock('expo-crypto', () => ({ randomUUID: () => `id-${++n}` }));
import { QuickStart } from '../../src/quickstart/QuickStart';
import type { Deps } from '../../src/quickstart/plan';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const field = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLInputElement;
const type = async (l: string, v: string) => { const el = field(l); const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; await act(async () => { Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); };
const mount = async (p: any = {}, d?: Deps) => { await act(async () => { root.render(<QuickStart deps={d ?? { saveBatch: async () => {}, saveChild: async () => {}, saveClass: async () => {} }} onReady={() => {}} {...p} />); }); };
describe('FB18-E QuickStart flow', () => {
  it('QF-01 fields run class, students, then the session time', async () => {
    await mount();
    const labels = [...host.querySelectorAll('input,textarea')].map(e => e.getAttribute('aria-label'));
    expect(labels).toEqual(['Class name', 'First names, one per line', 'Start time today (24-hour)']);
  });
  it('QF-02 the class is saved with the class length from setup (no extra question)', async () => {
    const times: string[] = []; await mount({ classLengthMin: 45 }, { saveBatch: async () => {}, saveChild: async () => {}, saveClass: async (_i, _b, s, e) => { times.push(`${s}-${e}`); } });
    expect(host.textContent).not.toMatch(/class length|how long/i);
    await type('Class name', 'Saturday Art'); await type('First names, one per line', 'Aarav'); await type('Start time today (24-hour)', '16:30');
    await act(async () => { (host.querySelector('[aria-label="Create my class"]') as HTMLElement).click(); }); for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); });
    expect(times).toEqual(['16:30-17:15']);
  });
  it('QF-03 empty students shows the existing refusal and saves nothing', async () => {
    const calls: string[] = []; await mount({}, { saveBatch: async () => { calls.push('b'); }, saveChild: async () => {}, saveClass: async () => {} });
    await type('Class name', 'Art'); await type('Start time today (24-hour)', '16:30');
    await act(async () => { (host.querySelector('[aria-label="Create my class"]') as HTMLElement).click(); });
    expect(host.textContent).toContain('Add at least one child'); expect(calls).toEqual([]);
  });
  it('QF-04 answers given at setup are not asked again and are used', async () => {
    const seen: string[] = []; await mount({ setup: { className: 'Saturday Art', startTime: '16:30' }, classLengthMin: 45 }, { saveBatch: async (_i, n) => { seen.push(n); }, saveChild: async () => {}, saveClass: async (_i, _b, st, e) => { seen.push(`${st}-${e}`); } });
    expect([...host.querySelectorAll('input,textarea')].map(e => e.getAttribute('aria-label'))).toEqual(['First names, one per line']);
    await type('First names, one per line', 'Aarav');
    await act(async () => { (host.querySelector('[aria-label="Create my class"]') as HTMLElement).click(); }); for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); });
    expect(seen).toEqual(['Saturday Art', '16:30-17:15']);
  });
});
