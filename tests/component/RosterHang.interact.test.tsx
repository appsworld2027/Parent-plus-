// @vitest-environment happy-dom
// QA-DEF-4101 (S2): the Students screen could stay on "Your roster could not be loaded" after one transient failure, or stay on
// "Please wait for the save to finish" after "Batch saved." because the busy flag was held across a roster reload that never settled.
// Rule: a confirmed save always clears the busy flag; every load ends in data or an error with Refresh enabled; no load waits forever.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Roster } from '../../src/roster/model';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'new-uuid' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: {} }));
vi.mock('../../src/trials/TrialRequestsCard', () => ({ TrialRequestsCard: () => null }));
vi.mock('../../src/classes/RepeatClassesCard', () => ({ RepeatClassesCard: () => null }));
vi.mock('../../src/classes/MakeupCard', () => ({ MakeupCard: () => null }));
vi.mock('../../src/messages/CoachThread', () => ({ CoachThread: () => null }));
vi.mock('../../src/checkins/CheckInCard', () => ({ CheckInCard: () => null }));
vi.mock('../../src/classes/VenueCards', () => ({ RescheduleHistoryCard: () => null, VenueNoteCard: () => null }));
vi.mock('../../src/reports/MonthlyReportCard', () => ({ MonthlyReportCard: () => null }));
vi.mock('../../src/teachingpath/TeachingPathCard', () => ({ TeachingPathCard: () => null }));
vi.mock('../../src/teachingpath/store', () => ({ loadPath: async () => null, loadTicks: async () => [], saveTicks: async () => {} }));
vi.mock('../../src/onboarding/ScanRosterScreen', () => ({ ScanRosterScreen: () => null }));
vi.mock('../../src/safety/SafetyNote', () => ({ SafetyNote: () => null }));
vi.mock('../../src/safety/SafetyCardForm', () => ({ SafetyCardForm: () => null }));
vi.mock('../../src/roster/ParentLinkCard', () => ({ ParentLinkCard: () => null }));
vi.mock('../../src/photos/PhotoControl', () => ({ PhotoControl: () => null }));
vi.mock('../../src/photos/service', () => ({ studentPhotoThumbnails: async () => ({}) }));
vi.mock('../../src/safety/service', () => ({ loadSafetyFlags: async () => new Set(), loadSafetyNote: async () => '', loadSafetyCard: async () => null, saveSafetyCard: async () => undefined, saveSafetyNote: async () => undefined }));
const svc = vi.hoisted(() => ({ loadRoster: vi.fn(), loadStudentSignals: vi.fn(), saveBatch: vi.fn() }));
vi.mock('../../src/roster/service', async () => ({
  ...(await vi.importActual<object>('../../src/roster/service')),
  loadRoster: svc.loadRoster, loadStudentSignals: svc.loadStudentSignals, saveBatch: svc.saveBatch,
}));
import { RosterScreen, ROSTER_LOAD_DEADLINE_MS } from '../../src/roster/RosterScreen';
import { FeedbackProvider, ActionFeedback } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const roster = (): Roster => ({
  students: [{ id: 's1', name: 'Fictional Ria', age_years: 4, archived_at: null, proficiency_level: 'beginner' }],
  contacts: [], batches: [{ id: 'b1', name: 'Clay Club', room: 'R1', monthly_fee_paise: 100000, archived_at: null }],
  enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }], pauses: [],
} as Roster);
const never = () => new Promise<never>(() => undefined);
const text = () => document.body.textContent ?? '';
const q = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const button = (label: string) => [...host.querySelectorAll('[role="button"]')].find(b => (b.getAttribute('aria-label') || b.textContent || '').trim() === label) as HTMLElement | undefined;
const disabled = (label: string) => button(label)?.getAttribute('aria-disabled') === 'true' || (button(label) as any)?.disabled === true;
const press = async (label: string) => { const el = button(label); if (!el) throw new Error(`no control ${label}`); await act(async () => { el.click(); }); await tick(); };
const typeInto = async (label: string, v: string) => { const el = q(label) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
const busyCalls: boolean[] = [];
async function show(props: object = {}) {
  await act(async () => { root.render(<FeedbackProvider><RosterScreen academy="a" academyName="Acad" onViewChange={() => undefined} onDirtyChange={() => undefined} onBusyChange={b => { busyCalls.push(b); }} {...(props as any)} /><ActionFeedback /></FeedbackProvider>); });
  await tick();
}
const advance = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); await tick(); };
beforeEach(() => {
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  vi.clearAllMocks(); busyCalls.length = 0; svc.loadStudentSignals.mockResolvedValue({ attendance: [], updates: [], overdueEnrolments: [] });
});
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });

describe('QA-DEF-4101 roster load and save never hang', () => {
  it('H1 after "Batch saved." the busy flag clears even when the follow-up roster reload never answers', async () => {
    svc.loadRoster.mockResolvedValueOnce(roster()).mockImplementation(never);
    svc.saveBatch.mockResolvedValue(undefined);
    await show({ startWithBatch: true });
    await typeInto('Batch name', 'Fictional Wheel');
    await press('Save batch');
    expect(text()).toContain('Batch saved.');
    expect(busyCalls.at(-1)).toBe(false);
  });
  it('H2 a first load that never answers ends, after the deadline, in the load error with Refresh roster enabled', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    svc.loadRoster.mockImplementation(never);
    await show();
    await advance(ROSTER_LOAD_DEADLINE_MS * 2 + 50);
    expect(text()).toContain('Your roster could not be loaded. Check the connection and retry.');
    expect(q('Loading roster')).toBeNull();
    expect(disabled('Refresh roster')).toBe(false);
    svc.loadRoster.mockReset(); svc.loadRoster.mockResolvedValue(roster());
    await press('Refresh roster');
    expect(q('View profile for Fictional Ria')).not.toBeNull();
  });
  it('H3 one transient network failure (no server code) is retried once, so the list appears without a press', async () => {
    svc.loadRoster.mockRejectedValueOnce({ message: 'TypeError: Failed to fetch', code: '' }).mockResolvedValue(roster());
    await show();
    expect(q('View profile for Fictional Ria')).not.toBeNull();
    expect(text()).not.toContain('could not be loaded');
    expect(svc.loadRoster).toHaveBeenCalledTimes(2);
  });
  it('H4 a server refusal (has a code) is not retried: the error shows with Refresh roster enabled', async () => {
    svc.loadRoster.mockRejectedValue({ message: 'permission denied', code: '42501' });
    await show();
    expect(svc.loadRoster).toHaveBeenCalledTimes(1);
    expect(text()).toContain('Your roster could not be loaded.');
    expect(disabled('Refresh roster')).toBe(false);
  });
  it('H5 a save that answers after the screen closed does not throw or leave the shell busy', async () => {
    let finish!: () => void;
    svc.loadRoster.mockResolvedValue(roster()); svc.saveBatch.mockImplementation(() => new Promise<void>(r => { finish = r; }));
    await show({ startWithBatch: true });
    await typeInto('Batch name', 'Fictional Wheel');
    await press('Save batch');
    expect(busyCalls.at(-1)).toBe(true);
    await act(async () => { root.unmount(); });
    await act(async () => { finish(); }); await tick();
    expect(busyCalls.at(-1)).toBe(false);
    root = createRoot(host);
  });
});
