// @vitest-environment happy-dom
// QA-DEF-2907 and QA-DEF-2505 (P104): Support and safety shows a clean case list ("Open a case", safeguarding note);
// "Try again" appears only after a failed load; an aborted first request is retried once and never shown as a failure;
// a superseded load never overwrites a newer one. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { SupportCasesCard } from '../../src/support/SupportCasesCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const row = { id: 'c1', category: 'other', urgency: 'normal', summary: 'Fictional gate query', status: 'open', outcome: null, created_at: '2026-11-01T00:00:00Z' };
type Answer = { data: any; error: any } | Promise<{ data: any; error: any }>;
// Each support_cases list read takes the next answer for its status (open / closed); default: rows.
function client(next: (status: string) => Answer | undefined) {
  const mk = () => { const c: any = { select: () => c, eq: () => c, in: (_: string, st: string[]) => { c._st = st[0]; return c; }, order: () => c, limit: () => c,
    then: (f: any, r: any) => Promise.resolve(next(c._st) ?? { data: c._st === 'open' ? [row] : [], error: null }).then(f, r) }; return c; };
  return { from: () => mk(), rpc: async () => ({ data: null, error: null }) } as any;
}
const mount = async (c: any) => { await act(async () => { root.render(<SupportCasesCard academy="a" client={c} deliver={async () => true} build="t" />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('Support and safety case list (QA-DEF-2907)', () => {
  // The "Add case" -> "Open a case" rename is parked until the S-44 V4 suite (another lane) can be updated with it (P28 asked).
  it('keeps the emergency line, shows the safeguarding note and no developer copy', async () => {
    await mount(client(() => undefined));
    expect(el('Add case')).not.toBeNull();
    expect(text()).toContain('Not an emergency service. In immediate danger, call 112.');
    expect(text()).toMatch(/Safeguarding:/);
    expect(text()).not.toMatch(/coding partner/i);
  });
});

describe('Support case loading (QA-DEF-2505)', () => {
  it('a loaded list has no "Try again"', async () => {
    await mount(client(() => undefined));
    expect(text()).toContain('Fictional gate query'); expect(el('Try again')).toBeNull();
  });
  it('an aborted first request is retried once and the list shows, with no failure line', async () => {
    let aborts = 1;
    await mount(client(st => (st === 'open' && aborts-- > 0 ? { data: null, error: { message: 'AbortError: The user aborted a request.', code: '' } } : undefined)));
    expect(text()).toContain('Fictional gate query'); expect(text()).not.toContain('could not be loaded'); expect(el('Try again')).toBeNull();
  });
  it('a thrown DOMException AbortError is retried the same way', async () => {
    let aborts = 1;
    await mount(client(st => { if (st === 'open' && aborts-- > 0) return Promise.reject(Object.assign(new Error('aborted'), { name: 'AbortError' })); return undefined; }));
    expect(text()).toContain('Fictional gate query'); expect(el('Try again')).toBeNull();
  });
  it('a real failure shows the failure line and "Try again", which recovers', async () => {
    let fail = true;
    await mount(client(() => (fail ? { data: null, error: { message: 'permission denied', code: '42501' } } : undefined)));
    expect(text()).toContain('could not be loaded'); expect(el('Try again')).not.toBeNull();
    fail = false; await act(async () => { el('Try again')!.click(); }); await tick();
    expect(text()).toContain('Fictional gate query'); expect(el('Try again')).toBeNull(); expect(text()).not.toContain('could not be loaded');
  });
  it('a slow superseded load cannot overwrite a newer result (academy switch)', async () => {
    let release!: (v: any) => void; const slow = new Promise<any>(r => { release = r; });
    const old = client(st => (st === 'open' ? slow : undefined));
    await mount(old);
    await act(async () => { root.render(<SupportCasesCard academy="b" client={client(st => (st === 'open' ? { data: [{ ...row, id: 'c2', summary: 'Fictional newer case' }], error: null } : undefined))} deliver={async () => true} build="t" />); }); await tick();
    expect(text()).toContain('Fictional newer case');
    release({ data: null, error: { message: 'late failure' } }); await tick();
    expect(text()).toContain('Fictional newer case'); expect(text()).not.toContain('could not be loaded'); expect(el('Try again')).toBeNull();
  });
});
