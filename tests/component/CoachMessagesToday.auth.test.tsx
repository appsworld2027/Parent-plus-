// @vitest-environment happy-dom
// FB16 UX lane (founder console screenshot, 17 Dec 2026): no session means no inbox call; 401 means Sign in, never Try again.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { CoachMessagesToday } from '../../src/messages/inboxToday';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const text = () => host.textContent ?? '';
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('CoachMessagesToday auth gating', () => {
  it('signed out: no RPC is called and the card offers Sign in, not Try again', async () => {
    const rpc = vi.fn(async () => ({ data: [], error: null }));
    const onSignIn = vi.fn();
    await act(async () => { root.render(<CoachMessagesToday client={{ rpc } as any} signedIn={false} onSignIn={onSignIn} onOpen={() => {}} />); }); await tick();
    expect(rpc).not.toHaveBeenCalled();
    expect(text()).not.toContain('Messages could not be loaded');
    expect(el('Try again')).toBeNull();
    await act(async () => { el('Sign in')!.click(); }); expect(onSignIn).toHaveBeenCalledTimes(1);
  });
  it('a 401 is not retried and offers Sign in instead of Try again', async () => {
    const rpc = vi.fn(async () => ({ data: null, status: 401, error: { message: 'Unauthorized' } }));
    await act(async () => { root.render(<CoachMessagesToday client={{ rpc } as any} signedIn onSignIn={() => {}} onOpen={() => {}} />); }); await tick();
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(el('Try again')).toBeNull(); expect(el('Sign in')).not.toBeNull();
    await tick(); expect(rpc).toHaveBeenCalledTimes(1);
  });
});
