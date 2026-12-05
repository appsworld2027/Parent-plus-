// @vitest-environment happy-dom
// S-13 (V3) v4 parity: the claim card reads "Claim waiting for you" with "Approve" and "Wrong child: reject"; the notices are
// "Connected. N held update(s) delivered." and "Rejected. Nothing became visible.". Accessible names stay as before (e2e journeys use them).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const rpc = vi.hoisted(() => vi.fn());
const requests = vi.hoisted(() => vi.fn());
vi.mock('../../src/auth/client', () => ({ supabase: { rpc } }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'coach' } } }) }));
vi.mock('../../src/roster/familiesService', () => ({ notifyConnected: vi.fn() }));
vi.mock('../../src/parent/identity', () => ({ coachRequests: requests, identityFailure: () => 'failed' }));
import { ParentConnectionApprovals } from '../../src/parent/ParentConnectionApprovals';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const claim = { id: 'r1', student_id: 's1', student_name: 'Ria', parent_user_id: 'p1', guardian_email: 'parent@example.test', parent_name: 'Sneha', child_name: 'Dev', born_on: null, requested_at: '2026-12-05T10:00:00Z' };
const byLabel = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement;
const settle = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });
async function show(heldCount?: number) { await act(async () => { root.render(<ParentConnectionApprovals academy="a1" student="s1" heldCount={heldCount} onWorking={() => {}} />); }); await settle(); }
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); rpc.mockReset(); requests.mockReset(); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
describe('ParentConnectionApprovals (v4 claim card)', () => {
  it('shows "Claim waiting for you", the claimed child, and buttons that read "Approve" and "Wrong child: reject"', async () => {
    requests.mockResolvedValue([claim]); await show(1);
    expect(host.textContent).toContain('Claim waiting for you'); expect(host.textContent).toContain('Dev');
    expect(byLabel('Approve Parent connection for Ria').textContent).toBe('Approve');
    expect(byLabel('Reject Parent connection for Ria').textContent).toBe('Wrong child: reject');
  });
  it('approve says how many held updates were delivered', async () => {
    requests.mockResolvedValueOnce([claim]).mockResolvedValue([]); rpc.mockResolvedValue({ data: 'link-1', error: null }); await show(2);
    await act(async () => { byLabel('I verified the guardian and child match for Ria').click(); }); await act(async () => { byLabel('Approve Parent connection for Ria').click(); }); await settle();
    expect(rpc).toHaveBeenCalledWith('review_parent_connection_request', { target_request: 'r1', approve: true });
    expect(host.textContent).toContain('Connected. 2 held updates delivered.');
  });
  it('approve with nothing held says "Connected." only; one held update is singular', async () => {
    requests.mockResolvedValueOnce([claim]).mockResolvedValue([]); rpc.mockResolvedValue({ data: 'link-1', error: null }); await show(0);
    await act(async () => { byLabel('I verified the guardian and child match for Ria').click(); }); await act(async () => { byLabel('Approve Parent connection for Ria').click(); }); await settle();
    expect(host.textContent).toContain('Connected.'); expect(host.textContent).not.toContain('held update');
    act(() => root.unmount()); root = createRoot(host);
    requests.mockResolvedValueOnce([claim]).mockResolvedValue([]); await show(1);
    await act(async () => { byLabel('I verified the guardian and child match for Ria').click(); }); await act(async () => { byLabel('Approve Parent connection for Ria').click(); }); await settle();
    expect(host.textContent).toContain('Connected. 1 held update delivered.');
  });
  it('wrong child: reject says "Rejected. Nothing became visible."', async () => {
    requests.mockResolvedValueOnce([claim]).mockResolvedValue([]); rpc.mockResolvedValue({ data: null, error: null }); await show(1);
    await act(async () => { byLabel('Reject Parent connection for Ria').click(); }); await settle();
    expect(rpc).toHaveBeenCalledWith('review_parent_connection_request', { target_request: 'r1', approve: false });
    expect(host.textContent).toContain('Rejected. Nothing became visible.');
  });
  it('empty state: neutral header "Parent connections" and no "Claim waiting for you" (P89 nit)', async () => {
    requests.mockResolvedValue([]); await show();
    expect(host.textContent).toContain('Parent connections'); expect(host.textContent).not.toContain('Claim waiting for you');
    expect(host.textContent).toContain('No claims waiting for you.');
  });
});
