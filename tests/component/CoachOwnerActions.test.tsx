// @vitest-environment happy-dom
// P119 task 3 (QA-DEF-5805 follow-up, C9 client side): owner-only actions are hidden from Coach-role staff and from any unknown
// role (treated as Coach). Owner and Admin keep them. The server still refuses every owner-only write; this only tidies the screen.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Roster } from '../../src/roster/model';
const auth = vi.hoisted(() => ({ role: 'coach' as unknown }));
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
import { QuickStartGate } from '../../src/quickstart/QuickStartGate';
import { WorkshopsCard } from '../../src/workshops/WorkshopsCard';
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
async function roster$() {
  svc.loadRoster.mockResolvedValue(roster()); svc.loadStudentSignals.mockResolvedValue({ attendance: [], updates: [], overdueEnrolments: [] });
  await act(async () => { root.render(<FeedbackProvider><RosterScreen academy="a" academyName="Fictional Academy" onViewChange={() => undefined} onDirtyChange={() => undefined} onBusyChange={() => undefined} /></FeedbackProvider>); });
  await tick();
}
const W = { id: 'w1', title: 'Fictional Art camp', starts_on: '2026-12-20', ends_on: '2026-12-22', capacity: 2, fee_paise: 150000, kit_fee_paise: 0, status: 'open' as const, enrolled: 0 };
const workshops$ = async () => { await act(async () => { root.render(<WorkshopsCard academy="a" students={[{ id: 's1', name: 'Fictional Ria' }]} workshops={[W]} db={{ rpc: vi.fn() } as never} onChanged={() => {}} disabled={false} />); }); await tick(); };
const OWNER_ROSTER = ['Add a student', 'Scan student list'];
const OWNER_BATCH = ['Edit Fictional Clay Club', 'Add existing students', 'Scan student list into this batch', 'Add new student to this batch'];
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.clearAllMocks(); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe.each([['coach'], ['unknown-role'], [null]])('role %s (Coach or treated as Coach)', role => {
  beforeEach(() => { auth.role = role; });
  it('Roster: no Add a student or Scan student list', async () => {
    await roster$(); for (const l of OWNER_ROSTER) expect(labels(), l).not.toContain(l);
    expect(host.textContent).toContain('Fictional Ria'); // the roster itself still shows
  });
  it('Roster batch view: no Edit batch, Add existing, Scan into batch or Add new student', async () => {
    await roster$(); await pressText('Batches');
    expect(labels()).not.toContain('Create a batch'); expect(host.textContent).not.toContain('/month');
    await pressText('See your batch Fictional Clay Club');
    expect(host.textContent).not.toContain('per student / month');
    for (const l of OWNER_BATCH) expect(labels(), l).not.toContain(l);
  });
  it('Today: the quick start "Create my class" gate is not shown', async () => {
    svc.loadRoster.mockResolvedValue({ students: [], contacts: [], batches: [], enrolments: [] });
    await act(async () => { root.render(<QuickStartGate academy="a" timezone="Asia/Kolkata" onReady={() => {}} />); }); await tick();
    expect(host.textContent).toBe('');
  });
  it('Workshops: no Create, Enrol or Cancel and no fee shown', async () => {
    await workshops$();
    expect(labels().filter(l => /Create workshop|Enrol |Cancel /.test(l))).toEqual([]);
    expect(host.textContent).not.toContain('₹');
  });
});

describe.each([['owner'], ['admin']])('role %s keeps the owner actions', role => {
  beforeEach(() => { auth.role = role; });
  it('Roster: Add a student and Scan student list are shown', async () => { await roster$(); for (const l of OWNER_ROSTER) expect(labels(), l).toContain(l); });
  it('Workshops: Create workshop and Enrol are shown', async () => {
    await workshops$(); expect(labels()).toContain('Create workshop'); expect(labels()).toContain('Enrol Fictional Ria in Fictional Art camp');
  });
});
