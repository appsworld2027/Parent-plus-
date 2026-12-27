// @vitest-environment happy-dom
// ONB-R20 / ONB-S23 (W2): signed out (or a refused session) never reads "Messages could not be loaded"; Sign in is offered and Try again is not. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const signOut = vi.hoisted(() => vi.fn(async () => ({ error: null })));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { CoachThread } from '../../src/messages/CoachThread';
import { MessageThread } from '../../src/messages/MessageThread';
import { CoachMessagesToday } from '../../src/messages/inboxToday';
import { loadInbox } from '../../src/messages/inbox';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const text = () => host.textContent ?? '';
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const q = (result: any) => { const c: any = { select: () => c, eq: () => c, order: () => c, limit: () => c, maybeSingle: () => c, then: (f: any) => Promise.resolve(result).then(f) }; return c; };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); signOut.mockClear(); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('signed out or refused: Sign in, never Try again', () => {
  it('loadInbox with no client (signed out) says Sign in, flagged unauthorized', async () => {
    expect(await loadInbox(null, 'coach')).toEqual({ ok: false, reason: 'Sign in to see your messages.', unauthorized: true });
  });
  it('CoachThread with no client: no failure copy, no Try again, Sign in present', async () => {
    await act(async () => { root.render(<CoachThread academy="a" student="s" name="Fictional Ria" timezone="Asia/Kolkata" client={null} onSignIn={() => {}} />); }); await tick();
    expect(text()).not.toContain('Messages could not be loaded'); expect(text()).toContain('Sign in to see your messages.');
    expect(el('Try again')).toBeNull(); expect(el('Sign in')).not.toBeNull();
  });
  it('CoachThread with a 401 from the service: same, and Sign in calls the handler', async () => {
    const onSignIn = vi.fn();
    await act(async () => { root.render(<CoachThread academy="a" student="s" name="Fictional Ria" timezone="Asia/Kolkata" onSignIn={onSignIn} client={{ rpc: async () => ({}), from: () => q({ data: null, status: 401, error: { message: 'JWT expired' } }) } as any} />); }); await tick();
    expect(text()).not.toContain('Messages could not be loaded'); expect(text().toLowerCase()).not.toContain('unauthorized'); expect(el('Try again')).toBeNull();
    await act(async () => { el('Sign in')!.click(); }); expect(onSignIn).toHaveBeenCalledTimes(1);
  });
  it('MessageThread with a 401: Sign in, no Try again', async () => {
    await act(async () => { root.render(<MessageThread link="l1" role="parent" otherName="Fictional Academy" timezone="Asia/Kolkata" onSignIn={() => {}} client={{ rpc: async () => ({}), from: () => q({ data: null, status: 401, error: { code: 'PGRST301', message: 'JWT expired' } }) } as any} />); }); await tick();
    expect(text()).not.toContain('Messages could not be loaded'); expect(el('Try again')).toBeNull(); expect(el('Sign in')).not.toBeNull();
  });
  it('a real connection failure still offers Try again with the honest copy', async () => {
    await act(async () => { root.render(<CoachThread academy="a" student="s" name="Fictional Ria" timezone="Asia/Kolkata" client={{ rpc: async () => ({}), from: () => q({ data: null, status: 500, error: { message: 'boom' } }) } as any} />); }); await tick();
    expect(text()).toContain('Messages could not be loaded.'); expect(el('Try again')).not.toBeNull();
  });
  it('the Today card with no client and signed in state unknown shows Sign in, not the failure copy', async () => {
    await act(async () => { root.render(<CoachMessagesToday client={null} onSignIn={() => {}} onOpen={() => {}} />); }); await tick();
    expect(text()).not.toContain('Messages could not be loaded'); expect(el('Try again')).toBeNull(); expect(el('Sign in')).not.toBeNull();
  });
});
