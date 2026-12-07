// @vitest-environment happy-dom
// Track J: V3 Students list and profile (BUILD_LIST 12-21). Browserless; services and heavy child cards are mocked.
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

describe('Students list (V3 3.2-F1, 3.2-F2)', () => {
  it('J12a search field and Search button come before batch chips; Refresh, Scan and Add sit below the rows', async () => {
    await show();
    expect(q('Search students')).not.toBeNull();
    expect(buttons()).toContain('Search');
    expect(order('Search', 'All batches')).toBeLessThan(0);
    expect(order('All batches', 'Fictional Ria')).toBeLessThan(0);
    for (const low of ['Refresh roster', 'Scan student list', 'Add a student']) expect(order('Fictional Tara', low), low).toBeLessThan(0);
  });
  it('J12b chips are All batches, each active batch and Archived; Archived chip lists archived students and replaces the toggle button', async () => {
    await show();
    expect(buttons()).toEqual(expect.arrayContaining(['All batches', 'Clay Club', 'Pottery Club', 'Archived']));
    expect(buttons()).not.toContain('Show archived students');
    expect(text()).not.toContain('Fictional Meena');
    await press('Archived');
    expect(text()).toContain('Fictional Meena'); expect(text()).not.toContain('Fictional Ria');
    await press('All batches');
    expect(text()).toContain('Fictional Ria'); expect(text()).not.toContain('Fictional Meena');
  });
  it('J12c batch chip filters; no match shows the empty message', async () => {
    await show();
    await press('Clay Club');
    expect(text()).toContain('Fictional Ria'); expect(text()).not.toContain('Fictional Tara');
    const input = q('Search students') as HTMLInputElement; const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value')!.set!;
    await act(async () => { set.call(input, 'zzz'); input.dispatchEvent(new Event('input', { bubbles: true })); }); await tick();
    expect(text()).toContain('No students match these filters.');
  });
  it('J12d empty academy shows the empty message and no rows', async () => {
    await show(roster({ students: [], enrolments: [], contacts: [] }));
    expect(text()).toContain('No students yet. Add your first student.');
  });
  it('J13 row shows attendance %, last update and every batch name', async () => {
    await show(roster(), { attendance: [{ session_id: 'x', student_id: 's1', status: 'present' }, { session_id: 'y', student_id: 's1', status: 'absent' }], updates: [], overdueEnrolments: [] });
    const row = q('View profile for Fictional Ria')!.textContent!;
    expect(row).toContain('50% attendance'); expect(row).toContain('no update yet'); expect(row).toContain('Clay Club'); expect(row).toContain('Pottery Club');
    expect(q('View profile for Fictional Tara')!.textContent).toContain('No attendance yet');
  });
  it('J14 Fee overdue chip only on the child with an overdue invoice; a failed signals read still shows rows', async () => {
    await show();
    expect(q('View profile for Fictional Ria')!.textContent).toContain('Fee overdue');
    expect(q('View profile for Fictional Tara')!.textContent).not.toContain('Fee overdue');
    await act(async () => { root.unmount(); }); root = createRoot(host);
    svc.loadStudentSignals.mockRejectedValue(new Error('down'));
    await act(async () => { root.render(<FeedbackProvider><RosterScreen academy="a" onViewChange={() => undefined} onDirtyChange={() => undefined} onBusyChange={() => undefined} /></FeedbackProvider>); }); await tick();
    expect(q('View profile for Fictional Ria')).not.toBeNull(); expect(q('View profile for Fictional Ria')!.textContent).not.toContain('Fee overdue');
  });
  it('J15a rows are chevron rows that open the profile; no Edit or Archive buttons on the list', async () => {
    await show();
    // QA-DEF-2901: the chevron is the prototype icon (Bricolage draws ‹ › like round brackets), not a text glyph.
    expect(q('View profile for Fictional Ria')!.querySelector('svg, [aria-hidden="true"]')).not.toBeNull();
    expect(q('View profile for Fictional Ria')!.textContent).not.toContain('›');
    expect(buttons().filter(b => /^(Edit|Archive) /.test(b))).toEqual([]);
    await press('View profile for Fictional Ria');
    expect(text()).toContain('Enrolments');
  });
});

// The screen uses the academy's local date (default Asia/Kolkata), not UTC: after 18:30 UTC the two differ.
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const wheel = { id: 'b3', name: 'Wheel Club', room: 'R3', monthly_fee_paise: 0, archived_at: null };
async function profile(name = 'Fictional Ria', r: Roster = roster({ batches: [...roster().batches, wheel] }), signals: any = OVERDUE) { await show(r, signals); await press(`View profile for ${name}`); }
const setText = async (label: string, v: string) => { const e = q(label) as HTMLInputElement; const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!; await act(async () => { set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };

describe('Student profile header and safety banner (V3 3.2-F1, 3.2-F4, BUILD_LIST 16, 17, 21)', () => {
  it('J16 header shows the name, then "Age N · level · record id"; no large avatar or photo card above Enrolments', async () => {
    await profile();
    expect(host.querySelector('[role="heading"]')!.textContent).toBe('Fictional Ria');
    expect(text()).toMatch(/Age 4 · Beginner · record s1/);
    expect(order('Enrolments', 'PHOTO CONTROL')).toBeLessThan(0);
    expect(order('Age 4', 'Enrolments')).toBeLessThan(0);
    expect(host.querySelector('[aria-label="Photo of Fictional Ria"]')).toBeNull();
  });
  it('J16b a child with no age says so', async () => {
    await profile('Fictional Tara', roster({ students: roster().students.map(s => s.id === 's2' ? { ...s, age_years: null } : s) }));
    expect(text()).toMatch(/Age not provided · New learner/);
  });
  it('J17a safety banner at the top shows the private fact, before Enrolments', async () => {
    await profile();
    expect(text()).toContain('Safety fact (private to staff): Peanut allergy');
    expect(order('Safety fact (private to staff)', 'Enrolments')).toBeLessThan(0);
    expect(text()).toContain('SAFETY NOTE FORM'); expect(text()).toContain('SAFETY CARD FORM');
  });
  it('J17b no note says "not provided" and never claims there are none', async () => {
    await profile('Fictional Tara');
    expect(text()).toContain('Safety facts: not provided. This does not mean there are none.');
  });
  it('J17c a failed read shows an alert, not "not provided"', async () => {
    safety.loadSafetyNote.mockRejectedValue(new Error('down'));
    await profile();
    expect(host.querySelector('[role="alert"]')!.textContent).toMatch(/Safety facts could not load.*do not assume/i);
    expect(text()).not.toContain('not provided. This does not mean');
  });
});

describe('Enrolments card (V3 3.2-F5, BUILD_LIST 18)', () => {
  it('J18a shows each current enrolment with a status chip, From date, Leave and Transfer', async () => {
    await profile();
    const t = text();
    expect(t).toContain('Clay Club'); expect(t).toContain('Active'); expect(t).toContain('From 2026-10-01');
    expect(find('Leave Clay Club')!.textContent).toBe('Leave this batch');
    expect(find('Transfer Clay Club')!.textContent).toBe('Transfer');
  });
  it('J18b Leave calls endEnrolment with the typed date (existing flow keeps working)', async () => {
    svc.endEnrolment.mockResolvedValue(undefined);
    await profile();
    await press('Leave Clay Club');
    await setText('Last class date in Clay Club (YYYY-MM-DD)', TODAY);
    await press('Confirm leaving Clay Club');
    expect(svc.endEnrolment).toHaveBeenCalledWith('s1', 'b1', TODAY);
  });
  it('J18c Transfer adds the new batch first, then ends the old one today', async () => {
    svc.addBatchStudents.mockResolvedValue(undefined); svc.endEnrolment.mockResolvedValue(undefined);
    await profile();
    await press('Transfer Clay Club'); expect(text()).toContain('Transfer Fictional Ria out of Clay Club');
    expect(buttons()).not.toContain('Transfer to Pottery Club'); // already enrolled there
    await press('Transfer to Wheel Club');
    expect(svc.addBatchStudents).toHaveBeenCalledWith('a', 'b3', ['s1']);
    expect(svc.endEnrolment).toHaveBeenCalledWith('s1', 'b1', TODAY);
    expect(svc.addBatchStudents.mock.invocationCallOrder[0]).toBeLessThan(svc.endEnrolment.mock.invocationCallOrder[0]);
  });
  it('J18d if joining the new batch fails nothing is ended', async () => {
    svc.addBatchStudents.mockRejectedValue(new Error('no'));
    await profile(); await press('Transfer Clay Club'); await press('Transfer to Wheel Club');
    expect(svc.endEnrolment).not.toHaveBeenCalled();
    expect(host.textContent).toMatch(/could not be confirmed/i);
  });
  it('J18e if ending the old batch fails after joining, the message says the child is now in both', async () => {
    svc.addBatchStudents.mockResolvedValue(undefined); svc.endEnrolment.mockRejectedValue(new Error('no'));
    await profile(); await press('Transfer Clay Club'); await press('Transfer to Wheel Club');
    expect(text()).toMatch(/now in both Clay Club and Wheel Club/);
  });
  it('J18f no other batch to move to is said plainly; archived profile offers no Leave or Transfer', async () => {
    await profile('Fictional Ria', roster()); await press('Transfer Clay Club');
    expect(text()).toContain('No other batch to move to. Create a batch first.');
  });
  it('J18h copy says the last class is today; targets the child already left are not offered and are explained', async () => {
    const r = roster({ batches: [...roster().batches, wheel], enrolments: [...roster().enrolments, { id: 'e9', student_id: 's1', batch_id: 'b3', starts_on: '2026-09-01', ends_on: '2026-09-30' }] });
    await profile('Fictional Ria', r); await press('Transfer Clay Club');
    expect(text()).toContain('last class in Clay Club is today');
    expect(buttons()).not.toContain('Transfer to Wheel Club');
    expect(text()).toContain('Not offered because Fictional Ria already left them: Wheel Club.');
    expect(text()).toContain('No other batch to move to.');
  });
  it('J18g archived children have no Leave or Transfer', async () => {
    await show(); await press('Archived'); await press('View profile for Fictional Meena');
    expect(find('Leave Clay Club')).toBeNull(); expect(buttons().some(b => b.startsWith('Transfer'))).toBe(false);
  });
});

describe('Parent connection and consent cards (V3 8.2-F2, 8.3-F1, BUILD_LIST 19, 20)', () => {
  it('J19a connected child shows the Approved chip and the contact note; the existing parent link card stays below', async () => {
    await profile();
    expect(text()).toContain('Parent connection'); expect(text()).toContain('Approved'); expect(text()).toContain('A contact is not a Parent account.');
    expect(order('Parent connection', 'PARENT LINK CARD')).toBeLessThan(0);
  });
  it('J19b not connected and failed reads are distinct', async () => {
    await show(); svc.loadParentConnection.mockResolvedValue(false); await press('View profile for Fictional Ria'); expect(text()).toContain('Not connected');
    await press('Back to students'); svc.loadParentConnection.mockRejectedValue(new Error('x')); await press('View profile for Fictional Ria');
    expect(text()).toMatch(/Parent connection could not load/); expect(text()).not.toContain('Not connected');
  });
  it('J19c the Approved chip refreshes after the parent link card finishes connecting or disconnecting', async () => {
    await show(); svc.loadParentConnection.mockResolvedValue(false); await press('View profile for Fictional Ria');
    expect(text()).toContain('Not connected');
    svc.loadParentConnection.mockResolvedValue(true); await press('stub connect');
    expect(text()).toContain('Approved'); expect(text()).not.toContain('Not connected');
  });
  it('J19d failed-read messages are alerts (safety, connection, consent)', async () => {
    safety.loadSafetyNote.mockRejectedValue(new Error('x'));
    await show(); svc.loadParentConnection.mockRejectedValue(new Error('x')); svc.loadStudentConsents.mockRejectedValue(new Error('x'));
    await press('View profile for Fictional Ria');
    const alerts = [...host.querySelectorAll('[role="alert"]')].map(a => a.textContent);
    expect(alerts.filter(a => /Safety facts could not load/.test(a!))).toHaveLength(1);
    expect(alerts.filter(a => /Parent connection could not load/.test(a!))).toHaveLength(1);
    expect(alerts.filter(a => /Consent could not load/.test(a!))).toHaveLength(1);
  });
  it('J20a no consent recorded: chips say Not recorded and there is no withdrawal button', async () => {
    await profile();
    expect(text()).toContain('Photo and video consent'); expect(text()).toContain('Not recorded'); expect(find('Record withdrawal')).toBeNull();
  });
  it('J20b permitted consent shows Permitted chips; Record withdrawal calls the service and the chips update', async () => {
    const granted = { student_id: 's1', guardian_name: 'Fictional Parent', evidence_note: 'n', allow_photos: true, allow_videos: false, allow_parent_sharing: true, recorded_at: 't' };
    svc.recordConsentWithdrawal.mockResolvedValue(undefined);
    await show(roster({ batches: [...roster().batches, wheel] })); svc.loadStudentConsents.mockResolvedValueOnce(granted).mockResolvedValue({ ...granted, allow_photos: false, allow_parent_sharing: false });
    await press('View profile for Fictional Ria');
    expect(text()).toContain('Permitted'); await press('Record withdrawal');
    expect(svc.recordConsentWithdrawal).toHaveBeenCalledWith('a', 's1', 'Fictional Parent');
    expect(find('Record withdrawal')).toBeNull(); expect(text()).toContain('Consent withdrawal recorded.');
  });
  it('J20c a failed withdrawal keeps Permitted and shows the error', async () => {
    const granted = { student_id: 's1', guardian_name: 'G', evidence_note: 'n', allow_photos: true, allow_videos: true, allow_parent_sharing: true, recorded_at: 't' };
    svc.recordConsentWithdrawal.mockRejectedValue(new Error('no'));
    await show(); svc.loadStudentConsents.mockResolvedValue(granted); await press('View profile for Fictional Ria');
    await press('Record withdrawal');
    expect(text()).toMatch(/withdrawal could not be confirmed/i); expect(find('Record withdrawal')).not.toBeNull();
  });
  it('J20d a failed consent read says so instead of Not recorded', async () => {
    await show(); svc.loadStudentConsents.mockRejectedValue(new Error('x')); await press('View profile for Fictional Ria');
    expect(text()).toMatch(/Consent could not load/); expect(text()).not.toContain('Not recorded');
  });
});

describe('Edit and Archive move inside the profile (BUILD_LIST 15, 21)', () => {
  it('J21a Edit student details and Archive are in the profile; Add photo is lower than Enrolments', async () => {
    await profile();
    expect(find('Edit student details')).not.toBeNull(); expect(find('Archive Fictional Ria')).not.toBeNull();
    expect(order('Enrolments', 'PHOTO CONTROL')).toBeLessThan(0);
  });
  it('J21b Archive asks to confirm, then archives; cancel archives nothing', async () => {
    svc.archiveStudent.mockResolvedValue(undefined);
    await profile(); await press('Archive Fictional Ria');
    expect(document.body.textContent).toContain('Archive Fictional Ria?'); await press('Cancel archive'); expect(svc.archiveStudent).not.toHaveBeenCalled();
    await press('Archive Fictional Ria'); await press('Confirm archive'); expect(svc.archiveStudent).toHaveBeenCalledWith('s1');
  });
  it('J21c an archived child shows Restore and no Archive or Edit', async () => {
    await show(); await press('Archived'); await press('View profile for Fictional Meena');
    expect(find('Restore Fictional Meena')).not.toBeNull(); expect(find('Archive Fictional Meena')).toBeNull();
    expect((find('Edit student details') as any)?.getAttribute('aria-disabled')).toBe('true');
  });
});

// P101 Batch A (QA-DEF-2007): the profile's enrolment rows render enrolmentDates, so a planned leave date stays visible.
describe('Enrolment dates on the profile (QA-DEF-2007)', () => {
  it('shows "Leaves after <date>" for a future last class, "Last class today" for today, and only the start for an open enrolment', async () => {
    const later = new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10);
    const base = roster({ batches: [...roster().batches, wheel] });
    await profile('Fictional Ria', { ...base, enrolments: [
      { id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: later },
      { id: 'e3', student_id: 's1', batch_id: 'b2', starts_on: '2026-10-05', ends_on: TODAY },
      { id: 'e4', student_id: 's1', batch_id: 'b3', starts_on: '2026-10-07', ends_on: null },
      { id: 'e2', student_id: 's2', batch_id: 'b2', starts_on: '2026-10-01', ends_on: null },
    ] });
    expect(text()).toContain(`From 2026-10-01 · Leaves after ${later}`);
    expect(text()).toContain('From 2026-10-05 · Last class today');
    expect(text()).toMatch(/From 2026-10-07(?! ·)/);
  });
});
