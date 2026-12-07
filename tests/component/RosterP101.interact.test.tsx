// @vitest-environment happy-dom
// P101 roster batch: QA-DEF-2005 (same-name child is kept separate and the coach is warned) and QA-DEF-2006 (an open Pause form
// does not carry over to the next child). Harness copied from RosterStudents.interact.test.tsx; fictional data.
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
const setText = async (label: string, v: string) => { const e = q(label) as HTMLInputElement; const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!; await act(async () => { set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };

describe('Same-name child (QA-DEF-2005)', () => {
  it('warns before saving a new child whose name matches an active child; a second Save keeps them as separate children', async () => {
    svc.saveStudent.mockResolvedValue(undefined);
    await show();
    await press('Add a student');
    await setText('Student name', '  fictional ria ');
    await press('Save student');
    expect(svc.saveStudent).not.toHaveBeenCalled();
    expect(text()).toContain('Another child is already called Fictional Ria. Press Save student again to add a separate child.');
    await press('Save student');
    expect(svc.saveStudent).toHaveBeenCalledTimes(1);
  });
  it('a different name, or an archived child with the same name, saves on the first press', async () => {
    svc.saveStudent.mockResolvedValue(undefined);
    await show();
    await press('Add a student');
    await setText('Student name', 'Fictional Meena');
    await press('Save student');
    expect(svc.saveStudent).toHaveBeenCalledTimes(1);
  });
  it('changing the name after the warning asks again for the new name', async () => {
    await show(roster({ students: [...roster().students, { id: 's4', name: 'Fictional Kiara', age_years: 5, archived_at: null, proficiency_level: 'new' }] }));
    await press('Add a student');
    await setText('Student name', 'Fictional Ria');
    await press('Save student');
    await setText('Student name', 'Fictional Kiara');
    await press('Save student');
    expect(svc.saveStudent).not.toHaveBeenCalled();
    expect(text()).toContain('Another child is already called Fictional Kiara.');
  });
});
describe('Open forms do not follow you to another child (QA-DEF-2006)', () => {
  it('a Pause form opened on one child is closed when another child is opened', async () => {
    // Both children in Clay Club, as in the QA steps (the stale form is keyed by batch, so a shared batch shows it).
    await show(roster({ enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }, { id: 'e2', student_id: 's2', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }] }));
    await press('View profile for Fictional Ria');
    await press('Pause Clay Club');
    expect(text()).toContain('Pause Fictional Ria in Clay Club');
    await press('Back to students');
    await press('View profile for Fictional Tara');
    expect(text()).not.toMatch(/Pause Fictional (Ria|Tara) in/);
    expect(text()).not.toContain('Confirm pause in');
  });
});
