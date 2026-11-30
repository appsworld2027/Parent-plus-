// @vitest-environment happy-dom
// Browserless interaction test for G9 own holidays (HD-01..03, HD-07): add, order, remove, refusal, failure, double tap.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { HolidaysCard } from '../../src/holidays/HolidaysCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const h = (id: string, on_date: string, name: string) => ({ id, on_date, name });
function client(rows: any[], rpc: (n: string, a: any) => any, failLoad = false) {
  const mk = () => { const c: any = { select: () => c, eq: () => c, order: () => c, range: () => c, then: (f: any) => Promise.resolve(failLoad ? { data: null, error: { message: 'x' } } : { data: rows, error: null }).then(f) }; return c; };
  return { from: () => mk(), rpc: async (n: string, a: any) => rpc(n, a) } as any;
}
const mount = async (c: any) => { await act(async () => { root.render(<HolidaysCard academy="a" client={c} />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('HolidaysCard', () => {
  it('HD-01 empty state, and holidays listed in date order', async () => { await mount(client([], () => ({}))); expect(text()).toContain('No holidays saved.'); await act(async () => { root.unmount(); }); root = createRoot(host); await mount(client([h('2', '2026-12-30', 'Late'), h('1', '2026-12-02', 'Early')], () => ({}))); expect(text().indexOf('Early')).toBeLessThan(text().indexOf('Late')); });
  it('HD-02 an impossible date or blank name is refused with no call', async () => {
    const calls: any[] = []; await mount(client([], (n, a) => { calls.push([n, a]); return { data: 'x', error: null }; }));
    await type('Holiday date', '2026-02-30'); await type('Holiday name', 'Break'); await click('Add holiday'); expect(text()).toContain('YYYY-MM-DD');
    await type('Holiday date', '2026-12-24'); await type('Holiday name', ' '); await click('Add holiday'); expect(text()).toContain('Enter a name'); expect(calls).toHaveLength(0);
  });
  it('HD-01/07 valid add calls once even on double tap and clears the fields', async () => {
    const calls: any[] = []; let release!: () => void; const gate = new Promise<void>(r => { release = r; }); const rows: any[] = [];
    await mount(client(rows, async (n, a) => { calls.push([n, a]); await gate; rows.push(h('1', '2026-12-24', 'Fictional break')); return { data: '1', error: null }; }));
    await type('Holiday date', '2026-12-24'); await type('Holiday name', 'Fictional break'); const b = el('Add holiday')!; await act(async () => { b.click(); b.click(); }); await tick(); release(); await tick();
    expect(calls).toEqual([['add_academy_holiday', { target_academy: 'a', on_in: '2026-12-24', name_in: 'Fictional break' }]]); expect(text()).toContain('2026-12-24 · Fictional break'); expect((el('Holiday date') as HTMLInputElement).value).toBe('');
  });
  it('HD-02 a database refusal (duplicate) shows a readable message and keeps the list', async () => { await mount(client([h('1', '2026-12-24', 'A')], () => ({ data: null, error: { message: 'dup' } }))); await type('Holiday date', '2026-12-24'); await type('Holiday name', 'B'); await click('Add holiday'); expect(text()).toContain('already be a holiday'); expect(text()).toContain('A'); });
  it('HD-03 remove calls the function', async () => { const calls: any[] = []; await mount(client([h('1', '2026-12-24', 'Break')], (n, a) => { calls.push([n, a]); return { data: true, error: null }; })); await click('Remove Break 2026-12-24'); expect(calls).toEqual([['remove_academy_holiday', { target_holiday: '1' }]]); });
  it('HD-07 load failure offers Try again', async () => { await mount(client([], () => ({}), true)); expect(text()).toContain('could not be loaded'); expect(el('Try again')).not.toBeNull(); });
});
