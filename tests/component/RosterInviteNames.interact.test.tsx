// @vitest-environment happy-dom
// QA-DEF-6101 (S3, P117): the parent invitation from Students > child > Parent link card names the coach and the academy, like the Invite screen.
// Harness copied from RosterP101.interact.test.tsx; fictional data.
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
vi.mock('../../src/roster/ParentLinkCard', () => ({ ParentLinkCard: ({ coachName, academyName }: { coachName?: string; academyName?: string }) => <p>LINK coach=[{coachName ?? ''}] academy=[{academyName ?? ''}]</p> }));
const coach = vi.hoisted(() => ({ loadCoachName: vi.fn() }));
vi.mock('../../src/roster/coachName', () => ({ loadCoachName: coach.loadCoachName }));
const safety = vi.hoisted(() => ({ loadSafetyNote: vi.fn() }));
vi.mock('../../src/safety/service', () => ({ loadSafetyFlags: async () => new Set(['s1']), loadSafetyNote: safety.loadSafetyNote, loadSafetyCard: async () => null, saveSafetyCard: async () => undefined, saveSafetyNote: async () => undefined }));
const svc = vi.hoisted(() => ({
  loadRoster: vi.fn(), loadStudentSignals: vi.fn(), archiveStudent: vi.fn(), restoreStudent: vi.fn(), endEnrolment: vi.fn(), addBatchStudents: vi.fn(),
  loadParentConnection: vi.fn(), loadStudentConsents: vi.fn(), recordConsentWithdrawal: vi.fn(), saveStudent: vi.fn(),
}));
vi.mock('../../src/roster/service', async () => ({
  ...(await vi.importActual<object>('../../src/roster/service')),
  loadRoster: svc.loadRoster, loadStudentSignals: svc.loadStudentSignals, archiveStudent: svc.archiveStudent, restoreStudent: svc.restoreStudent,
  endEnrolment: svc.endEnrolment, addBatchStudents: svc.addBatchStudents,
  loadParentConnection: svc.loadParentConnection, loadStudentConsents: svc.loadStudentConsents, recordConsentWithdrawal: svc.recordConsentWithdrawal, saveStudent: svc.saveStudent,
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

const roster = (): Roster => ({
  students: [{ id: 's1', name: 'Fictional Ria', age_years: 4, archived_at: null, proficiency_level: 'beginner' }],
  contacts: [{ student_id: 's1', name: 'Fictional Parent', email: 'p@example.test', phone: null }],
  batches: [{ id: 'b1', name: 'Clay Club', room: 'R1', monthly_fee_paise: 100000, archived_at: null }],
  enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }],
});
async function profile() {
  svc.loadRoster.mockResolvedValue(roster()); svc.loadStudentSignals.mockResolvedValue({ attendance: [], updates: [], overdueEnrolments: [] });
  svc.loadParentConnection.mockResolvedValue(false); svc.loadStudentConsents.mockResolvedValue(null);
  await act(async () => { root.render(<FeedbackProvider><RosterScreen academy="a" academyName="Fictional Clay Studio" onViewChange={() => undefined} onDirtyChange={() => undefined} onBusyChange={() => undefined} /></FeedbackProvider>); });
  await tick();
  const open = host.querySelector('[aria-label="View profile for Fictional Ria"]') as HTMLElement;
  await act(async () => { open.click(); }); await tick();
}
describe('QA-DEF-6101: the Students roster invitation names the coach and the academy', () => {
  it('passes the academy name and the signed-in coach name to the parent link card', async () => {
    coach.loadCoachName.mockResolvedValue('Fictional Coach Asha');
    await profile();
    expect(host.textContent).toContain('LINK coach=[Fictional Coach Asha] academy=[Fictional Clay Studio]');
  });
  it('if the coach name cannot be read, the academy is still named (the message says "Your coach" only for the coach)', async () => {
    coach.loadCoachName.mockRejectedValue(new Error('offline'));
    await profile();
    expect(host.textContent).toContain('LINK coach=[] academy=[Fictional Clay Studio]');
  });
});
