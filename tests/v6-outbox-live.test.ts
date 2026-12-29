// @vitest-environment happy-dom
// The outbox wired to the phone and the network: when it tries, when it waits, and what signing out leaves (SO-01).
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const net = vi.hoisted(() => ({ calls: [] as unknown[], answer: null as null | unknown, active: (_: string) => {} }));
vi.mock('react-native', () => ({ Platform: { OS: 'web' }, AppState: { addEventListener: (_: string, f: (s: string) => void) => { net.active = f; return { remove: () => { net.active = () => {}; } }; } } }));
vi.mock('expo-secure-store', () => ({}));
vi.mock('../src/auth/client', () => ({ supabase: { auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }) } } }));
vi.mock('../src/classes/service', () => ({ saveAttendance: async (_: unknown, m: unknown) => { net.calls.push(m); if (net.answer) throw net.answer; return 1; }, correctAttendance: async () => 1, loadAttendance: async () => ({ session: { attendance_revision: 0 }, marks: {} }) }));
import { hasUnsentWork, removeNames, removeUnsentWork } from '../src/v6/outbox/signOut';
import { KEPT, keepStudents, OUTBOX_KEY, keepAttendance, outbox, queuedAttendance, startOutbox } from '../src/v6/outbox/live';
import { hasUnsentDrafts } from '../src/v6/growth/settingsSignOut';
import type { ClassSession } from '../src/classes/model';

const session: ClassSession = { id: 's1', batch_id: 'b1', starts_at: '2026-12-21T10:30:00Z', ends_at: '2026-12-21T11:30:00Z', room: 'Neha’s home', status: 'scheduled', attendance_revision: 0 };
const keep = () => keepAttendance({ owner: 'u1', academy: 'a1', session, want: { k1: 'present' }, note: '' });
let line = true, stop = () => {};
const settle = () => vi.advanceTimersByTimeAsync(0);
beforeEach(async () => { vi.useFakeTimers(); line = true; vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => line); net.calls = []; net.answer = null; await outbox.wipe(); stop = startOutbox('u1'); await settle(); });
afterEach(() => { stop(); vi.useRealTimers(); vi.restoreAllMocks(); });

it('goes by itself when the connection returns, and the phone is then empty', async () => {
  line = false; expect(await keep()).toBe('kept'); expect(net.calls).toEqual([]); expect(await queuedAttendance('u1', 'a1', 's1')).toEqual({ marks: { k1: 'present' }, state: 'waiting' }); expect(await queuedAttendance('u1', 'a2', 's1')).toBeNull();
  expect(localStorage.getItem(OUTBOX_KEY)).not.toContain('Neha'); line = true; window.dispatchEvent(new Event('online')); await settle(); expect(net.calls).toEqual([{ k1: 'present' }]); expect(localStorage.getItem(OUTBOX_KEY)).toBeNull();
});
it('goes when the app opens again, and when it comes back to the front', async () => {
  line = false; await keep(); stop(); line = true; stop = startOutbox('u1'); await settle(); expect(net.calls).toHaveLength(1);
  line = false; await keep(); line = true; net.active('background'); await settle(); expect(net.calls).toHaveLength(1); net.active('active'); await settle(); expect(net.calls).toHaveLength(2);
});
it('a try without an answer is repeated after 5, 15, 30 and 60 seconds, then every minute, until it arrives', async () => {
  net.answer = new Error('Failed to fetch'); expect(await keep()).toBe('kept'); const at: number[] = []; let n = net.calls.length;
  for (let s = 1; s <= 170; s++) { await vi.advanceTimersByTimeAsync(1000); if (net.calls.length > n) { n = net.calls.length; at.push(s); } }
  expect(at).toEqual([5, 20, 50, 110, 170]); net.answer = null; await vi.advanceTimersByTimeAsync(60_000); const done = net.calls.length; await vi.advanceTimersByTimeAsync(600_000); expect(net.calls).toHaveLength(done); expect(outbox.state().waiting).toBe(0);
});
it('closing the page asks nothing while something waits: it stays on this phone (QA-DEF-15068)', async () => {
  line = false; await keep(); const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); expect(e.defaultPrevented).toBe(false); expect(localStorage.getItem(OUTBOX_KEY)).toContain('k1'); expect(KEPT()).toBe('outbox.kept'); line = true; expect(KEPT()).toBe('outbox.kept-trying');
});
it('Settings asks before sign-out while something waits', async () => { expect(await hasUnsentDrafts()).toBe(false); line = false; await keep(); expect(await hasUnsentDrafts()).toBe(true); });
it('the service ended the session: names and marks wait for the same coach (SS-05); the coach signing out leaves nothing of theirs', async () => {
  line = false; await keep(); await keepStudents({ owner: 'u1', academy: 'a1', kids: [{ id: 'k9', name: 'Zebulon' }], batch: null }); expect(localStorage.getItem(OUTBOX_KEY)).toContain('Zebulon');
  await removeNames(); expect(localStorage.getItem(OUTBOX_KEY)).toContain('Zebulon'); expect(await queuedAttendance('u1', 'a1', 's1')).not.toBeNull(); expect(await hasUnsentWork('u1')).toBe(true); await removeUnsentWork('u1'); expect(localStorage.getItem(OUTBOX_KEY)).toBeNull(); expect(await hasUnsentWork('u1')).toBe(false);
});
