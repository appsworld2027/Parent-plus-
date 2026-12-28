// @vitest-environment happy-dom
// FB16 (founder, 17 Dec): a simple TOP-LEVEL "Sign out" in the main menu, on web and mobile; the Settings entry stays.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const logout = vi.hoisted(() => vi.fn(async () => ''));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ user: { email: 'coach@example.test' }, logout }), safeAuthFailure: () => 'x' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/ui/ActionFeedback', () => ({ useFeedbackMessage: () => ['', () => {}] }));
vi.mock('../../src/classes/localDrafts', () => ({ attendanceDrafts: { read: async () => null } }));
vi.mock('../../src/observations/localDrafts', () => ({ observationDrafts: { read: async () => null } }));
const waits = vi.hoisted(() => ({ now: false, sound: async (): Promise<boolean> => false }));
vi.mock('../../src/v6/outbox/signOut', () => ({ hasUnsentWork: async () => waits.now, hasSoundHere: () => waits.sound() }));
import { MenuSignOut } from '../../src/ui/MenuSignOut';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { logout.mockClear(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.textContent === t) as HTMLElement | undefined;
describe('Sign out in the main menu', () => {
  it('shows one Sign out under an Account heading and tapping it signs out this device', async () => {
    await act(async () => { root.render(<MenuSignOut />); });
    expect(host.textContent).toContain('Account');
    const b = btn('Sign out'); expect(b).toBeTruthy();
    await act(async () => { b!.click(); });
    await act(async () => { await Promise.resolve(); });
    expect(logout).toHaveBeenCalledTimes(1);
  });
  it('asks first while attendance kept without a connection still waits (SO-01)', async () => {
    waits.now = true; await act(async () => { root.render(<MenuSignOut />); }); await act(async () => { btn('Sign out')!.click(); }); await act(async () => { await Promise.resolve(); });
    expect(document.body.textContent).toContain('Unsent on this device: work not saved yet'); expect(logout).not.toHaveBeenCalled(); waits.now = false;
  });
  it('asks at once when work waits, without waiting for the phone’s store; asks for a kept sound alone too, and when the store cannot be read (V6.6)', async () => {
    const press = async () => { await act(async () => { root.render(<MenuSignOut />); }); await act(async () => { btn('Sign out')!.click(); }); await act(async () => { await Promise.resolve(); }); }, usual = waits.sound;
    waits.now = true; waits.sound = () => new Promise(() => {}); await press(); expect(document.body.textContent).toContain('Unsent on this device'); waits.now = false; act(() => root.unmount()); root = createRoot(host);
    waits.sound = async () => true; await press(); expect(document.body.textContent).toContain('sound you kept'); act(() => root.unmount()); root = createRoot(host);
    waits.sound = async () => { throw new Error('unreadable'); }; await press(); expect(document.body.textContent).toContain('Remove unsent device drafts and sign out?'); expect(logout).not.toHaveBeenCalled(); waits.sound = usual;
  });
  it('in preview mode it offers Return to sign in instead and never signs out', async () => {
    const exit = vi.fn();
    await act(async () => { root.render(<MenuSignOut exitPreview={exit} />); });
    expect(btn('Sign out')).toBeUndefined();
    await act(async () => { btn('Return to sign in')!.click(); });
    expect(exit).toHaveBeenCalledTimes(1); expect(logout).not.toHaveBeenCalled();
  });
});
