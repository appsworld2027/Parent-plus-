// @vitest-environment happy-dom
// Track O: Pause / Resume on the Student profile Enrolments card (V3 3.2-F5, BUILD_LIST 18). Browserless; services mocked.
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
  loadRoster: vi.fn(), loadStudentSignals: vi.fn(), archiveStudent: vi.fn(), restoreStudent: vi.fn(), endEnrolment: vi.fn(), addBatchStudents: vi.fn(), pauseEnrolment: vi.fn(), resumeEnrolment: vi.fn(),
  loadParentConnection: vi.fn(), loadStudentConsents: vi.fn(), recordConsentWithdrawal: vi.fn(),
}));
vi.mock('../../src/roster/service', async () => ({
  ...(await vi.importActual<object>('../../src/roster/service')),
  loadRoster: svc.loadRoster, loadStudentSignals: svc.loadStudentSignals, archiveStudent: svc.archiveStudent, restoreStudent: svc.restoreStudent,
  endEnrolment: svc.endEnrolment, addBatchStudents: svc.addBatchStudents, pauseEnrolment: svc.pauseEnrolment, resumeEnrolment: svc.resumeEnrolment,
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
const plus = (n: number) => new Date(Date.parse(`${TODAY}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
async function profile(r: Roster = roster()) { await show(r, OVERDUE); await press('View profile for Fictional Ria'); }
const setText = async (label: string, v: string) => { const e = q(label) as HTMLInputElement; const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!; await act(async () => { set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
const paused = (over: object = {}) => roster({ pauses: [{ id: 'p1', enrolment_id: 'e1', paused_from: TODAY, paused_until: null, ...over }] });

describe('Pause / Resume on the Enrolments card (PA-C)', () => {
  it('PA-C-01 nothing paused: chip says Active, Pause is offered, Resume is not', async () => {
    await profile(); expect(text()).toContain('Active'); expect(text()).not.toContain('Paused'); expect(find('Pause Clay Club')!.textContent).toBe('Pause'); expect(find('Resume Clay Club')).toBeNull();
    expect(find('Leave Clay Club')).not.toBeNull(); expect(find('Transfer Clay Club')).not.toBeNull();
  });
  it('PA-C-02 Pause with blank dates calls pauseEnrolment(today, until resumed), reloads and confirms', async () => {
    svc.pauseEnrolment.mockResolvedValue(undefined); await profile();
    await press('Pause Clay Club'); expect(text()).toContain('Pause Fictional Ria in Clay Club');
    await press('Confirm pause in Clay Club');
    expect(svc.pauseEnrolment).toHaveBeenCalledWith('s1', 'b1', TODAY, null); expect(svc.loadRoster).toHaveBeenCalledTimes(2);
    expect(text()).toContain('is paused in Clay Club until you resume');
  });
  it('PA-C-03 typed dates are sent; a bad date, a past start and an end before the start are refused before any call', async () => {
    svc.pauseEnrolment.mockResolvedValue(undefined); await profile(); await press('Pause Clay Club');
    for (const [from, until, msg] of [['31-12-2026', '', /YYYY-MM-DD/], [plus(-1), '', /past/], [plus(3), plus(2), /before the first/]] as const) {
      await setText('First paused day in Clay Club (YYYY-MM-DD, blank = today)', from); await setText('Last paused day in Clay Club (YYYY-MM-DD, blank = until I resume)', until);
      await press('Confirm pause in Clay Club'); expect(text()).toMatch(msg); expect(svc.pauseEnrolment).not.toHaveBeenCalled();
    }
    await setText('First paused day in Clay Club (YYYY-MM-DD, blank = today)', plus(2)); await setText('Last paused day in Clay Club (YYYY-MM-DD, blank = until I resume)', plus(9));
    await press('Confirm pause in Clay Club'); expect(svc.pauseEnrolment).toHaveBeenCalledWith('s1', 'b1', plus(2), plus(9));
  });
  it('PA-C-04 a paused child shows the Paused chip, the dates and Resume instead of Pause', async () => {
    await profile(paused());
    expect(text()).toContain('Clay ClubPausedFrom'); expect(text()).not.toContain('Clay ClubActive'); expect(text()).toContain('until resumed');
    expect(find('Resume Clay Club')!.textContent).toBe('Resume'); expect(find('Pause Clay Club')).toBeNull();
  });
  it('PA-C-05 Resume calls resumeEnrolment, reloads and confirms', async () => {
    svc.resumeEnrolment.mockResolvedValue(undefined); await profile(paused()); await press('Resume Clay Club');
    expect(svc.resumeEnrolment).toHaveBeenCalledWith('s1', 'b1'); expect(svc.loadRoster).toHaveBeenCalledTimes(2); expect(text()).toContain('is back in Clay Club');
  });
  it('PA-C-06 a refused pause (22023) says why in plain words and keeps the form open', async () => {
    svc.pauseEnrolment.mockRejectedValue({ code: '22023' }); await profile(); await press('Pause Clay Club'); await press('Confirm pause in Clay Club');
    expect(text()).toMatch(/overlaps another pause|attendance may already be recorded/); expect(find('Confirm pause in Clay Club')).not.toBeNull();
  });
  it('PA-C-07 an unknown failure is reported as not confirmed; the child is not shown paused', async () => {
    svc.pauseEnrolment.mockRejectedValue(new Error('network')); await profile(); await press('Pause Clay Club'); await press('Confirm pause in Clay Club');
    expect(text()).toMatch(/could not be confirmed/i); expect(text()).not.toContain('is paused in');
  });
  it('PA-C-08 a failed resume says so and does not claim the child is back', async () => {
    svc.resumeEnrolment.mockRejectedValue({ code: '22023' }); await profile(paused()); await press('Resume Clay Club'); expect(text()).toContain('not paused any more'); expect(text()).not.toContain('is back in');
  });
  it('PA-C-09 a future pause is announced but the child still shows Active today', async () => {
    await profile(paused({ paused_from: plus(5) })); expect(text()).toContain('Active'); expect(text()).toContain(`from ${plus(5)}`); expect(find('Resume Clay Club')).not.toBeNull();
  });
  it('PA-C-10 an archived child or batch offers no Pause or Resume', async () => {
    const r = roster(); r.batches = r.batches.map(b => b.id === 'b1' ? { ...b, archived_at: '2026-11-02T00:00:00Z' } : b); await profile(r);
    expect(find('Pause Clay Club')).toBeNull(); expect(find('Resume Clay Club')).toBeNull();
  });
  it('PA-C-11 a pause for another child does not change this profile', async () => { await profile(roster({ pauses: [{ id: 'p9', enrolment_id: 'e2', paused_from: TODAY, paused_until: null }] })); expect(text()).not.toContain('Paused'); });
});

describe('Batch list reads pauses (PA-C guard)', () => {
  it('PA-C-12 the Batches list counts a paused child out of "active students" (guards the batchStudents predicate)', async () => {
    await show(roster(), OVERDUE); await press('Batches'); expect(text()).toContain('1 active students'); // Clay Club: Ria only
    await act(async () => { root.unmount(); }); root = createRoot(host);
    await show(paused(), OVERDUE); await press('Batches'); expect(text()).toContain('0 active students');
  });
  it('PA-C-13 a refusal because attendance is missing for a class that already ended says what to do', async () => {
    svc.pauseEnrolment.mockRejectedValue({ code: '22023', message: 'A class that has already ended has no attendance for this child' });
    await profile(); await press('Pause Clay Club'); await press('Confirm pause in Clay Club'); expect(text()).toMatch(/mark attendance|already ended/i);
  });
});
