// @vitest-environment happy-dom
// QA-DEF-2007 (P101 Batch C): a planned leave date can be undone from the profile, as the leave form promises. Harness copied from RosterStudents.interact.test.tsx.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Roster } from '../../src/roster/model';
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
vi.mock('../../src/photos/PhotoControl', () => ({ PhotoControl: () => <p>PHOTO CONTROL</p> }));
vi.mock('../../src/photos/service', () => ({ studentPhotoThumbnails: async () => ({}) }));
vi.mock('../../src/safety/SafetyNote', () => ({ SafetyNote: () => <p>SAFETY NOTE FORM</p> }));
vi.mock('../../src/safety/SafetyCardForm', () => ({ SafetyCardForm: () => <p>SAFETY CARD FORM</p> }));
vi.mock('../../src/roster/ParentLinkCard', () => ({ ParentLinkCard: ({ onWorking }: { onWorking: (b: boolean) => void }) => <p>PARENT LINK CARD<button aria-label="stub connect" onClick={() => { onWorking(true); onWorking(false); }} /></p> }));
const safety = vi.hoisted(() => ({ loadSafetyNote: vi.fn() }));
vi.mock('../../src/safety/service', () => ({ loadSafetyFlags: async () => new Set(['s1']), loadSafetyNote: safety.loadSafetyNote, loadSafetyCard: async () => null, saveSafetyCard: async () => undefined, saveSafetyNote: async () => undefined }));
const svc = vi.hoisted(() => ({
  loadRoster: vi.fn(), loadStudentSignals: vi.fn(), archiveStudent: vi.fn(), restoreStudent: vi.fn(), endEnrolment: vi.fn(), addBatchStudents: vi.fn(),
  loadParentConnection: vi.fn(), loadStudentConsents: vi.fn(), recordConsentWithdrawal: vi.fn(),
}));
vi.mock('../../src/roster/service', async () => ({
  ...(await vi.importActual<object>('../../src/roster/service')),
  loadRoster: svc.loadRoster, loadStudentSignals: svc.loadStudentSignals, archiveStudent: svc.archiveStudent, restoreStudent: svc.restoreStudent,
  endEnrolment: svc.endEnrolment, addBatchStudents: svc.addBatchStudents,
  loadParentConnection: svc.loadParentConnection, loadStudentConsents: svc.loadStudentConsents, recordConsentWithdrawal: svc.recordConsentWithdrawal,
}));
import { RosterScreen } from '../../src/roster/RosterScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => {
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.clearAllMocks();
  safety.loadSafetyNote.mockImplementation(async (id: string) => (id === 's1' ? 'Peanut allergy' : ''));
});
afterEach(async () => { await act(async () => { root.unmount(); }); });
const roster = (over: Partial<Roster> = {}): Roster => ({
  students: [
    { id: 's1', name: 'Fictional Ria', age_years: 4, archived_at: null, proficiency_level: 'beginner' },
    { id: 's2', name: 'Fictional Tara', age_years: 6, archived_at: null, proficiency_level: 'new' },
    { id: 's3', name: 'Fictional Meena', age_years: 7, archived_at: '2026-11-01T00:00:00Z', proficiency_level: 'new' },
  ],
  contacts: [{ student_id: 's1', name: 'Fictional Parent', email: 'p@example.test', phone: null }],
  batches: [{ id: 'b1', name: 'Clay Club', room: 'R1', monthly_fee_paise: 100000, archived_at: null }, { id: 'b2', name: 'Pottery Club', room: 'R2', monthly_fee_paise: 0, archived_at: null }],
  enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }, { id: 'e2', student_id: 's2', batch_id: 'b2', starts_on: '2026-10-01', ends_on: null }, { id: 'e3', student_id: 's1', batch_id: 'b2', starts_on: '2026-10-05', ends_on: null }],
  ...over,
});
const OVERDUE = { attendance: [{ session_id: 'x', student_id: 's1', status: 'present' }], updates: [], overdueEnrolments: ['e1'] };
async function show(r: Roster = roster(), signals: any = OVERDUE, props: object = {}) {
  svc.loadRoster.mockResolvedValue(r); svc.loadStudentSignals.mockResolvedValue(signals);
  svc.loadParentConnection.mockResolvedValue(true); svc.loadStudentConsents.mockResolvedValue(null);
  await act(async () => { root.render(<FeedbackProvider><RosterScreen academy="a" academyName="Acad" onViewChange={() => undefined} onDirtyChange={() => undefined} onBusyChange={() => undefined} {...(props as any)} /></FeedbackProvider>); });
  await tick();
}
const text = () => host.textContent ?? '';
const q = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const buttons = () => [...host.querySelectorAll('[role="button"], button')].map(b => (b.getAttribute('aria-label') || b.textContent || '').trim());
const find = (label: string) => q(label) ?? ([...document.body.querySelectorAll('[role="button"]')].find(b => b.textContent?.trim() === label) as HTMLElement | undefined) ?? null;
const press = async (label: string) => { const el = find(label); if (!el) throw new Error(`no control ${label}; have ${buttons().join(' | ')}`); await act(async () => { el.click(); }); await tick(); };
const order = (a: string, b: string) => text().indexOf(a) - text().indexOf(b);
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const later = new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10);
const leavingRoster = (ends_on: string | null) => roster({ enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on }, { id: 'e2', student_id: 's2', batch_id: 'b2', starts_on: '2026-10-01', ends_on: null }] });
async function open(ends_on: string | null) { await show(leavingRoster(ends_on)); await press('View profile for Fictional Ria'); }

describe('Undo a planned leave date (QA-DEF-2007)', () => {
  it('a future leave date offers Undo; pressing it clears the date through end_enrolment(null) and confirms', async () => {
    await open(later);
    expect(text()).toContain(`Leaves after ${later}`);
    expect(q('Leave Clay Club')).toBeNull();
    svc.endEnrolment.mockResolvedValue(undefined);
    svc.loadRoster.mockResolvedValue(leavingRoster(null));
    await press('Undo leaving Clay Club');
    expect(svc.endEnrolment).toHaveBeenCalledWith('s1', 'b1', null);
    expect(text()).toContain('Fictional Ria stays in Clay Club. The planned leave date was removed.');
    expect(text()).not.toContain('Leaves after');
    expect(q('Leave Clay Club')).not.toBeNull();
  });
  it('a last class today can still be undone', async () => {
    await open(TODAY);
    expect(q('Undo leaving Clay Club')).not.toBeNull();
  });
  it('an open enrolment shows Leave this batch and no Undo', async () => {
    await open(null);
    expect(q('Undo leaving Clay Club')).toBeNull();
    expect(q('Leave Clay Club')).not.toBeNull();
  });
  it('a refused undo keeps the date and explains why', async () => {
    await open(later);
    svc.endEnrolment.mockRejectedValue(Object.assign(new Error('A past end date cannot be undone'), { code: '22023' }));
    await press('Undo leaving Clay Club');
    expect(text()).toContain(`Leaves after ${later}`);
    expect(text()).toContain('This leave date can no longer be undone');
  });
});
