// @vitest-environment happy-dom
// QA-DEF-2002: the family detail header and the "what this parent sees" footer follow Create invitation and Approve without leaving the screen. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const svc = vi.hoisted(() => ({ loadFamilies: vi.fn(), loadBatchMembership: vi.fn(), familiesFailure: () => 'The Families list could not be loaded.', disconnectFamily: vi.fn() }));
vi.mock('../../src/roster/familiesService', () => svc);
vi.mock('../../src/roster/FamiliesScreen', () => ({ FamiliesScreen: (p: { onOpenStudent: (id: string) => void }) => <button role="button" onClick={() => p.onOpenStudent('s1')}>open Ria</button> }));
vi.mock('../../src/roster/PviewScreen', () => ({ PviewScreen: (p: { row: { status: string } }) => <p data-testid="pview">footer:{p.row.status}</p> }));
vi.mock('../../src/roster/ParentLinkCard', () => ({ ParentLinkCard: (p: { onChanged?: () => void }) => <button role="button" onClick={() => p.onChanged?.()}>card action done</button> }));
import { FamiliesMount } from '../../src/ui/FamiliesMount';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const row = (status: string) => ({ student_id: 's1', student_name: 'Ria Test', status, link_id: status === 'connected' ? 'L1' : null, request_id: null, held_count: 0, oldest_held_expires_at: null });
const heldRow = (status: string, held: number) => ({ ...row(status), held_count: held, oldest_held_expires_at: held ? '2026-12-20T00:00:00Z' : null });
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.textContent?.includes(t)) as HTMLElement;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.clearAllMocks(); svc.loadFamilies.mockReset(); svc.loadBatchMembership.mockResolvedValue(undefined); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
describe('FamiliesMount detail refresh (QA-DEF-2002)', () => {
  it('after an invitation the header moves from Not invited to Invited', async () => {
    svc.loadFamilies.mockResolvedValueOnce([row('not_invited')]).mockResolvedValueOnce([row('invited')]);
    await act(async () => { root.render(<FamiliesMount academy="a1" />); });
    await act(async () => { btn('open Ria').click(); });
    expect(host.textContent).toContain('Not invited');
    await act(async () => { btn('card action done').click(); }); await act(async () => {});
    expect(svc.loadFamilies).toHaveBeenCalledTimes(2);
    expect(host.textContent).toContain('Invited'); expect(host.textContent).not.toContain('Not invited'); expect(host.textContent).toContain('footer:invited');
  });
  it('after Approve the header and footer show connected', async () => {
    svc.loadFamilies.mockResolvedValueOnce([row('requested')]).mockResolvedValueOnce([row('connected')]);
    await act(async () => { root.render(<FamiliesMount academy="a1" />); });
    await act(async () => { btn('open Ria').click(); });
    await act(async () => { btn('card action done').click(); }); await act(async () => {});
    expect(host.textContent).toContain('footer:connected'); expect(btn('Disconnect parent')).toBeTruthy();
  });
  it('a failed reload keeps the current detail and shows nothing broken', async () => {
    svc.loadFamilies.mockResolvedValueOnce([row('not_invited')]).mockRejectedValueOnce(new Error('offline'));
    await act(async () => { root.render(<FamiliesMount academy="a1" />); });
    await act(async () => { btn('open Ria').click(); });
    await act(async () => { btn('card action done').click(); }); await act(async () => {});
    expect(host.textContent).toContain('Ria Test'); expect(host.textContent).toContain('footer:not_invited');
  });
  it('after Approve the "Connected. N held updates delivered." notice stays visible although the invite card is gone', async () => {
    svc.loadFamilies.mockResolvedValueOnce([heldRow('requested', 2)]).mockResolvedValueOnce([heldRow('connected', 0)]);
    await act(async () => { root.render(<FamiliesMount academy="a1" />); });
    await act(async () => { btn('open Ria').click(); });
    await act(async () => { btn('card action done').click(); }); await act(async () => {});
    expect(btn('card action done')).toBeUndefined(); expect(host.textContent).toContain('Connected. 2 held updates delivered.');
  });
  it('a reload that finishes after the coach went back to the list does not reopen the family', async () => {
    let late!: (v: unknown) => void;
    svc.loadFamilies.mockResolvedValueOnce([row('not_invited')]).mockReturnValueOnce(new Promise(r => { late = r; }));
    await act(async () => { root.render(<FamiliesMount academy="a1" />); });
    await act(async () => { btn('open Ria').click(); });
    await act(async () => { btn('card action done').click(); });
    await act(async () => { btn('All families').click(); });
    await act(async () => { late([row('invited')]); }); await act(async () => {});
    expect(btn('open Ria')).toBeTruthy(); expect(host.textContent).not.toContain('Ria Test');
  });
});
