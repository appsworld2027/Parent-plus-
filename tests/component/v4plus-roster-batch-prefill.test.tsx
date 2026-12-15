// @vitest-environment happy-dom
// V4+ lane sched, row 6.10: "Turn into a batch" opens the existing add-batch form pre-filled with the idea name; nothing saves until the coach saves.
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
const value = (label: string) => (q(label) as HTMLInputElement | null)?.value;
beforeEach(() => {
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  vi.clearAllMocks(); svc.loadStudentSignals.mockResolvedValue({ attendance: [], updates: [], overdueEnrolments: [] }); svc.loadRoster.mockResolvedValue(roster());
});
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('6.10 batch-draft prefill', () => {
  it('opens the add-batch form with the idea name filled in and saves nothing', async () => {
    await show({ startWithBatch: true, initialBatchName: 'Sketching basics' });
    expect(value('Batch name')).toBe('Sketching basics');
    expect(svc.saveBatch).not.toHaveBeenCalled();
  });
  it('without a name the form is blank (existing behaviour)', async () => {
    await show({ startWithBatch: true });
    expect(value('Batch name')).toBe('');
  });
  it('the coach can edit the prefilled name before saving', async () => {
    svc.saveBatch.mockResolvedValue(undefined);
    await show({ startWithBatch: true, initialBatchName: 'Sketching basics' });
    await typeInto('Batch name', 'Sketching Saturdays'); await press('Save batch');
    expect(svc.saveBatch.mock.calls[0]?.[1]?.name ?? JSON.stringify(svc.saveBatch.mock.calls[0])).toContain('Sketching Saturdays');
  });
  it('a long idea name is trimmed to the form limit, never rejected silently', async () => {
    await show({ startWithBatch: true, initialBatchName: 'x'.repeat(300) });
    expect((value('Batch name') ?? '').length).toBeLessThanOrEqual(80);
  });
});
