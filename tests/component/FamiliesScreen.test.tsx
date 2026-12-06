// @vitest-environment happy-dom
// S-13 and S-14 (V3): Families ring, held counts, not-connected list; states: loading, error with retry, empty.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const load = vi.hoisted(() => vi.fn());
vi.mock('../../src/roster/familiesService', async () => ({ loadFamilies: load, familiesFailure: () => 'The Families list could not be loaded. Check your connection and try again.' }));
import { FamiliesScreen } from '../../src/roster/FamiliesScreen';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const row = (id: string, name: string, status: string, held = 0) => ({ student_id: id, student_name: name, status, link_id: null, request_id: null, held_count: held, oldest_held_expires_at: held ? '2026-12-20T00:00:00Z' : null });
async function show(open = vi.fn(), membership?: { batches: { id: string; name: string }[]; enrolments: { student_id: string; batch_id: string }[] }) { await act(async () => { root.render(<FamiliesScreen academy="a1" onOpenStudent={open} membership={membership} now={() => new Date('2026-12-10T00:00:00Z')} />); }); await act(async () => { await Promise.resolve(); }); return open; }
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); load.mockReset(); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
describe('FamiliesScreen', () => {
  it('S-14 shows the ring, the held line and the not-connected families with held counts', async () => {
    load.mockResolvedValue([row('1', 'Ria', 'connected'), row('2', 'Aditya', 'invited', 2), row('3', 'Kabir', 'not_invited')]);
    await show();
    expect(host.textContent).toContain('1 of 3 families connected');
    expect(host.textContent).toContain('2 updates held for 1 family.');
    expect(host.textContent).toContain('Aditya');
    expect(host.textContent).toContain('Invited · 2 held');
    expect(host.textContent).toContain('the oldest expires in 10 days');
    expect(host.textContent).not.toContain('Ria’s'); // connected children are not in the to-do list
  });
  it('S-13 opening a row hands the student to the invite screen', async () => {
    load.mockResolvedValue([row('2', 'Aditya', 'not_invited')]);
    const open = await show();
    await act(async () => { (host.querySelector('[aria-label="Invite Aditya\'s family"]') as HTMLElement).click(); });
    expect(open).toHaveBeenCalledWith('2');
  });
  it('S-41 / S-14 connected families are listed under Connected and open the same family screen (disconnect, what this parent sees); left children are not', async () => {
    load.mockResolvedValue([row('1', 'Ria', 'connected'), row('2', 'Aditya', 'invited'), row('3', 'Kabir', 'left')]);
    const open = await show();
    expect(host.textContent).toContain('Connected');
    expect(host.querySelector('[aria-label="Open Ria\'s family"]')).not.toBeNull();
    expect(host.querySelector('[aria-label="Open Aditya\'s family"]')).toBeNull();
    expect(host.querySelector('[aria-label="Open Kabir\'s family"]')).toBeNull();
    await act(async () => { (host.querySelector('[aria-label="Open Ria\'s family"]') as HTMLElement).click(); });
    expect(open).toHaveBeenCalledWith('1');
  });
  it('no Connected section while nobody is connected', async () => {
    load.mockResolvedValue([row('2', 'Aditya', 'invited')]); await show();
    expect(host.querySelector('[aria-label^="Open "]')).toBeNull();
  });
  it('v4 parity: one row per batch with "c of t connected" and a percent pill; none while batches are unknown', async () => {
    load.mockResolvedValue([row('1', 'Ria', 'connected'), row('2', 'Aditya', 'invited')]);
    await show(vi.fn(), { batches: [{ id: 'b1', name: 'Clay Juniors' }], enrolments: [{ student_id: '1', batch_id: 'b1' }, { student_id: '2', batch_id: 'b1' }] });
    expect(host.textContent).toContain('Clay Juniors'); expect(host.textContent).toContain('1 of 2 connected'); expect(host.textContent).toContain('50%');
    act(() => root.unmount()); root = createRoot(host); await show();
    expect(host.textContent).not.toContain('connected50%'); expect(host.textContent).not.toContain('Clay Juniors');
  });
  it('v4 ring: a mint arc proportional to connected families over a soft track (1 of 2 = half)', async () => {
    load.mockResolvedValue([row('1', 'Ria', 'connected'), row('2', 'Aditya', 'invited')]); await show();
    const arc = host.querySelector('[data-testid="families-ring-arc"]') as Element | null;
    expect(arc, 'ring arc not drawn').not.toBeNull();
    const [dash, gap] = (arc!.getAttribute('stroke-dasharray') ?? '').split(/[ ,]+/).map(Number);
    expect(dash / (dash + gap)).toBeCloseTo(0.5, 2);
  });
  it('empty state says everyone is connected', async () => {
    load.mockResolvedValue([row('1', 'Ria', 'connected')]); await show();
    expect(host.textContent).toContain('Everyone is connected.');
  });
  it('error state shows a message and retry reloads', async () => {
    load.mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce([row('1', 'Ria', 'connected')]);
    await show();
    expect(host.textContent).toContain('could not be loaded');
    await act(async () => { (Array.from(host.querySelectorAll('[role=button]')).find(e => e.textContent === 'Try again') as HTMLElement).click(); });
    await act(async () => { await Promise.resolve(); });
    expect(host.textContent).toContain('1 of 1 families connected');
  });
});
