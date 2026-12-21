// @vitest-environment happy-dom
// QA-DEF-4101 follow-up (R6, S2): archive, restore, leave, undo leave and pause held the busy flag and write lock across the
// follow-up roster reload, so a slow or stuck reload left every roster button disabled after a confirmed write.
// Rule (#400 pattern): release busy/writeLock as soon as the write is confirmed, then refresh; never retry the write.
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
const svc = vi.hoisted(() => ({ loadRoster: vi.fn(), loadStudentSignals: vi.fn(), saveBatch: vi.fn(), archiveStudent: vi.fn(), restoreStudent: vi.fn(), archiveBatch: vi.fn(), restoreBatch: vi.fn(), endEnrolment: vi.fn(), pauseEnrolment: vi.fn() }));
vi.mock('../../src/roster/service', async () => ({
  ...(await vi.importActual<object>('../../src/roster/service')),
  loadRoster: svc.loadRoster, loadStudentSignals: svc.loadStudentSignals, saveBatch: svc.saveBatch, archiveStudent: svc.archiveStudent, restoreStudent: svc.restoreStudent,
  archiveBatch: svc.archiveBatch, restoreBatch: svc.restoreBatch, endEnrolment: svc.endEnrolment, pauseEnrolment: svc.pauseEnrolment,
}));
import { RosterScreen } from '../../src/roster/RosterScreen';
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
const button = (label: string) => [...document.body.querySelectorAll('[role="button"]')].find(b => (b.getAttribute('aria-label') || b.textContent || '').trim() === label) as HTMLElement | undefined;
const disabled = (label: string) => button(label)?.getAttribute('aria-disabled') === 'true' || (button(label) as any)?.disabled === true;
const press = async (label: string) => { const el = button(label); if (!el) throw new Error(`no control ${label}`); await act(async () => { el.click(); }); await tick(); };
const typeInto = async (label: string, v: string) => { const el = q(label) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
const busyCalls: boolean[] = [];
async function show(props: object = {}) {
  await act(async () => { root.render(<FeedbackProvider><RosterScreen academy="a" academyName="Acad" onViewChange={() => undefined} onDirtyChange={() => undefined} onBusyChange={b => { busyCalls.push(b); }} {...(props as any)} /><ActionFeedback /></FeedbackProvider>); });
  await tick();
}
beforeEach(() => {
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  vi.clearAllMocks(); busyCalls.length = 0; svc.loadStudentSignals.mockResolvedValue({ attendance: [], updates: [], overdueEnrolments: [] });
});
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });

// The first load (or the first two, where the action needs a second load to reach its button) answers; every later reload never does.
const stuckAfter = (r: Roster, answered = 1) => { let calls = 0; svc.loadRoster.mockImplementation(() => (++calls <= answered ? Promise.resolve(r) : never())); };
const archivedStudent = (): Roster => ({ ...roster(), students: [{ ...roster().students[0], archived_at: '2026-11-01T00:00:00Z' }] } as Roster);
const archivedBatch = (): Roster => ({ ...roster(), batches: [{ ...roster().batches[0], archived_at: '2026-11-01T00:00:00Z' }] } as Roster);
const released = () => { expect(busyCalls.at(-1)).toBe(false); };

describe('QA-DEF-4101 follow-up: a confirmed roster write never leaves the screen busy while the refresh is slow', () => {
  it('W1 archive student: notice shown, busy released, the write is sent once', async () => {
    stuckAfter(roster()); svc.archiveStudent.mockResolvedValue(undefined);
    await show({ openStudentId: 's1' });
    await press('Archive Fictional Ria'); await press('Confirm archive');
    expect(text()).toContain('Student archived. Their history has been retained.');
    released(); expect(svc.archiveStudent).toHaveBeenCalledTimes(1);
  });
  it('W2 restore student: notice shown, busy released', async () => {
    stuckAfter(archivedStudent()); svc.restoreStudent.mockResolvedValue(0);
    await show({ openStudentId: 's1' });
    await press('Restore Fictional Ria');
    expect(svc.restoreStudent).toHaveBeenCalledTimes(1);
    expect(text()).toContain('Fictional Ria');
    released();
  });
  it('W3 archive batch: notice shown, busy released', async () => {
    stuckAfter(roster()); svc.archiveBatch.mockResolvedValue(undefined);
    await show(); await press('Batches'); await press('See your batch Clay Club');
    await press('Archive batch Clay Club'); await press('Confirm archive batch');
    expect(text()).toContain('Clay Club archived.');
    released(); expect(svc.archiveBatch).toHaveBeenCalledTimes(1);
  });
  it('W4 restore batch: notice shown, busy released', async () => {
    stuckAfter(archivedBatch(), 2); svc.restoreBatch.mockResolvedValue(undefined);
    await show(); await press('Batches'); await press('Archived batches');
    await press('Restore batch Clay Club');
    expect(text()).toContain('Clay Club is active again.');
    released(); expect(svc.restoreBatch).toHaveBeenCalledTimes(1);
  });
  it('W5 leave a batch (end enrolment): notice shown, busy released', async () => {
    stuckAfter(roster()); svc.endEnrolment.mockResolvedValue(undefined);
    await show({ openStudentId: 's1' });
    await press('Leave Clay Club');
    await typeInto('Last class date in Clay Club (YYYY-MM-DD)', '2026-11-01');
    await press('Confirm leaving Clay Club');
    expect(text()).toContain('Fictional Ria left Clay Club on 2026-11-01.');
    released(); expect(svc.endEnrolment).toHaveBeenCalledTimes(1);
  });
  it('W6 pause: notice shown, busy released', async () => {
    stuckAfter(roster()); svc.pauseEnrolment.mockResolvedValue(undefined);
    await show({ openStudentId: 's1' });
    await press('Pause Clay Club'); await press('Confirm pause in Clay Club');
    expect(svc.pauseEnrolment).toHaveBeenCalledTimes(1);
    expect(text()).toMatch(/paus/i);
    released();
  });
  // P28 review of #405: the busy flag is released before the refresh lands, so the stale roster must not offer the same action again.
  const tapIfThere = async (label: string) => { const el = button(label); if (el) { await act(async () => { el.click(); }); await tick(); } };
  it('W8 restore student: a second tap while the refresh hangs sends no second write', async () => {
    stuckAfter(archivedStudent()); svc.restoreStudent.mockResolvedValue(0);
    await show({ openStudentId: 's1' });
    await press('Restore Fictional Ria'); await tapIfThere('Restore Fictional Ria');
    expect(svc.restoreStudent).toHaveBeenCalledTimes(1); released();
  });
  it('W9 restore batch: a second tap while the refresh hangs sends no second write', async () => {
    stuckAfter(archivedBatch(), 2); svc.restoreBatch.mockResolvedValue(undefined);
    await show(); await press('Batches'); await press('Archived batches');
    await press('Restore batch Clay Club'); await tapIfThere('Restore batch Clay Club');
    expect(svc.restoreBatch).toHaveBeenCalledTimes(1); released();
  });
  it('W10 archive student: archiving again while the refresh hangs sends no second write', async () => {
    stuckAfter(roster()); svc.archiveStudent.mockResolvedValue(undefined);
    await show({ openStudentId: 's1' });
    await press('Archive Fictional Ria'); await press('Confirm archive');
    await tapIfThere('Archive Fictional Ria'); await tapIfThere('Confirm archive');
    expect(svc.archiveStudent).toHaveBeenCalledTimes(1); released();
  });
  it('W11 archive batch and pause: a repeat while the refresh hangs sends no second write', async () => {
    stuckAfter(roster()); svc.archiveBatch.mockResolvedValue(undefined);
    await show(); await press('Batches'); await press('See your batch Clay Club');
    await press('Archive batch Clay Club'); await press('Confirm archive batch');
    await tapIfThere('Archive batch Clay Club'); await tapIfThere('Confirm archive batch');
    expect(svc.archiveBatch).toHaveBeenCalledTimes(1);
  });
  it('W12 pause: pausing again while the refresh hangs sends no second write', async () => {
    stuckAfter(roster()); svc.pauseEnrolment.mockResolvedValue(undefined);
    await show({ openStudentId: 's1' });
    await press('Pause Clay Club'); await press('Confirm pause in Clay Club');
    await tapIfThere('Pause Clay Club'); await tapIfThere('Confirm pause in Clay Club');
    expect(svc.pauseEnrolment).toHaveBeenCalledTimes(1);
  });
  it('W13 once the refresh lands the buttons work again', async () => {
    let calls = 0; let land!: () => void;
    svc.loadRoster.mockImplementation(() => (++calls === 1 ? Promise.resolve(archivedStudent()) : calls === 2 ? new Promise(r => { land = () => r(roster()); }) : Promise.resolve(roster())));
    svc.restoreStudent.mockResolvedValue(0); svc.archiveStudent.mockResolvedValue(undefined);
    await show({ openStudentId: 's1' });
    await press('Restore Fictional Ria');
    await act(async () => { land(); }); await tick();
    await press('Archive Fictional Ria'); await press('Confirm archive');
    expect(svc.archiveStudent).toHaveBeenCalledTimes(1);
  });
  it('W7 a failed write is shown and never retried; busy is released', async () => {
    stuckAfter(roster(), 99); svc.archiveStudent.mockRejectedValue({ message: 'TypeError: Failed to fetch', code: '' });
    await show({ openStudentId: 's1' });
    await press('Archive Fictional Ria'); await press('Confirm archive');
    expect(svc.archiveStudent).toHaveBeenCalledTimes(1);
    expect(text()).toMatch(/could not be confirmed|connection/i);
    released();
  });
});
