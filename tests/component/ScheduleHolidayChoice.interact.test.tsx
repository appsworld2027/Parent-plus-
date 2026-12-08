// @vitest-environment happy-dom
// QA-PC-009 (PROVISIONAL, 7 Dec): the Holidays panel separates "cancel this day's classes (families are told)" from
// "plan days off (nothing is cancelled)" with clear titles. Harness copied from ScheduleHome.interact.test.tsx; fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
const loadClasses = vi.fn(); const loadScheduleOverview = vi.fn();
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: vi.fn(), from: vi.fn() } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/class-media/ClassMediaPanel', () => ({ ClassMediaPanel: () => null }));
vi.mock('../../src/safety/ClassSafetyCard', () => ({ ClassSafetyCard: () => null }));
vi.mock('../../src/classshare/ClassCloseKit', () => ({ ClassCloseKit: () => null }));
vi.mock('../../src/holidays/HolidaysCard', () => ({ HolidaysCard: () => <div data-testid="holidays-card">Your holidays</div> }));
vi.mock('../../src/today/pushNotify', () => ({ notifyFamilies: async () => {} }));
vi.mock('../../src/classes/service', async importOriginal => ({ ...(await importOriginal<object>()), loadClasses: (...a: unknown[]) => loadClasses(...a), loadScheduleOverview: (...a: unknown[]) => loadScheduleOverview(...a) }));
import { ClassesScreen } from '../../src/classes/ClassesScreen';
import { ActionFeedback, FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const academy = { id: 'a1', name: 'Fictional Academy', timezone: 'Asia/Kolkata' } as any;
const session = (over: object = {}) => ({ id: 's1', batch_id: 'b1', starts_at: '2026-12-01T10:30:00Z', ends_at: '2026-12-01T11:30:00Z', room: 'Studio 2', status: 'scheduled', attendance_revision: 0, ...over });
const context = (sessions: object[]) => ({ sessions, batches: [{ id: 'b1', name: 'Fictional Clay', room: 'Studio 2', archived_at: null }, { id: 'b2', name: 'Fictional Dance', room: '', archived_at: null }],
  students: [{ id: 'k1', name: 'Fictional Ria', archived_at: null }, { id: 'k2', name: 'Fictional Dev', archived_at: null }], enrolments: [{ student_id: 'k1', batch_id: 'b1', starts_on: '2026-01-01', ends_on: null }, { student_id: 'k2', batch_id: 'b1', starts_on: '2026-01-01', ends_on: null }] });
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const text = () => host.textContent ?? '';
const el = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const button = (name: string) => [...host.querySelectorAll('[role="button"]')].find(node => (node.getAttribute('aria-label') ?? node.textContent) === name) as HTMLElement | undefined;
const click = async (name: string) => { const node = button(name); if (!node) throw new Error(`missing button ${name}`); await act(async () => { node.click(); }); await tick(); };
async function mount(sessions = [session()], overview: object[] | Error = [session()]) {
  loadClasses.mockResolvedValue(context(sessions));
  if (overview instanceof Error) loadScheduleOverview.mockRejectedValue(overview); else loadScheduleOverview.mockResolvedValue(overview);
  await act(async () => { root.render(<FeedbackProvider><ClassesScreen academy={academy} owner="o1" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /><ActionFeedback /></FeedbackProvider>); }); await tick();
}
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-01T06:00:00Z')); loadClasses.mockReset(); loadScheduleOverview.mockReset(); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });

const headings = () => [...host.querySelectorAll('[role="heading"]')].map(h => h.textContent ?? '');
const pos = (node: Element) => [...host.querySelectorAll('*')].indexOf(node);
describe('QA-PC-009 Holidays panel: two clearly separate jobs', () => {
  it('titles the cancel-today job and the plan-days-off job, each with what it does to families', async () => {
    await mount();
    await click('Holidays');
    const hs = headings();
    const cancel = hs.find(h => /^Cancel classes on /.test(h)); const plan = hs.find(h => h === 'Plan days off ahead');
    expect(cancel, hs.join(' | ')).toBeTruthy(); expect(plan, hs.join(' | ')).toBeTruthy();
    expect(text()).toContain('cancels the scheduled classes on this day and tells their families');
    expect(text()).toContain('Nothing is cancelled and no family is told');
  });
  it('keeps the "Mark this day as a holiday" button and note inside the cancel section, above the days-off list', async () => {
    await mount();
    await click('Holidays');
    const heads = [...host.querySelectorAll('[role="heading"]')];
    const cancel = heads.find(h => /^Cancel classes on /.test(h.textContent ?? ''))!; const plan = heads.find(h => h.textContent === 'Plan days off ahead')!;
    const mark = button('Mark this day as a holiday')!; const card = host.querySelector('[data-testid="holidays-card"]')!;
    expect(pos(cancel)).toBeLessThan(pos(mark)); expect(pos(mark)).toBeLessThan(pos(plan)); expect(pos(plan)).toBeLessThan(pos(card));
  });
});
