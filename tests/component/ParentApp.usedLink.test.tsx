// @vitest-environment happy-dom
// QA-DEF-14978: a parent who is signed in and opens a used reset link is told so, as a coach is. The real sign-in keeper and the real parent app; fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
const sb = vi.hoisted(() => {
  const session = { access_token: 'h.e.s', user: { id: 'u1', email: 'x@example.test', email_confirmed_at: '2026-12-01T00:00:00Z' } }, chain: any = new Proxy({}, { get: (_t, k) => k === 'then' ? (f: any) => Promise.resolve({ data: [], error: null }).then(f) : () => chain });
  return { session, client: { from: () => chain, rpc: () => chain, auth: { onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }), getSession: async () => ({ data: { session }, error: null }), getUser: async () => ({ data: { user: session.user }, error: null }),
    exchangeCodeForSession: async () => ({ data: {}, error: { code: 'flow_state_not_found', status: 403 } }), startAutoRefresh: () => {}, stopAutoRefresh: () => {} } } };
});
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }));
vi.mock('react-native-safe-area-context', () => ({ SafeAreaProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>, SafeAreaView: ({ children }: { children: React.ReactNode }) => <div>{children}</div>, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-1' }));
vi.mock('../../src/auth/client', () => ({ supabase: sb.client, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/parent/signals', async () => ({ ...(await vi.importActual<object>('../../src/parent/signals')), loadAnnouncements: async () => [], loadTodaySignals: async () => [] }));
vi.mock('../../src/parent/service', async () => ({
  ...(await vi.importActual<object>('../../src/parent/service')),
  loadFamily: async () => ({ id: 'f1', owner_id: 'u1', parent_name: 'Fictional Anita', name: 'Fictional family', timezone: 'Asia/Kolkata' }),
  loadParentData: async () => ({ identityReady: true, connectionRequests: [], children: [{ id: 'c1', family_id: 'f1', name: 'Fictional Ria', born_on: null, color: 'sun', archived_at: null }],
    moments: [], todos: [], events: [], links: [], permissions: [], feedback: [] }),
}));
import ParentApp from '../../src/parent/ParentStart';
import { LINK_UNUSABLE } from '../../src/auth/AuthProvider';
import { PARENT_HOME } from '../../src/start/parts';
beforeAll(async () => { await PARENT_HOME.load(); }, 60_000); // fetched ahead, as it is while a person signs in (QA-DEF-1101)
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 15; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const mount = async (address: string) => { globalThis.history.replaceState({}, '', address); await act(async () => { root.render(<ParentApp />); }); await tick(); };
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); globalThis.history.replaceState({}, '', '/'); });

describe('a used reset link in the parent app (QA-DEF-14978)', () => {
  it('is said over the family page, and can be dismissed', async () => {
    await mount('/auth/recovery?module=parent&code=fictional'); expect(host.textContent).toContain('Fictional Ria');
    expect(host.querySelector('[role=alert]')?.textContent).toContain(LINK_UNUSABLE);
    await act(async () => { (host.querySelector('[aria-label="Dismiss notification"]') as HTMLElement).click(); }); expect(host.textContent).not.toContain(LINK_UNUSABLE);
  });
  it('without a link nothing is said', async () => { await mount('/parent'); expect(host.textContent).toContain('Fictional Ria'); expect(host.querySelector('[aria-label="Dismiss notification"]')).toBeNull(); });
});
