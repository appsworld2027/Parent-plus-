// @vitest-environment happy-dom
// P280 finding 17: after sign-out on a shared phone, nothing the coach typed at setup (name, gender, subject, academy) stays. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const sb = vi.hoisted(() => {
  const state: { cb: null | ((e: string, s: unknown) => void) } = { cb: null };
  const chain: any = { select: () => chain, eq: () => chain, abortSignal: () => chain, maybeSingle: async () => ({ data: null, error: null }), limit: () => chain, order: () => chain, then: (f: any) => Promise.resolve({ data: [], error: null }).then(f) };
  const session = { user: { id: '11111111-1111-4111-8111-111111111111', email_confirmed_at: '2026-12-01T00:00:00Z' }, access_token: 't' };
  const auth = {
    onAuthStateChange: (cb: (e: string, s: unknown) => void) => { state.cb = cb; return { data: { subscription: { unsubscribe: () => {} } } }; },
    getSession: async () => ({ data: { session }, error: null }), getUser: async () => ({ data: { user: session.user }, error: null }),
    signOut: async () => { state.cb?.('SIGNED_OUT', null); return { error: null }; },
    exchangeCodeForSession: vi.fn(), startAutoRefresh: vi.fn(), stopAutoRefresh: vi.fn(),
  };
  return { state, session, client: { auth, from: () => chain, rpc: async () => ({ data: null, error: null }) } };
});
vi.mock('../../src/auth/client', () => ({ supabase: sb.client, authRedirect: () => 'https://example.test/' }));
vi.mock('expo-secure-store', () => ({ getItemAsync: async () => null, setItemAsync: async () => {}, deleteItemAsync: async () => {} }));
vi.mock('../../src/auth/membership', () => ({ loadStaffAcademy: async () => null }));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
import { AuthProvider, useAuth } from '../../src/auth/AuthProvider';
import { deviceStorage } from '../../src/deviceStorage';
import { keepWeek } from '../../src/v6/week/kept';
import { onboardingDrafts } from '../../src/onboarding/draftsDevice';
import { rememberSubject } from '../../src/onboarding/homeGate';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root, api: ReturnType<typeof useAuth>;
function Probe() { api = useAuth(); return null; }
const flush = async () => { for (let i = 0; i < 40; i++) await act(async () => { await Promise.resolve(); }); };
const kept = () => [sessionStorage, localStorage].flatMap(s => Object.keys(s).map(k => s.getItem(k))).map(v => { try { return decodeURIComponent(v ?? ''); } catch { return v ?? ''; } }).join('\n');
beforeEach(async () => {
  sessionStorage.clear(); localStorage.clear(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<FeedbackProvider><AuthProvider><Probe /></AuthProvider></FeedbackProvider>); }); await flush();
  // What set-up leaves on the device in the tab where the coach signed up.
  await onboardingDrafts.save(sb.session.user.id, 2, { owner: 'Fictional Ananya', gender: 'F', expertise: ['drawing'], academy: 'Fictional Clay Academy' });
  await rememberSubject(deviceStorage, 'Fictional Drawing Subject');
  await keepWeek(sb.session.user.id, [{ day: 'Mon', start: '16:00', end: '17:00', name: 'Fictional Typed Class' }]);
  expect(kept()).toContain('Fictional Clay Academy'); expect(kept()).toContain('Fictional Drawing Subject');
});
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('signing out clears what set-up kept on the device', () => {
  for (const everywhere of [false, true]) it(`removes the name, gender, subject and academy (${everywhere ? 'all devices' : 'this device'})`, async () => {
    await act(async () => { await api.logout({ everywhere }); }); await flush();
    for (const word of ['Fictional Ananya', 'Fictional Clay Academy', 'Fictional Drawing Subject', 'Fictional Typed Class', 'drawing']) expect(kept()).not.toContain(word);
  });
  it('keeps the typed values when the session merely ends, so the coach can carry on after signing in again', async () => {
    await act(async () => { sb.state.cb?.('SIGNED_OUT', null); }); await flush();
    expect(kept()).toContain('Fictional Clay Academy');
  });
  it('but the typed week, whose class names can hold children’s names, never outlives the sign-in (P267)', async () => {
    await act(async () => { sb.state.cb?.('SIGNED_OUT', null); }); await flush();
    expect(kept()).not.toContain('Fictional Typed Class');
  });
});
