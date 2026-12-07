// @vitest-environment happy-dom
// P28 #339 review (low, relayed by P102): creating a batch from the class form with a name already in use shows the server's refusal
// (23505) as "A class with this name already exists." instead of the generic "could not be confirmed" text.
// QA-DEF-2601 (S-17 Given): attendance is taken on the class's own day only; a future class is not opened for marking.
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

const typeInto = async (el: HTMLInputElement, v: string) => { await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
async function createBatch(name: string) {
  await mount(); await press(button('Add a class'), 'add');
  await press(button('Create a batch here'), 'create here');
  await typeInto(byLabel('New teaching batch name') as HTMLInputElement, name);
  await press(button('Create batch and use for class'), 'save batch');
}
describe('New batch from the class form', () => {
  it('NB-DUP-01 a duplicate name (23505) says "A class with this name already exists." and keeps the entry', async () => {
    saveBatch.mockReset(); saveBatch.mockRejectedValue(Object.assign(new Error('duplicate'), { code: '23505', duplicateBatchName: true }));
    await createBatch('Fictional Clay');
    expect(text()).toContain('A class with this name already exists.'); expect(text()).not.toContain('could not be confirmed');
    expect((byLabel('New teaching batch name') as HTMLInputElement).value).toBe('Fictional Clay');
  });
  it('NB-DUP-02 any other failure keeps the generic retry text', async () => {
    saveBatch.mockReset(); saveBatch.mockRejectedValue(new Error('offline'));
    await createBatch('Fictional Pottery');
    expect(text()).toContain('The batch save could not be confirmed.');
  });
});
