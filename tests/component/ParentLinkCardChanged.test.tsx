// @vitest-environment happy-dom
// QA-DEF-2002: ParentLinkCard tells its host when an invitation was created or an approval action ended, so the family status can reload. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const db = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock('../../src/auth/client', () => ({ supabase: db }));
vi.mock('../../src/parent/identity', () => ({ identityFailure: () => 'Could not save.' }));
vi.mock('../../src/parent/ParentConnectionApprovals', () => ({ ParentConnectionApprovals: (p: { onWorking: (b: boolean) => void }) => <button role="button" onClick={() => { p.onWorking(true); p.onWorking(false); }}>Approve</button> }));
import { ParentLinkCard } from '../../src/roster/ParentLinkCard';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button],[role=checkbox]')).find(e => e.textContent?.includes(t)) as HTMLElement;
const type = async (label: string, value: string) => { const el = host.querySelector(`[aria-label="${label}"]`) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); }); };
beforeEach(() => {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.clearAllMocks();
  const chain: Record<string, unknown> = {}; chain.select = () => chain; chain.eq = () => chain; chain.then = (f: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(f);
  db.from.mockReturnValue(chain);
});
afterEach(() => { act(() => root.unmount()); host.remove(); });
const show = async (onChanged?: () => void) => { await act(async () => { root.render(<ParentLinkCard academy="a1" student="s1" name="Ria Test" disabled={false} onWorking={() => {}} onChanged={onChanged} />); }); };
describe('ParentLinkCard onChanged (QA-DEF-2002)', () => {
  it('fires once after an invitation is created', async () => {
    db.rpc.mockResolvedValue({ data: 'a'.repeat(64), error: null });
    const changed = vi.fn(); await show(changed);
    await type('Invitation guardian email', 'guardian@example.test');
    await act(async () => { btn('I checked this guardian email').click(); });
    await act(async () => { btn('Create Parent invitation').click(); }); await act(async () => {});
    expect(db.rpc).toHaveBeenCalledWith('issue_parent_link_invite', expect.anything()); expect(changed).toHaveBeenCalledTimes(1);
  });
  it('does not fire when the invitation is refused', async () => {
    db.rpc.mockResolvedValue({ data: null, error: new Error('no') });
    const changed = vi.fn(); await show(changed);
    await type('Invitation guardian email', 'guardian@example.test');
    await act(async () => { btn('I checked this guardian email').click(); });
    await act(async () => { btn('Create Parent invitation').click(); }); await act(async () => {});
    expect(changed).not.toHaveBeenCalled(); expect(host.textContent).toContain('Could not save.');
  });
  it('fires when an approval action ends, and works without the prop (RosterScreen mount)', async () => {
    const changed = vi.fn(); await show(changed);
    await act(async () => { btn('Approve').click(); }); expect(changed).toHaveBeenCalledTimes(1);
    await show(undefined); await act(async () => { btn('Approve').click(); });
  });
});
