// @vitest-environment happy-dom
// S-13/S-14 (V3): invite screen = status, held note, disconnect with confirm text.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const disconnect = vi.hoisted(() => vi.fn());
vi.mock('../../src/roster/familiesService', () => ({ disconnectFamily: disconnect, familiesFailure: () => 'The Families list could not be loaded. Check your connection and try again.' }));
vi.mock('../../src/roster/ParentLinkCard', () => ({ ParentLinkCard: (p: { name: string }) => <div data-testid="link-card">card for {p.name}</div> }));
import { InviteScreen } from '../../src/roster/InviteScreen';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const row = (status: string, held = 0) => ({ student_id: '2', student_name: 'Aditya', status, link_id: status === 'connected' ? 'L1' : null, request_id: null, held_count: held, oldest_held_expires_at: held ? '2026-12-20T00:00:00Z' : null }) as never;
const show = async (r: never, onDone = vi.fn()) => { await act(async () => { root.render(<InviteScreen academy="a1" row={r} coachName="Meera" academyName="Art" onDone={onDone} now={() => new Date('2026-12-10T00:00:00Z')} />); }); return onDone; };
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.textContent === t) as HTMLElement | undefined;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); disconnect.mockReset(); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
describe('InviteScreen', () => {
  it('shows status, held note and the reused invite card for an unconnected family', async () => {
    await show(row('invited', 2));
    expect(host.textContent).toContain('Aditya'); expect(host.textContent).toContain('Invited');
    expect(host.textContent).toContain('2 updates are held until this family connects');
    expect(host.querySelector('[data-testid=link-card]')).not.toBeNull();
    expect(btn('Disconnect parent')).toBeUndefined();
  });
  it('S-14 disconnect asks first with the exact text, and does nothing until confirmed', async () => {
    await show(row('connected'));
    await act(async () => { btn('Disconnect parent')!.click(); });
    expect(host.textContent).toContain('Parent access ends at once. Held updates are not delivered.');
    expect(disconnect).not.toHaveBeenCalled();
    await act(async () => { btn('Keep connected')!.click(); });
    expect(disconnect).not.toHaveBeenCalled(); expect(host.textContent).not.toContain('Held updates are not delivered');
  });
  it('confirming disconnects the link once and reports done', async () => {
    disconnect.mockResolvedValue(undefined);
    const done = await show(row('connected'));
    await act(async () => { btn('Disconnect parent')!.click(); });
    await act(async () => { btn('Disconnect now')!.click(); await Promise.resolve(); });
    expect(disconnect).toHaveBeenCalledTimes(1); expect(disconnect).toHaveBeenCalledWith('L1'); expect(done).toHaveBeenCalled();
  });
  it('a failed disconnect shows an error and stays connected', async () => {
    disconnect.mockRejectedValue(new Error('x'));
    const done = await show(row('connected'));
    await act(async () => { btn('Disconnect parent')!.click(); });
    await act(async () => { btn('Disconnect now')!.click(); await Promise.resolve(); });
    expect(host.querySelector('[role=alert]')).not.toBeNull(); expect(done).not.toHaveBeenCalled();
  });
  it('a child who left offers no invite', async () => {
    await show(row('left'));
    expect(host.textContent).toContain('Left: parent access ended'); expect(host.querySelector('[data-testid=link-card]')).toBeNull();
  });
});
