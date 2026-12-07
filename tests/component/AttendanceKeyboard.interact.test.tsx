// @vitest-environment happy-dom
// QA-DEF-2203 (radios): Space selects a focused attendance radio, as Enter does (ARIA radio pattern, WCAG 2.1.1).
// QA-DEF-2210 (attendance): after a save or a correction, keyboard focus moves to the confirmation, not the page root (WCAG 2.4.3).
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

const key = async (el: Element, k: string) => { await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); }); await tick(); };
const typeInto = async (el: HTMLInputElement, v: string) => { await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
// The focused element itself is the confirmation: not the page root, and not a container that also holds the form.
const focusedConfirmation = () => { const el = document.activeElement; if (!el || el === document.body || el.contains(byLabel('Back to classes') ?? button('Back to classes') ?? null)) return '(focus on page root or container)'; return el.textContent ?? ''; };
describe('Attendance keyboard', () => {
  it('KB-ATT-01 QA-DEF-2203 Space on a focused attendance radio selects it; another key does nothing', async () => {
    await mount(); await press(button('Attendance for Fictional Clay at 16:00'), 'open');
    const radio = byLabel('Ria Test: excused')!; radio.focus();
    await key(radio, 'a'); expect(byLabel('Ria Test: excused')!.getAttribute('aria-checked')).toBe('false');
    await key(radio, ' '); expect(byLabel('Ria Test: excused')!.getAttribute('aria-checked')).toBe('true');
  });
  it('KB-ATT-02 QA-DEF-2210 after Save attendance, focus is on the confirmation, not the page root', async () => {
    await mount(); await press(button('Attendance for Fictional Clay at 16:00'), 'open');
    saveAttendance.mockResolvedValue(1);
    await press(button('Mark all present'), 'all'); await press(button('Save attendance to class'), 'save');
    expect(saveAttendance).toHaveBeenCalledTimes(1);
    expect(focusedConfirmation()).toContain('Attendance saved to your class.');
  });
  it('KB-ATT-03 QA-DEF-2210 after Save correction, focus is on the confirmation', async () => {
    const saved = session({ attendance_revision: 1 });
    await mount(saved); loadAttendance.mockResolvedValue({ session: saved, marks: { k1: 'present', k2: 'present', k3: 'present' } });
    await press(button('Attendance for Fictional Clay at 16:00'), 'open');
    await press(byLabel('Ria Test: late'), 'change'); correctAttendance.mockResolvedValue(2);
    await typeInto(byLabel('Reason for the correction') as HTMLInputElement, 'Parent called');
    await press([...host.querySelectorAll('[role="button"]')].find(n => /^Save correction/.test(n.textContent ?? '')) as HTMLElement, 'correct');
    expect(correctAttendance).toHaveBeenCalledTimes(1);
    expect(focusedConfirmation()).toContain('Correction saved');
  });
});
