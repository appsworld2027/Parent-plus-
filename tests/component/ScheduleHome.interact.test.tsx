// @vitest-environment happy-dom
// Browserless INTERACTION test for the V3 Schedule first screen (BUILD_LIST 22-27): date strip, class rows with chips,
// Weekly rhythm, Missing attendance, bottom chips, and the old controls moved out of the first screen without losing behaviour.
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

describe('Schedule first screen (V3)', () => {
  it('SCH-UI-01 shows a date strip with today selected and the first screen has none of the old stacked controls', async () => {
    await mount();
    expect(button('Tue, 1 Dec')).toBeTruthy(); expect(button('Sun, 29 Nov')).toBeTruthy();
    expect(button('Tue, 1 Dec')!.getAttribute('aria-pressed')).toBe('true'); expect(button('Wed, 2 Dec')!.getAttribute('aria-pressed')).toBe('false');
    for (const gone of ['Show date', 'Create a class', 'Mark this day as a holiday', 'Refresh classes']) expect(button(gone), gone).toBeUndefined();
    expect(text()).not.toContain('Note to families'); expect(text()).not.toContain('Dates and times use'); expect(text()).not.toContain('YOUR TEACHING SCHEDULE');
  });
  it('SCH-UI-02 the three bottom chips are present', async () => { await mount(); for (const chip of ['Add a class', 'Repeating schedule', 'Holidays']) expect(button(chip), chip).toBeTruthy(); });
  it('SCH-UI-03 the day heading and a class row show name, time, room, child count and a status chip; actions keep their names', async () => {
    await mount();
    expect(text()).toContain('Tue, 1 Dec'); expect(text()).toContain('16:00–17:00 · Studio 2 · 2 children'); expect(text()).toContain('Scheduled');
    expect(button('Attendance for Fictional Clay at 16:00')).toBeTruthy(); expect(button('Edit class Fictional Clay at 16:00')).toBeTruthy();
  });
  it('SCH-UI-04 a day with attendance saved shows Completed (once the class has ended, QA-DEF-2601); a cancelled one shows Cancelled', async () => {
    await mount([session({ starts_at: '2026-12-01T03:30:00Z', ends_at: '2026-12-01T04:30:00Z', attendance_revision: 1 }), session({ id: 's2', starts_at: '2026-12-01T12:30:00Z', ends_at: '2026-12-01T13:30:00Z', status: 'cancelled' })]);
    expect(text()).toContain('Completed'); expect(text()).toContain('Cancelled');
  });
  it('SCH-UI-05 an empty day says so', async () => { await mount([], []); expect(text()).toContain('No classes scheduled for 2026-12-01.'); });
  it('SCH-UI-06 Weekly rhythm lists each batch with its next class, or says none', async () => {
    await mount([session()], [session({ id: 'n1', starts_at: '2026-12-03T10:30:00Z', ends_at: '2026-12-03T11:30:00Z' })]);
    expect(text()).toContain('Weekly rhythm'); expect(text()).toContain('Next: Thu, 3 Dec 16:00'); expect(text()).toContain('No upcoming class');
  });
  it('SCH-UI-07 Missing attendance lists past unmarked classes with a Not marked chip and opens attendance on tap; none means no section', async () => {
    await mount([session()], [session({ id: 'old', starts_at: '2026-11-28T10:30:00Z', ends_at: '2026-11-28T11:30:00Z' })]);
    expect(text()).toContain('Missing attendance'); expect(text()).toContain('Not marked'); expect(text()).toContain('Sat, 28 Nov');
    expect(button('Open attendance for Fictional Clay on Sat, 28 Nov')).toBeTruthy();
    await act(async () => { root.unmount(); }); root = createRoot(host);
    await mount([session()], [session({ id: 'saved', starts_at: '2026-11-28T10:30:00Z', attendance_revision: 1 })]);
    expect(text()).not.toContain('Missing attendance');
  });
  it('SCH-UI-08 if the overview cannot load, the day still shows and the lists say so instead of claiming all clear', async () => {
    await mount([session()], new Error('down'));
    expect(text()).toContain('Fictional Clay'); expect(text()).toContain('Weekly rhythm and missing attendance could not be loaded'); expect(text()).not.toContain('No upcoming class');
  });
  it('SCH-UI-12 a failed class load shows a Retry button that loads the day again', async () => {
    loadClasses.mockReset(); loadScheduleOverview.mockReset(); loadScheduleOverview.mockResolvedValue([]);
    loadClasses.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(context([session()]));
    await act(async () => { root.render(<FeedbackProvider><ClassesScreen academy={academy} owner="o1" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /><ActionFeedback /></FeedbackProvider>); }); await tick();
    expect(text()).toContain('could not be loaded'); expect(button('Retry')).toBeTruthy();
    await click('Retry'); expect(text()).toContain('Fictional Clay'); expect(button('Retry')).toBeUndefined();
  });
  it('SCH-UI-13 a capped overview (500 rows) says only the first 500 were loaded and never claims No upcoming class', async () => {
    const rows = Array.from({ length: 500 }, (_, i) => session({ id: `p${i}`, batch_id: 'b1', starts_at: '2026-11-10T10:30:00Z', ends_at: '2026-11-10T11:30:00Z', attendance_revision: 1 }));
    await mount([session()], rows);
    expect(text()).toContain('first 500 classes'); expect(text()).not.toContain('No upcoming class');
  });
  it('SCH-UI-14 more than 10 missing classes shows +N more; a class that ended earlier today is listed', async () => {
    const old = Array.from({ length: 12 }, (_, i) => session({ id: `m${i}`, starts_at: `2026-11-${10 + i}T10:30:00Z`, ends_at: `2026-11-${10 + i}T11:30:00Z` }));
    await mount([session()], old); expect(text()).toContain('+2 more');
    await act(async () => { root.unmount(); }); root = createRoot(host);
    await mount([session()], [session({ id: 'td', starts_at: '2026-12-01T03:30:00Z', ends_at: '2026-12-01T05:30:00Z' })]);
    expect(button('Open attendance for Fictional Clay on Tue, 1 Dec')).toBeTruthy(); expect(text()).not.toContain('more');
  });
  it('SCH-UI-09 tapping a strip day loads that day', async () => {
    await mount(); loadClasses.mockClear(); await click('Wed, 2 Dec');
    expect(loadClasses).toHaveBeenCalledWith('a1', '2026-12-02', 'Asia/Kolkata');
  });
  it('SCH-UI-10 the Holidays chip reveals the holiday button and the note to families; Jump to a date reveals the date field and Show date', async () => {
    await mount();
    await click('Holidays'); expect(button('Mark this day as a holiday')).toBeTruthy(); expect(text()).toContain('Note to families');
    await click('Jump to a date'); expect(el('Class date (YYYY-MM-DD)')).toBeTruthy(); expect(button('Show date')).toBeTruthy();
  });
  it('SCH-UI-11 Add a class opens the class form', async () => { await mount(); await click('Add a class'); expect(text()).toContain('Class details'); });
});
