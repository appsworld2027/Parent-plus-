// @vitest-environment happy-dom
// SO-01 (P267's review of #795): what can hold a child's name leaves the phone when the session ends without the coach choosing it, and when the app opens with no sign-in stored. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const fake = vi.hoisted(() => {
  const session = { user: { id: '11111111-1111-4111-8111-111111111111', email_confirmed_at: '2026-12-01T00:00:00Z' }, access_token: 't' };
  const chain: any = { select: () => chain, eq: () => chain, abortSignal: () => chain, maybeSingle: async () => ({ data: null, error: null }), limit: () => chain, order: () => chain, then: (f: any) => Promise.resolve({ data: [], error: null }).then(f) };
  const state = { cb: null as null | ((e: string, s: unknown) => void), answer: { data: { session: session as unknown }, error: null as unknown } };
  const auth = { onAuthStateChange: (cb: (e: string, s: unknown) => void) => { state.cb = cb; return { data: { subscription: { unsubscribe: () => {} } } }; }, getSession: async () => state.answer, getUser: async () => ({ data: { user: session.user }, error: null }), signOut: async () => ({ error: null }), startAutoRefresh: () => {}, stopAutoRefresh: () => {} };
  return { session, state, names: vi.fn(async () => []), week: vi.fn(async () => undefined), client: { auth, from: () => chain, rpc: async () => ({ data: null, error: null }) } };
});
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: fake.client, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/membership', () => ({ loadStaffAcademy: async () => null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/v6/outbox/signOut', () => ({ removeNames: fake.names, removeUnsentWork: async () => [], hasUnsentWork: async () => false }));
vi.mock('../../src/v6/week/kept', () => ({ forgetKeptWeek: fake.week }));
import { AuthProvider } from '../../src/auth/AuthProvider';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const flush = async () => { for (let i = 0; i < 20; i++) await act(async () => { await Promise.resolve(); }); };
const open = async (session: unknown, error: unknown = null) => { fake.state.answer = { data: { session }, error }; await act(async () => { root.render(<FeedbackProvider><AuthProvider><></></AuthProvider></FeedbackProvider>); }); await flush(); };
beforeEach(() => { fake.names.mockClear(); fake.week.mockClear(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

it('the service ends the session: names, plans and feedback being written go', async () => {
  await open(fake.session); expect(fake.names).not.toHaveBeenCalled();
  await act(async () => { fake.state.cb!('SIGNED_OUT', null); }); await flush(); expect(fake.names).toHaveBeenCalledTimes(1);
});
it('the app opens and no sign-in is stored: the typed week and the names go', async () => { await open(null); expect(fake.week).toHaveBeenCalledTimes(1); expect(fake.names).toHaveBeenCalledTimes(1); });
it('a sign-in that could not be read is not a sign-out: both stay', async () => { await open(null, { name: 'AuthRetryableFetchError' }); expect(fake.week).not.toHaveBeenCalled(); expect(fake.names).not.toHaveBeenCalled(); });
