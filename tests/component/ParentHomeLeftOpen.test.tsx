// @vitest-environment happy-dom
// QA-DEF-15016: the parent's Home left open over the end of a class and midnight. The date, the state of a class and "Today's class" follow the clock, as the Schedule does (QA-DEF-13757). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
const load = vi.hoisted(() => vi.fn());
const signals = vi.hoisted(() => vi.fn());
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
const sb = vi.hoisted(() => {
  const session = { access_token: 'h.e.s', user: { id: 'u1', email: 'x@example.test', email_confirmed_at: '2026-12-01T00:00:00Z' } }, chain: any = new Proxy({}, { get: (_t, k) => k === 'then' ? (f: any) => Promise.resolve({ data: [], error: null }).then(f) : () => chain });
  return { from: () => chain, rpc: () => chain, auth: { onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }), getSession: async () => ({ data: { session }, error: null }), getUser: async () => ({ data: { user: session.user }, error: null }), startAutoRefresh: () => {}, stopAutoRefresh: () => {} } };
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
  loadParentData: async () => ({ identityReady: true, connectionRequests: [], children: [{ id: 'c1', family_id: 'f1', name: 'Fictional Ria', born_on: null, color: 'sun', archived_at: null }], moments: [], todos: [], events: [], links: [], permissions: [], feedback: [] }),
}));
import ParentApp from '../../src/parent/ParentStart';
import { PARENT_HOME } from '../../src/start/parts';
import { ParentAttendance } from '../../src/parent/ParentAttendance';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const late = { session_id: 's1', workspace_id: 'w', workspace_name: 'Fictional Arts', batch_name: 'Late class', starts_at: '2026-12-22T17:25:00Z', ends_at: '2026-12-22T18:25:00Z', session_status: 'scheduled', attendance_status: null };
const settle = async () => { for (let i = 0; i < 15; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const pass = async (minutes: number) => { await act(async () => { vi.advanceTimersByTime(minutes * 60_000); }); await settle(); };
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now: new Date('2026-12-22T18:10:00Z') }); /* 23:40 in India, a Tuesday */ load.mockReset().mockImplementation(async (_o: string, _c: string, day: string) => (day === '2026-12-22' ? [late] : [])); signals.mockReset().mockResolvedValue([]); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); vi.useRealTimers(); });
const field = () => host.querySelector('[aria-label="Attendance class date"]') as HTMLInputElement;
const list = async (day: string) => { await act(async () => { root.render(<ParentAttendance owner="u1" child="c1" initialDay={day} timezone="Asia/Kolkata" />); }); await settle(); };

beforeAll(async () => { await PARENT_HOME.load(); }); // the workspace is a part of its own (QA-DEF-1101)
it('Home: the date and the classes of today are those of the new day after midnight', async () => {
  await act(async () => { root.render(<ParentApp />); }); await settle(); expect(host.textContent).toContain('Tuesday'); expect(host.textContent).toContain('22 December'); const asked = signals.mock.calls.length;
  await pass(10); expect(host.textContent).toContain('Tuesday'); expect(signals.mock.calls.length).toBe(asked);
  await pass(20); expect(host.textContent).toContain('Wednesday'); expect(host.textContent).toContain('23 December'); expect(host.textContent).not.toContain('Tuesday'); expect(signals.mock.calls.length).toBe(asked + 1);
});
it('the attendance list: a class is in progress until it ends, without a new question to the server', async () => {
  await list('2026-12-22'); expect(host.textContent).toContain('in progress'); const asked = load.mock.calls.length;
  await pass(16); expect(host.textContent).toContain('Late class'); expect(host.textContent).toContain('held'); expect(host.textContent).not.toContain('in progress'); expect(load.mock.calls.length).toBe(asked);
});
it('with the new day the list goes to it, unless the parent chose another date', async () => {
  await list('2026-12-22'); await list('2026-12-23'); expect(field().value).toBe('2026-12-23'); expect(load.mock.calls.at(-1)![2]).toBe('2026-12-23');
  await act(async () => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!; set.call(field(), '2026-12-10'); field().dispatchEvent(new Event('input', { bubbles: true })); }); await settle(); expect(field().value).toBe('2026-12-10');
  await list('2026-12-24'); expect(field().value).toBe('2026-12-10');
});
