// @vitest-environment happy-dom
// D-K5-ALERT part 2: the Today owner-notice card (urgent support cases). Owner only; no child content; fails closed; unique keys.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { OwnerNoticesCard } from '../../src/today/OwnerNoticesCard';
import { loadOwnerNotices, markOwnerNoticeRead } from '../../src/today/ownerNotices';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const all = (l: string) => Array.from(host.querySelectorAll(`[aria-label="${l}"]`)) as HTMLElement[];
const text = () => host.textContent ?? '';
const n = (id: string, reference: string, extra: Record<string, unknown> = {}) => ({ id, academy_id: 'a', case_id: `case-${id}`, kind: 'urgent_case', reference, created_at: '2026-12-05T10:00:00Z', read_at: null, ...extra });
type Q = { table?: string; select?: string; is?: [string, unknown]; eq?: [string, unknown]; order?: [string, unknown]; limit?: number };
function client(rows: any[] | null, rpc: (n: string, a: any) => any = () => ({ data: true, error: null })) {
  const q: Q = {}, calls: { rpc: [string, any][]; q: Q } = { rpc: [], q };
  const c: any = { select: (s: string) => { q.select = s; return c; }, is: (k: string, v: unknown) => { q.is = [k, v]; return c; }, eq: (k: string, v: unknown) => { q.eq = [k, v]; return c; },
    order: (k: string, v: unknown) => { q.order = [k, v]; return c; }, limit: (l: number) => { q.limit = l; return c; },
    then: (f: any, r: any) => Promise.resolve(rows === null ? { data: null, error: { message: 'x' } } : { data: rows, error: null }).then(f, r) };
  return { calls, client: { from: (t: string) => { q.table = t; return c; }, rpc: async (name: string, a: any) => { calls.rpc.push([name, a]); return rpc(name, a); } } as any };
}
const mount = async (cl: any, onOpenCase = () => {}) => { await act(async () => { root.render(<OwnerNoticesCard academyId="a" client={cl} onOpenCase={onOpenCase} />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('owner notices service', () => {
  it('ON-01 reads unread notices newest first, at most 20, only the safe columns', async () => {
    const { client: cl, calls } = client([n('1', 'SC-AB12CD')]);
    const r = await loadOwnerNotices(cl, 'a');
    expect(calls.q).toEqual({ table: 'owner_notices', select: 'id,academy_id,case_id,kind,reference,created_at,read_at', is: ['read_at', null], eq: ['academy_id', 'a'], order: ['created_at', { ascending: false }], limit: 20 });
    expect(r).toEqual([{ id: '1', reference: 'SC-AB12CD' }]);
  });
  it('ON-02 drops rows that are not an unread urgent case with a clean SC- reference (never shows free text)', async () => {
    const { client: cl } = client([n('1', 'Riya fell over'), n('2', 'SC-ZZ99ZZ', { kind: 'other' }), n('3', 'SC-AAAAAA', { read_at: '2026-12-05T11:00:00Z' }), n('4', 'SC-QQ11QQ', { academy_id: 'b' }), n('5', 'SC-OK1234')]);
    expect(await loadOwnerNotices(cl, 'a')).toEqual([{ id: '5', reference: 'SC-OK1234' }]);
  });
  it('ON-03 a read failure or a missing client throws (the card fails closed)', async () => {
    await expect(loadOwnerNotices(client(null).client, 'a')).rejects.toThrow(); await expect(loadOwnerNotices(null, 'a')).rejects.toThrow();
  });
  it('ON-04 mark as seen: true marked, false already read, 42501 not yours, anything else failed', async () => {
    const out = async (rpc: any) => markOwnerNoticeRead(client([], rpc).client, 'n1');
    expect(await out(() => ({ data: true, error: null }))).toBe('marked');
    expect(await out(() => ({ data: false, error: null }))).toBe('already');
    expect(await out(() => ({ data: null, error: { code: '42501', message: 'no' } }))).toBe('not_yours');
    expect(await out(() => ({ data: null, error: { code: '500', message: 'boom' } }))).toBe('failed');
    expect(await out(() => { throw new Error('offline'); })).toBe('failed');
    expect(await markOwnerNoticeRead(null, 'n1')).toBe('failed');
  });
});

describe('OwnerNoticesCard', () => {
  it('ON-05 empty: nothing at all is shown', async () => { await mount(client([]).client); expect(text()).toBe(''); });
  it('ON-06 one notice: the exact copy and both actions', async () => {
    await mount(client([n('1', 'SC-AB12CD')]).client);
    expect(text()).toContain('Urgent case SC-AB12CD needs you'); expect(all('Open case')).toHaveLength(1); expect(all('Mark as seen')).toHaveLength(1);
  });
  it('ON-07 many notices: one row each, newest first, no React duplicate-key warning', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await mount(client([n('1', 'SC-AAAAA1'), n('2', 'SC-AAAAA2'), n('3', 'SC-AAAAA3')]).client);
    const t = text(); expect(all('Open case')).toHaveLength(3);
    expect(t.indexOf('SC-AAAAA1')).toBeLessThan(t.indexOf('SC-AAAAA2')); expect(t.indexOf('SC-AAAAA2')).toBeLessThan(t.indexOf('SC-AAAAA3'));
    expect(err.mock.calls.flat().join(' ')).not.toMatch(/same key/i); err.mockRestore();
  });
  it('ON-08 read error: no notice is shown, only the quiet line', async () => {
    await mount(client(null).client); expect(text()).toBe('Could not check urgent cases'); expect(all('Open case')).toHaveLength(0);
  });
  it('ON-09 Open case calls back with the case, Mark as seen removes only that notice and calls the RPC with target_notice', async () => {
    const open = vi.fn(); const { client: cl, calls } = client([n('1', 'SC-AAAAA1'), n('2', 'SC-AAAAA2')]);
    await mount(cl, open);
    await act(async () => { all('Open case')[1].click(); }); expect(open).toHaveBeenCalledTimes(1);
    await act(async () => { all('Mark as seen')[0].click(); }); await tick();
    expect(calls.rpc).toEqual([['mark_owner_notice_read', { target_notice: '1' }]]);
    expect(text()).not.toContain('SC-AAAAA1'); expect(text()).toContain('SC-AAAAA2');
  });
  it('ON-10 already read also disappears; not yours and failure keep the notice and explain', async () => {
    let next: any = { data: false, error: null };
    const { client: cl } = client([n('1', 'SC-AAAAA1'), n('2', 'SC-AAAAA2'), n('3', 'SC-AAAAA3')], () => next);
    await mount(cl);
    await act(async () => { all('Mark as seen')[0].click(); }); await tick(); expect(text()).not.toContain('SC-AAAAA1');
    next = { data: null, error: { code: '42501' } };
    await act(async () => { all('Mark as seen')[0].click(); }); await tick();
    expect(text()).toContain('SC-AAAAA2'); expect(text()).toContain('This notice is not for your account.');
    next = { data: null, error: { code: '500' } };
    await act(async () => { all('Mark as seen')[1].click(); }); await tick();
    expect(text()).toContain('SC-AAAAA3'); expect(text()).toContain('Could not mark it as seen. Try again.');
  });
});
