// @vitest-environment happy-dom
// FB19 batch lane (C28 C29 C32 C33 C34 C35 C38): simple batches landing, compact set-up aware batch page, make-up on its own page, venue/trial/template cards off the batch page, timings asked when a batch is first built. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Roster } from '../../src/roster/model';
const auth = vi.hoisted(() => ({ role: 'owner' as unknown }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { id: 'a', name: 'Fictional Academy', role: auth.role } }) }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'new-uuid' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: {} }));
vi.mock('../../src/trials/TrialRequestsCard', () => ({ TrialRequestsCard: () => <p>TRIAL CARD</p> }));
vi.mock('../../src/classes/RepeatClassesCard', () => ({ RepeatClassesCard: () => null }));
vi.mock('../../src/classes/MakeupCard', () => ({ MakeupCard: () => <p>MAKEUP CARD</p> }));
vi.mock('../../src/classes/MakeupProposeCard', () => ({ MakeupProposeCard: () => <p>MAKEUP PROPOSE CARD</p> }));
vi.mock('../../src/messages/CoachThread', () => ({ CoachThread: () => null }));
vi.mock('../../src/checkins/CheckInCard', () => ({ CheckInCard: () => null }));
vi.mock('../../src/classes/VenueCards', () => ({ RescheduleHistoryCard: () => null, VenueNoteCard: () => <p>VENUE CARD</p> }));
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
const svc = vi.hoisted(() => ({ loadRoster: vi.fn(), loadStudentSignals: vi.fn(), saveBatch: vi.fn(), saveClass: vi.fn(), overview: vi.fn() }));
vi.mock('../../src/classes/service', async () => ({ ...(await vi.importActual<object>('../../src/classes/service')), saveClass: svc.saveClass, loadScheduleOverview: svc.overview }));
vi.mock('../../src/roster/service', async () => ({ ...(await vi.importActual<object>('../../src/roster/service')), loadRoster: svc.loadRoster, loadStudentSignals: svc.loadStudentSignals, saveBatch: svc.saveBatch }));
import { RosterScreen } from '../../src/roster/RosterScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const roster = (): Roster => ({
  students: [{ id: 's1', name: 'Fictional Ria', age_years: 4, archived_at: null, proficiency_level: 'beginner' }],
  contacts: [], batches: [{ id: 'b1', name: 'Fictional Clay Club', room: 'R1', monthly_fee_paise: 150000, archived_at: null }],
  enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }],
} as Roster);
const labels = () => [...host.querySelectorAll('[role="button"], button')].map(b => (b.getAttribute('aria-label') || b.textContent || '').trim());
const pressText = async (t: string) => { const el = [...host.querySelectorAll('[role="button"], button')].find(b => (b.getAttribute('aria-label') || b.textContent || '').trim() === t) as HTMLElement; if (!el) throw new Error(`no ${t}; have ${labels().join(' | ')}`); await act(async () => { el.click(); }); await tick(); };

const mount = async (props: Record<string, unknown> = {}, r: Roster = roster()) => {
  svc.loadRoster.mockResolvedValue(r); svc.loadStudentSignals.mockResolvedValue({ attendance: [], updates: [], overdueEnrolments: [] });
  await act(async () => { root.render(<FeedbackProvider><RosterScreen academy="a" academyName="Fictional Academy" onViewChange={() => undefined} onDirtyChange={() => undefined} onBusyChange={() => undefined} {...props} /></FeedbackProvider>); });
  await tick();
};
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.clearAllMocks(); auth.role = 'owner'; svc.overview.mockResolvedValue([{ id: 'c1', batch_id: 'b1', starts_at: '2026-12-02T10:00:00Z' }]); svc.saveBatch.mockResolvedValue(undefined); svc.saveClass.mockResolvedValue(undefined); });
afterEach(async () => { await act(async () => { root.unmount(); }); });


const typeInto = async (el: HTMLInputElement, v: string) => { await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
const byLabel = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLInputElement | null;

describe('FB19 C29 batches landing is one simple entry', () => {
  it('shows See your batch per batch and none of the old choices', async () => {
    await mount({ startWithBatch: false, openBatchId: null }); await pressText('Batches');
    const l = labels();
    expect(l).toContain('See your batch Fictional Clay Club');
    for (const gone of ['Refresh roster', 'Load all saved batches', 'Show active batches only', 'Open batch Fictional Clay Club', 'Edit Fictional Clay Club', 'Archive batch Fictional Clay Club']) expect(l).not.toContain(gone);
    expect(host.textContent).not.toContain('Showing active batches');
  });
  it('See your batch opens a set-up batch straight to its details (no Set it up)', async () => {
    await mount(); await pressText('Batches'); await pressText('See your batch Fictional Clay Club');
    expect(host.querySelector('[role="heading"]')?.textContent).toBe('Fictional Clay Club');
    expect(labels()).not.toContain('Set it up'); expect(host.textContent).toContain('1 student');
  });
  it('a batch that is not set up opens its profile with add options and one Set it up', async () => {
    await mount({ openBatchId: 'b1' }, { ...roster(), enrolments: [], batches: [{ ...roster().batches[0], room: '', monthly_fee_paise: 0 }] });
    const l = labels();
    for (const x of ['Set it up', 'Set up: add students', 'Set up: add fees', 'Set up: add location']) expect(l).toContain(x);
    await pressText('Set it up'); expect(host.textContent).toContain('Edit batch');
  });
  it('archive stays reachable from the batch page', async () => {
    await mount({ openBatchId: 'b1' }); expect(labels()).toContain('Archive batch Fictional Clay Club');
  });
});

describe('FB19 batch page diet (C32 C33 C34 C35)', () => {
  it('venue, trial requests and template tools are off the batch page; make-up is one button', async () => {
    await mount({ openBatchId: 'b1', templateTools: () => <p>TEMPLATE TOOLS</p> });
    for (const gone of ['VENUE CARD', 'TRIAL CARD', 'TEMPLATE TOOLS', 'MAKEUP CARD', 'MAKEUP PROPOSE CARD']) expect(host.textContent).not.toContain(gone);
    expect(labels()).toContain('Make-up classes');
  });
  it('the Make-up classes button opens its own page with both cards; Back returns', async () => {
    await mount({ openBatchId: 'b1' }); await pressText('Make-up classes');
    expect(host.textContent).toContain('MAKEUP CARD'); expect(host.textContent).toContain('MAKEUP PROPOSE CARD');
    await pressText('Back to batch'); expect(host.textContent).not.toContain('MAKEUP CARD'); expect(labels()).toContain('Make-up classes');
  });
});

describe('FB19 C38 timings when a batch is first built', () => {
  it('the new-batch form asks for days, start time and length', async () => {
    await mount(); await pressText('Batches'); await pressText('Create a batch');
    expect(byLabel('Monday')).toBeTruthy(); expect(byLabel('Class start time')).toBeNull(); await pressText('Monday'); expect(byLabel('Class start time')).toBeTruthy(); expect(byLabel('Class length (minutes)')).toBeTruthy();
  });
  it('saving with days creates the batch and its weekly classes', async () => {
    await mount(); await pressText('Batches'); await pressText('Create a batch');
    await typeInto(byLabel('Batch name')!, 'Fictional Pottery');
    await pressText('Monday'); await pressText('Wednesday'); await typeInto(byLabel('Class start time')!, '16:00'); await typeInto(byLabel('Class length (minutes)')!, '60');
    await pressText('Save batch');
    expect(svc.saveBatch).toHaveBeenCalledTimes(1);
    expect(svc.saveClass.mock.calls.length).toBeGreaterThan(5);
    const d = svc.saveClass.mock.calls[0][1]; expect(d).toMatchObject({ batch: 'new-uuid', startTime: '16:00', endTime: '17:00' });
    expect(host.textContent).toContain('Batch saved.');
  });
  it('without days only the batch is saved (timing stays optional)', async () => {
    await mount(); await pressText('Batches'); await pressText('Create a batch');
    await typeInto(byLabel('Batch name')!, 'Fictional Pottery'); await pressText('Save batch');
    expect(svc.saveBatch).toHaveBeenCalledTimes(1); expect(svc.saveClass).not.toHaveBeenCalled();
  });
  it('an unusable time stops before anything is saved', async () => {
    await mount(); await pressText('Batches'); await pressText('Create a batch');
    await typeInto(byLabel('Batch name')!, 'Fictional Pottery'); await pressText('Monday'); await typeInto(byLabel('Class start time')!, '99:99'); await pressText('Save batch');
    expect(svc.saveBatch).not.toHaveBeenCalled(); expect(host.textContent).toContain('HH:MM');
  });
  it('batch saved but a class fails: the batch stays and the notice says how to add the rest', async () => {
    svc.saveClass.mockRejectedValue(new Error('offline'));
    await mount(); await pressText('Batches'); await pressText('Create a batch');
    await typeInto(byLabel('Batch name')!, 'Fictional Pottery'); await pressText('Monday'); await pressText('Save batch');
    expect(svc.saveBatch).toHaveBeenCalledTimes(1); expect(host.textContent).toContain('Batch saved.'); expect(host.textContent).toContain('could not be saved');
  });
});
