// @vitest-environment happy-dom
// Track P: Safety note badge on the Classes screen attendance rows; no note text; failed load never reads as "no notes".
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
const loadClasses = vi.fn(); const loadScheduleOverview = vi.fn(); const loadAttendance = vi.fn(); const loadSafetyFlags = vi.fn();
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: vi.fn(), from: vi.fn() } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/class-media/ClassMediaPanel', () => ({ ClassMediaPanel: () => null }));
vi.mock('../../src/safety/ClassSafetyCard', () => ({ ClassSafetyCard: () => null }));
vi.mock('../../src/classshare/ClassCloseKit', () => ({ ClassCloseKit: () => null }));
vi.mock('../../src/today/pushNotify', () => ({ notifyFamilies: async () => {} }));
vi.mock('../../src/safety/service', async importOriginal => ({ ...(await importOriginal<object>()), loadSafetyFlags: (...a: unknown[]) => loadSafetyFlags(...a) }));
vi.mock('../../src/classes/service', async importOriginal => ({ ...(await importOriginal<object>()), loadClasses: (...a: unknown[]) => loadClasses(...a), loadScheduleOverview: (...a: unknown[]) => loadScheduleOverview(...a), loadAttendance: (...a: unknown[]) => loadAttendance(...a) }));
import { ClassesScreen } from '../../src/classes/ClassesScreen';
import { ActionFeedback, FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const academy = { id: 'a1', name: 'Fictional Academy', timezone: 'Asia/Kolkata' } as any;
const session = { id: 's1', batch_id: 'b1', starts_at: '2026-12-01T10:30:00Z', ends_at: '2026-12-01T11:30:00Z', room: 'Studio 2', status: 'scheduled', attendance_revision: 0 };
const context = { sessions: [session], batches: [{ id: 'b1', name: 'Fictional Clay', room: 'Studio 2', archived_at: null }],
  students: [{ id: 'k1', name: 'Fictional Ria', archived_at: null }, { id: 'k2', name: 'Fictional Dev', archived_at: null }], enrolments: [{ student_id: 'k1', batch_id: 'b1', starts_on: '2026-01-01', ends_on: null }, { student_id: 'k2', batch_id: 'b1', starts_on: '2026-01-01', ends_on: null }] };
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const button = (name: string) => [...host.querySelectorAll('[role="button"]')].find(n => (n.getAttribute('aria-label') ?? n.textContent) === name) as HTMLElement | undefined;
const badges = () => host.querySelectorAll('[aria-label="Has a safety note"]');
async function openAttendance() {
  await act(async () => { root.render(<FeedbackProvider><ClassesScreen academy={academy} owner="o1" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /><ActionFeedback /></FeedbackProvider>); }); await tick();
  const b = button('Attendance for Fictional Clay at 16:00'); expect(b).toBeTruthy();
  await act(async () => { b!.click(); }); await tick();
  expect(host.textContent).toContain('Class attendance');
}
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-01T06:00:00Z'));
  loadClasses.mockReset().mockResolvedValue(context); loadScheduleOverview.mockReset().mockResolvedValue([session]); loadAttendance.mockReset().mockResolvedValue({ session, marks: {} }); loadSafetyFlags.mockReset();
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });

describe('Classes attendance rows: Safety note badge', () => {
  it('CSB-1 the flagged child shows the badge, the other does not, and no note text appears', async () => {
    loadSafetyFlags.mockResolvedValue(new Set(['k1']));
    await openAttendance();
    expect(badges()).toHaveLength(1);
    const row = (n: string) => host.querySelector(`[aria-label="${n}: present"]`)!.parentElement!.parentElement!;
    expect(row('Fictional Ria').textContent).toContain('Safety note'); expect(row('Fictional Dev').textContent).not.toContain('Safety note');
    expect(loadSafetyFlags).toHaveBeenCalledWith('a1');
  });
  it('CSB-2 nobody flagged: no badge, no alert', async () => {
    loadSafetyFlags.mockResolvedValue(new Set());
    await openAttendance();
    expect(badges()).toHaveLength(0); expect(host.textContent).not.toContain('Safety flags could not load');
  });
  it('CSB-3 a failed flag load shows the alert and no badges', async () => {
    loadSafetyFlags.mockRejectedValue(new Error('down'));
    await openAttendance();
    expect(badges()).toHaveLength(0); expect(host.textContent).toContain('Safety flags could not load');
    expect([...host.querySelectorAll('[role="alert"]')].some(a => /Safety flags could not load/.test(a.textContent ?? ''))).toBe(true);
  });
});
