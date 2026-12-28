// @vitest-environment happy-dom
// Review P357 of #938: a shared picture that is taken back while the parent looks at it. In the real parent app the card goes and the parent reads why. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
const load = vi.hoisted(() => vi.fn());
const share = vi.hoisted(() => ({ on: true }));
const signals = vi.hoisted(() => vi.fn());
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
const sb = vi.hoisted(() => {
  const session = { access_token: 'h.e.s', user: { id: 'u1', email: 'x@example.test', email_confirmed_at: '2026-12-01T00:00:00Z' } }, chain: any = new Proxy({}, { get: (_t, k) => k === 'then' ? (f: any) => Promise.resolve({ data: [], error: null }).then(f) : () => chain });
  const row: any = new Proxy({}, { get: (_t, k) => k === 'maybeSingle' ? async () => ({ data: share.on ? { object_path: 'a/s/m1.jpg' } : null, error: null }) : k === 'then' ? (f: any) => Promise.resolve({ data: [], error: null }).then(f) : () => row });
  return { storage: { from: () => ({ createSignedUrl: async () => ({ data: { signedUrl: 'https://example.test/x' }, error: null }) }) }, from: (t: string) => (t === 'class_media' ? row : chain), rpc: () => chain, auth: { onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }), getSession: async () => ({ data: { session }, error: null }), getUser: async () => ({ data: { user: session.user }, error: null }), startAutoRefresh: () => {}, stopAutoRefresh: () => {} } };
});
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }));
vi.mock('react-native-safe-area-context', () => ({ SafeAreaProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>, SafeAreaView: ({ children }: { children: React.ReactNode }) => <div>{children}</div>, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-1' }));
vi.mock('../../src/auth/client', () => ({ supabase: sb, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/parent/attendanceService', () => ({ loadAttendancePage: load }));
vi.mock('../../src/parent/signals', async () => ({ ...(await vi.importActual<object>('../../src/parent/signals')), loadAnnouncements: async () => [], loadTodaySignals: signals }));
vi.mock('../../src/parent/service', async () => ({
  ...(await vi.importActual<object>('../../src/parent/service')),
  loadFamily: async () => ({ id: 'f1', owner_id: 'u1', parent_name: 'Fictional Anita', name: 'Fictional family', timezone: 'Asia/Kolkata' }),
  loadParentData: async () => ({ identityReady: true, connectionRequests: [], children: [{ id: 'c1', family_id: 'f1', name: 'Fictional Ria', born_on: null, color: 'sun', archived_at: null }], moments: [], todos: [], events: [], links: [{ id: 'l1', academy_id: 'a1', student_id: 's1', child_id: 'c1', active: true, academy_name: 'Fictional Arts', student_name: 'Fictional Ria' }], permissions: [], feedback: [{ id: 'h1', child_id: 'c1', reviewed_at: '2026-12-22T10:00:00Z', snapshot: { schema_version: 1, note: 'Mixed green all alone', academy_name: 'Fictional Arts', student_name: 'Fictional Ria', recorded_at: '2026-12-22T10:00:00Z', session_id: 's1', media_ids: ['m1'], moment: { share: 'sh1', activity: null, class_name: 'Little Artists', class_at: '2026-12-22T09:00:00Z', coach_name: 'Fictional Anu' } } }] }),
}));
import ParentApp from '../../src/parent/ParentStart';
import { PARENT_HOME } from '../../src/start/parts';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const settle = async () => { for (let i = 0; i < 15; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now: new Date('2026-12-22T18:10:00Z') }); /* 23:40 in India, a Tuesday */ load.mockReset().mockImplementation(async () => []); signals.mockReset().mockResolvedValue([]); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); vi.useRealTimers(); });

beforeAll(async () => { vi.stubGlobal('IntersectionObserver', class { constructor(private cb: (all: object[]) => void) {} observe() { this.cb([{ isIntersecting: true }]); } disconnect() {} }); await PARENT_HOME.load(); });
it('the card goes and the parent reads that it is no longer shared', async () => {
  await act(async () => { root.render(<ParentApp />); }); await settle(); expect(host.querySelector('[data-testid=v6-picture-card] img')).toBeTruthy(); expect(host.textContent).toContain('Mixed green all alone');
  share.on = false; await act(async () => { document.dispatchEvent(new Event('visibilitychange')); }); await settle(); expect(host.querySelector('[data-testid=v6-picture-card]')).toBeNull(); expect(host.textContent).not.toContain('Mixed green'); expect(host.textContent).toContain('This picture is no longer shared with you.');
});
