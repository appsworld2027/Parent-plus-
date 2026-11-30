// @vitest-environment happy-dom
// Browserless interaction test for G5a (FU-01, 03, 04, 05, 07): add, order, close with outcome, failure, double tap.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { FollowupsCard } from '../../src/followups/FollowupsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const fu = (id: string, title: string, due: string | null, status = 'open', outcome: string | null = null, at = '2026-11-01T00:00:00Z') => ({ id, title, kind: 'other', student_id: null, due_on: due, status, outcome, created_at: at });
function client(rows: any[], rpc: (n: string, a: any) => any, failLoad = false) {
  const mk = () => { const c: any = { select: () => c, eq: () => c, in: (_: string, st: string[]) => { c._st = st; return c; }, order: () => c, limit: () => c, then: (f: any) => Promise.resolve(failLoad ? { data: null, error: { message: 'x' } } : { data: rows.filter(r => !c._st || c._st.includes(r.status)), error: null }).then(f) }; return c; };
  return { from: () => mk(), rpc: async (n: string, a: any) => rpc(n, a) } as any;
}
const mount = async (c: any) => { await act(async () => { root.render(<FollowupsCard academy="a" timezone="Asia/Kolkata" client={c} today="2026-11-30" />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('FollowupsCard', () => {
  it('FU-01 empty state', async () => { await mount(client([], () => ({ data: null, error: null }))); expect(text()).toContain('No follow-ups.'); });
  it('FU-01 blank title refused without a call; valid add calls once even on double tap; fields cleared', async () => {
    let n = 0; let release!: () => void; const gate = new Promise<void>(r => { release = r; }); const rows: any[] = [];
    await mount(client(rows, async () => { n++; await gate; rows.push(fu('f1', 'Call Fictional Ria', null)); return { data: 'f1', error: null }; }));
    await click('Add follow-up'); expect(text()).toContain('Enter what you need to follow up.'); expect(n).toBe(0);
    await type('Follow-up title', 'Call Fictional Ria'); const b = el('Add follow-up')!; await act(async () => { b.click(); b.click(); }); await tick(); release(); await tick();
    expect(n).toBe(1); expect(text()).toContain('Call Fictional Ria'); expect((el('Follow-up title') as HTMLInputElement).value).toBe('');
  });
  it('FU-04 overdue items come first and say Overdue', async () => {
    await mount(client([fu('a', 'Later', '2026-12-05'), fu('b', 'Late fee chase', '2026-11-20'), fu('c', 'No date', null)], () => ({ data: null, error: null })));
    const t = text(); expect(t.indexOf('Late fee chase')).toBeLessThan(t.indexOf('Later')); expect(t.indexOf('Later')).toBeLessThan(t.indexOf('No date')); expect(t).toContain('Overdue');
  });
  it('FU-03 each outcome closes through the database function; there is no plain tick', async () => {
    const calls: [string, any][] = []; await mount(client([fu('a', 'Chase fee', null)], (n, a) => { calls.push([n, a]); return { data: true, error: null }; }));
    expect(el('Close Chase fee')).toBeNull(); await click('Close Chase fee as Paid, recorded'); expect(calls).toEqual([['close_followup', { target_followup: 'a', outcome_in: 'Paid, recorded' }]]);
  });
  it('FU-05 closed items show their outcome', async () => { await mount(client([fu('z', 'Old one', null, 'closed', 'Parent replied')], () => ({ data: null, error: null }))); expect(text()).toContain('Old one'); expect(text()).toContain('Closed: Parent replied'); });
  it('FU-07 a failed add keeps the typed title with a message; load failure shows Try again', async () => {
    await mount(client([], () => ({ data: null, error: { message: 'x' } }))); await type('Follow-up title', 'Keep me'); await click('Add follow-up'); expect(text()).toContain('Could not save the follow-up'); expect((el('Follow-up title') as HTMLInputElement).value).toBe('Keep me');
    await mount(client([], () => ({ data: null, error: null }), true)); expect(text()).toContain('Follow-ups could not be loaded.'); expect(el('Try again')).toBeTruthy();
  });
});
