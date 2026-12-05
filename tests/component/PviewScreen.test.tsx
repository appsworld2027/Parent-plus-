// @vitest-environment happy-dom
// S-14 (V3): "what this parent sees" for one child.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const load = vi.hoisted(() => vi.fn());
vi.mock('../../src/roster/familiesService', () => ({ loadDeliveredUpdates: load, familiesFailure: () => 'The Families list could not be loaded. Check your connection and try again.' }));
import { PviewScreen } from '../../src/roster/PviewScreen';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const row = (status: string, held = 0) => ({ student_id: '2', student_name: 'Aditya', status, link_id: null, request_id: null, held_count: held, oldest_held_expires_at: null }) as never;
const show = async (r: never) => { await act(async () => { root.render(<PviewScreen academy="a1" row={r} className="Art" />); }); await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); load.mockReset(); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
describe('PviewScreen', () => {
  it('not connected: shows nothing and never loads updates', async () => {
    await show(row('invited', 2));
    expect(host.textContent).toContain('This family is not connected, so they see nothing. 2 updates are held.');
    expect(load).not.toHaveBeenCalled();
  });
  it('connected: banner, heading, only this child\'s delivered updates and footer', async () => {
    load.mockResolvedValue([{ id: '5', kind: 'feedback', date: '2026-12-05', text: 'Great focus today' }]);
    await show(row('connected'));
    expect(load).toHaveBeenCalledWith('a1', '2'); expect(host.textContent).toContain('New update from your coach');
    expect(host.textContent).toContain('Aditya · Art'); expect(host.textContent).toContain('Great focus today');
    expect(host.textContent).toContain('Nothing about other families.');
  });
  it('connected with no updates shows the empty line', async () => {
    load.mockResolvedValueOnce([]); await show(row('connected')); expect(host.textContent).toContain('No updates yet.');
  });
  it('a load error shows a message and retry reloads', async () => {
    load.mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce([]); await show(row('connected')); expect(host.textContent).toContain('could not be loaded');
    await act(async () => { (Array.from(host.querySelectorAll('[role=button]')).find(e => e.textContent === 'Try again') as HTMLElement).click(); });
    expect(host.textContent).toContain('No updates yet.');
  });
});
