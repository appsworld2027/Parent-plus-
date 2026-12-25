// @vitest-environment happy-dom
// Review P267 on #733: on a shared phone the next person to sign in must not be offered the last person's invite. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const auth = vi.hoisted(() => ({ tell: (_: string) => undefined as void }));
vi.mock('../../src/auth/client', () => ({ supabase: { auth: { onAuthStateChange: (fn: (e: string) => void) => { auth.tell = fn; return null; }, getSession: async () => ({ data: { session: null } }) } } }));
import { CoachInviteScreen } from '../../src/spaces/CoachInviteScreen';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const TOKEN = 'd'.repeat(64);
const mount = async (node: React.ReactNode) => { await act(async () => { root.render(node); }); for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { process.env.EXPO_PUBLIC_COACH_V6 = 'on'; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); localStorage.clear(); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('a signed-out invite is gone for the next person', () => {
  it('after sign-out the held token is closed without asking the server anything', async () => {
    localStorage.setItem('parentplus.coach-invite', TOKEN);
    auth.tell('SIGNED_OUT');
    expect(localStorage.getItem('parentplus.coach-invite')).toBeNull();
    const rpc = vi.fn(async () => ({ data: null, error: null })), close = vi.fn();
    await mount(<CoachInviteScreen token={TOKEN} client={{ rpc }} onDone={() => undefined} onClose={close} />);
    expect(close).toHaveBeenCalled(); expect(rpc).not.toHaveBeenCalled();
  });
});
