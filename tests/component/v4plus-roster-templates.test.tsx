// @vitest-environment happy-dom
// V4+ lane sched, row 15.08 (UI): the add-batch form offers the coach's saved batch templates (device-only, behind the personalisedSpace flag). Picking one
// fills the name and room only; nothing saves until the coach saves. A template holds no child data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Roster } from '../../src/roster/model';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'new-uuid' }));
const store = vi.hoisted(() => ({ data: {} as Record<string, string> }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async (k: string) => store.data[k] ?? null, setItem: async (k: string, v: string) => { store.data[k] = v; }, removeItem: async (k: string) => { delete store.data[k]; } } }));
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
import { BatchTemplatePicker, SpaceFlagProvider } from '../../src/space/mount';
import { templatesKey } from '../../src/curriculum/batchTemplates';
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

const kv = { getItem: async (k: string) => store.data[k] ?? null, setItem: async (k: string, v: string) => { store.data[k] = v; }, removeItem: async (k: string) => { delete store.data[k]; } };
const flagClient = (on: boolean) => ({
  from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => Promise.resolve({ data: { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: on ? { space: true } : {} }, error: null }); return b; },
  rpc: async () => ({ data: null, error: null }),
});
const tpl = (over: object = {}) => ({ id: 't1', name: 'Saturday Sketching', packCode: 'drawing', source: 'coach', weekdays: [6], startTime: '10:00', minutes: 60, room: 'Studio 2', programmeWeeks: null, ...over });
async function showFlag(on: boolean) {
  await act(async () => { root.render(<SpaceFlagProvider client={flagClient(on) as never} userId="coach-a"><FeedbackProvider><RosterScreen templatePicker={p => <BatchTemplatePicker academy="a" kv={kv} disabled={p.disabled} onPick={p.onPick} />} academy="a" academyName="Acad" startWithBatch onViewChange={() => undefined} onDirtyChange={() => undefined} onBusyChange={() => undefined} /><ActionFeedback /></FeedbackProvider></SpaceFlagProvider>); });
  await tick();
}
describe('15.08 template picker on the add-batch form', () => {
  beforeEach(() => { store.data = {}; });
  it('flag on, templates saved: lists them; picking one fills name and room and saves nothing', async () => {
    store.data[templatesKey('a')] = JSON.stringify([tpl()]);
    await showFlag(true);
    expect(text()).toContain('Start from a template');
    await press('Use template Saturday Sketching');
    expect(value('Batch name')).toBe('Saturday Sketching'); expect(value('Room or location')).toBe('Studio 2');
    expect(svc.saveBatch).not.toHaveBeenCalled();
  });
  it('a name the coach already typed is kept; the room still fills', async () => {
    store.data[templatesKey('a')] = JSON.stringify([tpl()]);
    await showFlag(true);
    await typeInto('Batch name', 'My own name');
    await press('Use template Saturday Sketching');
    expect(value('Batch name')).toBe('My own name'); expect(value('Room or location')).toBe('Studio 2');
  });
  it('flag off, no templates or unreadable store: no picker and the form works as before', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    store.data[templatesKey('a')] = JSON.stringify([tpl()]);
    await showFlag(false); expect(text()).not.toContain('Start from a template');
    store.data[templatesKey('a')] = '{broken'; await showFlag(true); expect(text()).not.toContain('Start from a template');
    expect(value('Batch name')).toBe('');
  });
  it('batch page hosts the create tools and the repeat-card template slot (wiring); absent when the host passes none', async () => {
    await show({ templateTools: (b: any) => <div aria-label="tools">{`tools for ${b.name} in ${b.room}`}</div> });
    await press('Batches'); await press('Open batch Clay Club');
    expect(text()).toContain('tools for Clay Club in R1');
    await act(async () => { root.unmount(); }); root = createRoot(host); await show(); await press('Batches'); await press('Open batch Clay Club');
    expect(text()).not.toContain('tools for');
  });
});
