// @vitest-environment happy-dom
// Track P: real RosterScreen + real SafetyNote. Saving a note on a profile makes the list badge appear without reopening the Roster.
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
vi.mock('../../src/teachingpath/store', () => ({ loadPath: async () => null }));
vi.mock('../../src/onboarding/ScanRosterScreen', () => ({ ScanRosterScreen: () => <p>SCAN SCREEN</p> }));
vi.mock('../../src/photos/PhotoControl', () => ({ PhotoControl: () => <p>PHOTO CONTROL</p> }));
vi.mock('../../src/photos/service', () => ({ studentPhotoThumbnails: async () => ({}) }));
vi.mock('../../src/safety/SafetyCardForm', () => ({ SafetyCardForm: () => <p>SAFETY CARD FORM</p> }));
vi.mock('../../src/roster/ParentLinkCard', () => ({ ParentLinkCard: ({ onWorking }: { onWorking: (b: boolean) => void }) => <p>PARENT LINK CARD<button aria-label="stub connect" onClick={() => { onWorking(true); onWorking(false); }} /></p> }));
const { flagged, flagLoads } = vi.hoisted(() => ({ flagged: new Set<string>(), flagLoads: vi.fn() }));
vi.mock('../../src/safety/service', () => ({ loadSafetyFlags: async () => { flagLoads(); return new Set(flagged); }, loadSafetyNote: async () => '', loadSafetyCard: async () => null, saveSafetyCard: async () => undefined, saveSafetyNote: async (id: string) => { flagged.add(id); } }));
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
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.clearAllMocks(); flagged.clear();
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


const badges = () => host.querySelectorAll('[aria-label="Has a safety note"]').length;
async function typeNote(v: string) { const e = q('Safety and health note') as HTMLTextAreaElement; const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!; await act(async () => { set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const r: Roster = { students: [{ id: 's2', name: 'Fictional Tara', age_years: 6, archived_at: null, proficiency_level: 'new' }], contacts: [], batches: [{ id: 'b2', name: 'Pottery Club', room: 'R2', monthly_fee_paise: 0, archived_at: null }], enrolments: [{ id: 'e2', student_id: 's2', batch_id: 'b2', starts_on: '2026-10-01', ends_on: null }] };

describe('Roster list badge refreshes after a note is saved on a profile (real RosterScreen)', () => {
  it('RSR-1 saving a note shows the badge on the list without reopening the Roster', async () => {
    svc.loadRoster.mockResolvedValue(r); svc.loadStudentSignals.mockResolvedValue({ attendance: [], updates: [], overdueEnrolments: [] });
    svc.loadParentConnection.mockResolvedValue(true); svc.loadStudentConsents.mockResolvedValue(null);
    await act(async () => { root.render(<FeedbackProvider><RosterScreen academy="a" academyName="Acad" onViewChange={() => undefined} onDirtyChange={() => undefined} onBusyChange={() => undefined} /></FeedbackProvider>); }); await tick();
    expect(badges()).toBe(0); expect(flagLoads).toHaveBeenCalledTimes(1);
    await press('View profile for Fictional Tara');
    await typeNote('Fictional: carries an inhaler'); await press('Save safety note');
    expect(text()).toContain('Safety note saved'); expect(flagLoads).toHaveBeenCalledTimes(2);
    await press('Back to students');
    expect(badges()).toBe(1);
    expect(text()).not.toContain('inhaler');
  });
});
