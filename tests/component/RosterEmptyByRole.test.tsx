// @vitest-environment happy-dom
// P120 item 4 (#415 review leftover): the Students empty states speak to the role. A Coach-role staff member is never told to add
// students or create batches (the owner does that); the owner and an Admin keep the original text. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import type { Roster } from '../../src/roster/model';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
const who = vi.hoisted(() => ({ role: 'owner' as string }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { id: 'a', role: who.role } }) }));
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
  await act(async () => { root.render(<FeedbackProvider><RosterScreen academy="a" academyName="Acad" onViewChange={() => undefined} onDirtyChange={() => undefined} onBusyChange={() => undefined} {...(props as any)} /></FeedbackProvider>); });  await tick();
}
const text = () => host.textContent ?? '';
const empty = () => roster({ students: [], enrolments: [], contacts: [], batches: [] });
describe('Students empty states by role', () => {
  it('RES-01 a Coach is not told to add students or create batches', async () => {
    who.role = 'coach'; await show(empty());
    expect(text()).not.toContain('Add your first student');
    expect(text()).toContain('No students in your batches yet. The academy owner adds students.');
  });
  it.each(['owner', 'admin'])('RES-02 the %s keeps the original setup text', async role => {
    who.role = role; await show(empty());
    expect(text()).toContain('No students yet. Add your first student.');
  });
  it('RES-03 the batches empty state is role-aware too (owner text kept, coach text never asks them to create a batch)', () => {
    const src = readFileSync('src/roster/RosterScreen.tsx', 'utf8');
    expect(src).toMatch(/ownerTools \? 'No batches yet\. Create your first teaching group\.' : 'No batches assigned to you yet\. Ask the academy owner to add you to a batch\.'/);
  });
});
