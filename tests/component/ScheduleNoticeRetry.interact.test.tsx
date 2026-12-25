// @vitest-environment happy-dom
// SN-06: "Send notice to families" waits until the page has finished reloading, so a tap is never lost, and two quick taps send once.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
const loadClasses = vi.fn();
const rpc = vi.hoisted(() => vi.fn());
vi.mock('../../src/auth/client', () => ({ supabase: { rpc, from: vi.fn() } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/class-media/ClassMediaPanel', () => ({ ClassMediaPanel: () => null }));
vi.mock('../../src/safety/ClassSafetyCard', () => ({ ClassSafetyCard: () => null }));
vi.mock('../../src/classshare/ClassCloseKit', () => ({ ClassCloseKit: () => null }));
vi.mock('../../src/holidays/HolidaysCard', () => ({ HolidaysCard: () => null }));
vi.mock('../../src/today/pushNotify', () => ({ notifyFamilies: async () => {} }));
vi.mock('../../src/classes/service', async importOriginal => ({ ...(await importOriginal<object>()), loadClasses: (...a: unknown[]) => loadClasses(...a), loadScheduleOverview: async () => [], cancelClass: async () => {}, markNoticeSent: async () => {} }));
import { ClassesScreen } from '../../src/classes/ClassesScreen';
import { ActionFeedback, FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const day = { sessions: [{ id: 's1', batch_id: 'b1', starts_at: '2026-12-01T10:30:00Z', ends_at: '2026-12-01T11:30:00Z', room: '', status: 'scheduled', attendance_revision: 0 }], batches: [{ id: 'b1', name: 'Fictional Clay', room: '', archived_at: null }], students: [], enrolments: [] };
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const button = (name: string) => [...document.querySelectorAll('[role="button"]')].find(n => (n.getAttribute('aria-label') ?? n.textContent) === name) as HTMLElement;
const click = async (name: string) => { await act(async () => { button(name).click(); }); await tick(); };
const SEND = 'Send notice to families';
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-01T06:00:00Z')); loadClasses.mockReset().mockResolvedValue(day); rpc.mockReset().mockResolvedValue({ error: null }); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });
/** A holiday whose notice failed; the page is still reloading until `release`. */
async function failedHoliday() {
  await act(async () => { root.render(<FeedbackProvider><ClassesScreen academy={{ id: 'a1', name: 'Fictional Academy', timezone: 'Asia/Kolkata' } as any} owner="o1" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /><ActionFeedback /></FeedbackProvider>); }); await tick();
  await click('Holidays');
  let release!: () => void; loadClasses.mockReturnValue(new Promise(r => { release = () => r(day); })); rpc.mockResolvedValueOnce({ error: { code: '55000', message: 'down' } });
  await click('Mark this day as a holiday'); await click('Cancel classes');
  rpc.mockClear(); return async () => { await act(async () => { release(); }); await tick(); };
}
it('SN-06 the button waits while the page reloads, then sends', async () => {
  const release = await failedHoliday();
  expect(button(SEND).getAttribute('aria-disabled')).toBe('true');
  await release();
  expect(button(SEND).getAttribute('aria-disabled')).not.toBe('true');
  await click(SEND); expect(rpc.mock.calls.filter(c => c[0] === 'tell_class_families')).toHaveLength(1); expect(button(SEND)).toBeUndefined();
});
it('SN-06 two quick taps send the notice once', async () => {
  await (await failedHoliday())();
  let go!: () => void; rpc.mockReturnValue(new Promise(r => { go = () => r({ error: null }); }));
  await act(async () => { const b = button(SEND); b.click(); b.click(); }); await act(async () => { go(); }); await tick();
  expect(rpc.mock.calls.filter(c => c[0] === 'tell_class_families')).toHaveLength(1);
});
it('a holiday set again later is a new message to families; a retry of one that failed keeps its key (QA-DEF-13761)', async () => {
  const sent = () => rpc.mock.calls.filter(c => c[0] === 'tell_class_families').map(c => c[1]); await (await failedHoliday())(); await click(SEND); const first = sent().at(-1); expect(first.key_in).toMatch(/^[0-9a-f-]{36}$/);
  await act(async () => { root.unmount(); }); root = createRoot(host); vi.setSystemTime(new Date('2026-12-01T06:05:00Z')); rpc.mockClear(); await (await failedHoliday())(); await click(SEND); const again = sent().at(-1); expect(again.message).toBe(first.message); expect(again.key_in).not.toBe(first.key_in);
});
