// @vitest-environment happy-dom
// P70: the child profile's portfolio card is fed by P54's loadPortfolio(academy, child) (coach-approved, consented items only; #244).
// Any failed read shows nothing approved (fail closed); items never mix children. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { ChildExtras } from '../../src/ui/ChildExtras';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const kv = { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} };
const item = (id: string) => ({ id, session_id: 'c1', subject_ids: ['s1'], kind: 'photo' as const, object_path: `a1/${id}.jpg`, content_type: 'image/jpeg', byte_size: 10, state: 'ready' as const, created_at: '2099-01-05T10:00:00Z' });
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const mount = async (load: any, resolve: any = async (xs: any[]) => Object.fromEntries(xs.map(x => [x.id, `https://example.test/${x.id}`]))) => {
  await act(async () => { root.render(<ChildExtras academy="a1" student="s1" name="Fictional Asha" batchNames={['Chess']} kv={kv} loadPortfolio={load} resolvePortfolio={resolve} />); }); await tick();
  return host.textContent ?? '';
};
describe('ChildExtras portfolio feed (V7, #244)', () => {
  it('asks for this academy and this child only, and shows the approved items', async () => {
    const load = vi.fn(async () => [item('m1'), item('m2')]);
    const t = await mount(load);
    expect(load).toHaveBeenCalledWith('a1', 's1');
    expect(t).not.toContain('Nothing approved for Fictional Asha yet.');
    expect(host.querySelectorAll('[data-item]').length).toBe(2);
  });
  it('fails closed: a failed read shows nothing approved and no error detail', async () => {
    const t = await mount(async () => { throw new Error('rls detail'); });
    expect(t).toContain('Nothing approved for Fictional Asha yet.'); expect(t).not.toContain('rls detail');
  });
  it('an empty list says nothing is approved yet', async () => {
    expect(await mount(async () => [])).toContain('Nothing approved for Fictional Asha yet.');
  });
});
