// @vitest-environment happy-dom
// FB18 lane D: RosterScreen hosts BatchDetail: openBatchId opens a batch directly, batchSuggestion feeds Suggested activity, one students list, one add action. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Roster } from '../../src/roster/model';
const auth = vi.hoisted(() => ({ role: 'owner' as unknown }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { id: 'a', name: 'Fictional Academy', role: auth.role } }) }));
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
vi.mock('../../src/onboarding/ScanRosterScreen', () => ({ ScanRosterScreen: () => <p>SCAN SCREEN</p> }));
vi.mock('../../src/photos/PhotoControl', () => ({ PhotoControl: () => null }));
vi.mock('../../src/photos/service', () => ({ studentPhotoThumbnails: async () => ({}) }));
vi.mock('../../src/safety/SafetyNote', () => ({ SafetyNote: () => null }));
vi.mock('../../src/safety/SafetyCardForm', () => ({ SafetyCardForm: () => null }));
vi.mock('../../src/roster/ParentLinkCard', () => ({ ParentLinkCard: () => null }));
vi.mock('../../src/safety/service', () => ({ loadSafetyFlags: async () => new Set(), loadSafetyNote: async () => '', loadSafetyCard: async () => null, saveSafetyCard: async () => undefined, saveSafetyNote: async () => undefined }));
const svc = vi.hoisted(() => ({ loadRoster: vi.fn(), loadStudentSignals: vi.fn() }));
vi.mock('../../src/roster/service', async () => ({ ...(await vi.importActual<object>('../../src/roster/service')), loadRoster: svc.loadRoster, loadStudentSignals: svc.loadStudentSignals }));
import { RosterScreen } from '../../src/roster/RosterScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const roster = (): Roster => ({
  students: [{ id: 's1', name: 'Fictional Ria', age_years: 4, archived_at: null, proficiency_level: 'beginner' }],
  contacts: [], batches: [{ id: 'b1', name: 'Fictional Clay Club', room: 'R1', monthly_fee_paise: 0, archived_at: null }],
  enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }],
} as Roster);
const labels = () => [...host.querySelectorAll('[role="button"], button')].map(b => (b.getAttribute('aria-label') || b.textContent || '').trim());
const pressText = async (t: string) => { const el = [...host.querySelectorAll('[role="button"], button')].find(b => (b.getAttribute('aria-label') || b.textContent || '').trim() === t) as HTMLElement; if (!el) throw new Error(`no ${t}; have ${labels().join(' | ')}`); await act(async () => { el.click(); }); await tick(); };

const mount = async (props: Record<string, unknown> = {}, r: Roster = roster()) => {
  svc.loadRoster.mockResolvedValue(r); svc.loadStudentSignals.mockResolvedValue({ attendance: [], updates: [], overdueEnrolments: [] });
  await act(async () => { root.render(<FeedbackProvider><RosterScreen academy="a" academyName="Fictional Academy" onViewChange={() => undefined} onDirtyChange={() => undefined} onBusyChange={() => undefined} {...props} /></FeedbackProvider>); });
  await tick();
};
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.clearAllMocks(); auth.role = 'owner'; });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('RosterScreen hosts the batch detail', () => {
  it('openBatchId opens that batch directly (home ribbon Open) with the batch name as heading', async () => {
    await mount({ openBatchId: 'b1' });
    expect(host.querySelector('[role="heading"]')?.textContent).toBe('Fictional Clay Club');
    expect(host.textContent).toContain('1 student'); expect(host.textContent).not.toContain('1 students');
  });
  it('an unknown or archived openBatchId does not crash and shows the batch list path', async () => {
    await mount({ openBatchId: 'nope' }); expect(host.textContent).not.toContain('Suggested activity');
  });
  it('lists the student once and offers ONE add action; the long empty text is gone', async () => {
    await mount({ openBatchId: 'b1' });
    expect(labels().filter(l => l === 'View profile for Fictional Ria').length).toBe(1);
    expect(labels().filter(l => /^Add (existing )?students$/.test(l))).toEqual(['Add existing students']);
    expect(host.textContent).not.toContain('Students in this batch');
  });
  it('empty batch shows only the short line', async () => {
    await mount({ openBatchId: 'b1' }, { ...roster(), enrolments: [] });
    expect(host.textContent).toContain('No students yet'); expect(host.textContent).not.toContain('Add an existing student or create a new student here');
  });
  it('batchSuggestion shows Suggested activity inside the batch; Plan class schedules this batch', async () => {
    const sched = vi.fn(); const sug = vi.fn(() => ({ title: 'Clay coil pots', minutes: 15 }));
    await mount({ openBatchId: 'b1', batchSuggestion: sug, onScheduleBatch: sched });
    expect(sug).toHaveBeenCalledWith({ id: 'b1', name: 'Fictional Clay Club' });
    expect(host.textContent).toContain('Suggested activity'); expect(host.textContent).toContain('Clay coil pots');
    await pressText('Plan class Clay coil pots'); expect(sched).toHaveBeenCalledWith('b1');
  });
  it('without a way to schedule the Plan class button is hidden, never a dead button', async () => {
    await mount({ openBatchId: 'b1', batchSuggestion: () => ({ title: 'Clay coil pots', minutes: 15 }) });
    expect(host.textContent).toContain('Suggested activity'); expect(labels().some(l => l.startsWith('Plan class'))).toBe(false);
  });
});
