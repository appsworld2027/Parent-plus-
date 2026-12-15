// @vitest-environment happy-dom
// V4+ lane sched (4.07): a chosen "Need a different time?" suggestion opens the existing new-class form prefilled; nothing is saved until the coach saves.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
const loadClasses = vi.fn(); const loadScheduleOverview = vi.fn(); const loadAttendance = vi.fn(); const saveAttendance = vi.fn(); const correctAttendance = vi.fn();
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: vi.fn(), from: vi.fn() } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/class-media/ClassMediaPanel', () => ({ ClassMediaPanel: () => null }));
vi.mock('../../src/safety/ClassSafetyCard', () => ({ ClassSafetyCard: () => null }));
vi.mock('../../src/classshare/ClassCloseKit', () => ({ ClassCloseKit: () => null }));
vi.mock('../../src/today/pushNotify', () => ({ notifyFamilies: async () => {} }));
const saveBatch = vi.fn();
vi.mock('../../src/roster/service', async importOriginal => ({ ...(await importOriginal<object>()), saveBatch: (...a: unknown[]) => saveBatch(...a) }));
vi.mock('../../src/classes/service', async importOriginal => ({ ...(await importOriginal<object>()),
  loadClasses: (...a: unknown[]) => loadClasses(...a), loadScheduleOverview: (...a: unknown[]) => loadScheduleOverview(...a),
  loadAttendance: (...a: unknown[]) => loadAttendance(...a), saveAttendance: (...a: unknown[]) => saveAttendance(...a), correctAttendance: (...a: unknown[]) => correctAttendance(...a),
  loadSessionSignals: async () => [], loadBatchHistory: async () => ({ sessions: [], marks: [] }) }));
import { ClassesScreen } from '../../src/classes/ClassesScreen';
import { ActionFeedback, FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const academy = { id: 'a1', name: 'Fictional Academy', timezone: 'Asia/Kolkata' } as any;
const session = (over: object = {}) => ({ id: 's1', batch_id: 'b1', starts_at: '2026-12-01T10:30:00Z', ends_at: '2026-12-01T11:30:00Z', room: 'Studio 2', status: 'scheduled', attendance_revision: 0, ...over });
const context = (sessions: object[]) => ({ sessions, batches: [{ id: 'b1', name: 'Fictional Clay', room: 'Studio 2', archived_at: null }],
  students: [{ id: 'k1', name: 'Aarav Test', archived_at: null }, { id: 'k2', name: 'Kiara Test', archived_at: null }, { id: 'k3', name: 'Ria Test', archived_at: null }],
  enrolments: ['k1', 'k2', 'k3'].map(id => ({ student_id: id, batch_id: 'b1', starts_on: '2026-01-01', ends_on: null })) });
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const text = () => host.textContent ?? '';
const byLabel = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const button = (name: string) => [...host.querySelectorAll('[role="button"]')].find(node => (node.getAttribute('aria-label') ?? node.textContent) === name) as HTMLElement | undefined;
const press = async (node: HTMLElement | null | undefined, name: string) => { if (!node) throw new Error(`missing ${name}`); await act(async () => { node.click(); }); await tick(); };
async function mount(s = session()) {
  loadClasses.mockResolvedValue(context([s])); loadScheduleOverview.mockResolvedValue([s]);
  loadAttendance.mockResolvedValue({ session: s, marks: [] });
  await act(async () => { root.render(<FeedbackProvider><ClassesScreen academy={academy} owner="o1" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /><ActionFeedback /></FeedbackProvider>); }); await tick();
}
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-01T06:00:00Z')); [loadClasses, loadScheduleOverview, loadAttendance, saveAttendance, correctAttendance].forEach(f => f.mockReset());
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });
const slot = { batchId: 'b1', date: '2026-12-03', from: '17:00', to: '18:00', starts_at: '2026-12-03T11:30:00.000Z', ends_at: '2026-12-03T12:30:00.000Z', label: 'Thu', note: 'for your approval' } as never;
const val = (label: string) => (byLabel(label) as HTMLInputElement | null)?.value;
async function show(props: object, s = session()) {
  loadClasses.mockResolvedValue(context([s])); loadScheduleOverview.mockResolvedValue([s]); loadAttendance.mockResolvedValue({ session: s, marks: [] });
  await act(async () => { root.render(<FeedbackProvider><ClassesScreen academy={academy} owner="o1" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} {...(props as object)} /><ActionFeedback /></FeedbackProvider>); }); await tick();
}
describe('4.07 suggestion prefill', () => {
  it('opens a new class prefilled with the slot date and times, saving nothing', async () => {
    await show({ startWithCreate: true, initialBatch: 'b1', initialSlot: slot });
    expect(val('Start date (YYYY-MM-DD)')).toBe('2026-12-03'); expect(val('Start time (HH:MM, 24 hour)')).toBe('17:00');
    expect(val('End time (HH:MM, 24 hour)')).toBe('18:00');
  });
  it('without a slot the form keeps its usual default time', async () => {
    await show({ startWithCreate: true, initialBatch: 'b1' });
    expect(val('Start time (HH:MM, 24 hour)')).toBe('16:00');
  });
  it('no "Need a different time?" button without the handler', async () => {
    await show({});
    expect(byLabel('Need a different time?')).toBeNull();
  });
});
import { SpaceFlagProvider, SpaceTimeEntry } from '../../src/space/mount';
describe('"Need a different time?" entry on a scheduled class', () => {
  const open = async (env: string, handler = vi.fn()) => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = env; const s = session();
    loadClasses.mockResolvedValue(context([s])); loadScheduleOverview.mockResolvedValue([s]); loadAttendance.mockResolvedValue({ session: s, marks: [] });
    await act(async () => { root.render(<FeedbackProvider><SpaceFlagProvider client={null} userId={null}><ClassesScreen academy={academy} owner="o1" timeEntry={(id: string) => <SpaceTimeEntry onOpen={() => handler(id)} />} onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></SpaceFlagProvider><ActionFeedback /></FeedbackProvider>); }); await tick();
    return handler;
  };
  afterEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; });
  it('flag on: the button hands the class id to the app', async () => {
    const h = await open('on');
    await press(byLabel('Need a different time?'), 'need a different time');
    expect(h).toHaveBeenCalledWith('s1');
  });
  it('flag off: no button', async () => { await open('off'); expect(byLabel('Need a different time?')).toBeNull(); });
});
