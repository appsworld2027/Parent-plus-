// @vitest-environment happy-dom
// Opening and the assistant's attendance in the V6 look (V6-XSC-06, 10): same words and rules as before. Fictional data only.
import { readFileSync } from 'node:fs';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ error: '', module: 'coach', loading: false, academyLoading: false, academy: null as null | { id: string; name: string } }));
const auth = vi.hoisted(() => ({ logout: vi.fn(), reload: vi.fn() }));
const drafts = vi.hoisted(() => ({ attendance: null as unknown }));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/spaces/inviteCapture', () => ({ peekCoachInvite: () => null, forgetCoachInvite: () => {}, rememberInvitedBuild: () => {} }));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ ...state, session: { user: { id: 'u1' } }, recovery: false, dismissError: () => {}, finishRecovery: () => {}, refreshAcademy: () => {}, ...auth }),
  safeAuthFailure: (_c: string, m: string) => m, SESSION_ENDED: 'Your session ended. Please sign in again.', LINK_UNUSABLE: 'This link could not be used.',
}));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/classes/localDrafts', () => ({ attendanceDrafts: { read: async () => drafts.attendance } }));
vi.mock('../../src/observations/localDrafts', () => ({ observationDrafts: { read: async () => null } }));
vi.mock('../../src/onboarding/SetupWizard', () => ({ SetupWizard: () => <div data-testid="setup" /> }));
vi.mock('../../src/onboarding/homeGate', () => ({ SUBJECT_KEY: 'k', checkHomeGate: () => new Promise(() => {}), recallSubject: async () => '', setOnboardingStep: async () => {} }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => <div data-testid="old-switcher" /> }));
import { AuthGate } from '../../src/auth/AuthGate';
import { AssistantAttendance } from '../../src/staff/AssistantAttendance';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { INSIDE, SET_UP } from '../../src/start/parts';
beforeAll(async () => { await Promise.all([INSIDE.load(), SET_UP.load()]); }, 60_000); // fetched ahead, as it is while a person signs in (QA-DEF-1101)
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root;
const at = (id: string) => host.querySelector(`[data-testid="${id}"]`);
const el = (name: string) => Array.from(document.querySelectorAll('[role=button],[role=radio]')).find(e => e.getAttribute('aria-label') === name || e.textContent === name) as HTMLElement | undefined;
const text = () => host.textContent ?? '';
const settle = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const click = async (name: string) => { expect(el(name), name).toBeTruthy(); await act(async () => { el(name)!.click(); }); await settle(); };
const mount = async (node: React.ReactNode) => { await act(async () => { root.render(<FeedbackProvider>{node}</FeedbackProvider>); }); await settle(); };
const gate = () => mount(<AuthGate render={() => null} />);
beforeEach(() => {
  process.env.EXPO_PUBLIC_COACH_V6 = 'on'; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  Object.assign(state, { error: '', module: 'coach', loading: false, academyLoading: false, academy: null }); drafts.attendance = null; sessionStorage.clear();
  auth.logout.mockReset().mockResolvedValue(null); auth.reload.mockReset();
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

describe('Opening', () => {
  for (const wait of ['loading', 'academyLoading'] as const) it(`shows the V6 page while ${wait}, without the switcher of the earlier frame`, async () => {
    state[wait] = true; await gate(); expect(at('v6-opening')).not.toBeNull(); expect(at('v6-loading')).not.toBeNull(); expect(at('v6-bottombar')).toBeNull(); expect(at('old-switcher')).toBeNull();
  });
  it('is the same page while the first screen is chosen', async () => { state.academy = { id: 'a1', name: 'Fictional Studio' }; await gate(); expect(at('v6-opening')).not.toBeNull(); expect(at('v6-loading')).not.toBeNull(); expect(at('v6-bottombar')).not.toBeNull(); });
  it('the parent app and V6 off keep the earlier page', async () => {
    state.loading = true; state.module = 'parent'; await gate(); expect(at('v6-opening')).toBeNull(); expect(at('old-switcher')).not.toBeNull();
    state.module = 'coach'; process.env.EXPO_PUBLIC_COACH_V6 = 'off'; await gate(); expect(at('v6-opening')).toBeNull(); expect(at('old-switcher')).not.toBeNull();
  });
});
const access = { academy_id: 'a1', academy_name: 'Fictional Studio', expires_at: '2027-01-15T00:00:00Z', batches: [{ id: 'b1', name: 'Art Basics' }] };
const cls = { id: 's1', batch_id: 'b1', batch_name: 'Art Basics', starts_at: '2026-11-30T10:00:00Z', ends_at: '2026-11-30T11:00:00Z', room: 'Room 9', status: 'scheduled', attendance_revision: 0 };
const roster = { id: 's1', status: 'scheduled', revision: 0, context: 'ctx', students: [{ id: 'st1', name: 'Tara', mark: null }, { id: 'st2', name: 'Ravi', mark: null }] };
type Rpc = (n: string, a?: any) => any;
const client = (rpc: Rpc) => ({ rpc: async (n: string, a: any) => rpc(n, a) }) as any;

describe('the assistant’s attendance', () => {
  it('access ends on the academy’s day, not the day in UTC (QA-DEF-13523)', async () => {
    for (const [timezone, day] of [['Asia/Kolkata', 'Wed, 30 Dec 2026'], [undefined, 'Wed, 30 Dec 2026'], ['America/New_York', 'Tue, 29 Dec 2026']] as const) {
      await mount(<AssistantAttendance access={{ ...access, expires_at: '2026-12-29T19:00:00Z', ...(timezone ? { timezone } : {}) }} client={client(() => ({ data: [], error: null }))} now={() => new Date('2026-11-30T09:00:00Z')} />); expect(text(), day).toContain(day);
    }
  });
  const open = (rpc: Rpc) => mount(<AssistantAttendance access={access} client={client(rpc)} now={() => new Date('2026-11-30T09:00:00Z')} footer={<span>FOOTER</span>} />);
  const answers = (more: Rpc = () => undefined): Rpc => (n, a) => more(n, a) ?? ({ data: n === 'assistant_classes' ? [cls] : n === 'assistant_class_roster' ? roster : n === 'student_safety_flags' ? ['st2'] : n === 'assistant_save_attendance' ? 1 : null, error: null });
  const openClass = () => click(document.querySelector('[aria-label^="Open Art Basics"]')!.getAttribute('aria-label')!);
  it('shows what an assistant saw before and nothing more', async () => {
    await open(answers()); expect(at('v6-assistant')).not.toBeNull(); expect(text()).toContain('You can mark attendance for: Art Basics. Access ends Fri, 15 Jan 2027.'); expect(text()).toContain('FOOTER');
    for (const w of ['Room 9', 'Fees', 'Today', 'Students', 'Feedback']) expect(text()).not.toContain(w);
    await openClass(); expect(text()).toContain('Mark each student'); expect(text().match(/⚠ Safety note/g)).toHaveLength(1);
  });
  it('needs a mark for every child, saves once and goes back to the list', async () => {
    const saves: any[] = []; await open(answers((n, a) => { if (n === 'assistant_save_attendance') saves.push(a); return undefined; })); await openClass();
    await click('Tara Present'); expect(el('Tara Present')!.getAttribute('aria-checked')).toBe('true'); await click('Save attendance'); expect(text()).toContain('Mark every student before saving.'); expect(saves).toEqual([]);
    await act(async () => { el('Ravi Late')!.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); }); expect(el('Ravi Late')!.getAttribute('aria-checked')).toBe('true');
    await act(async () => { el('Save attendance')!.click(); el('Save attendance')!.click(); }); await settle();
    expect(saves).toHaveLength(1); expect(saves[0].marks).toEqual([{ student_id: 'st1', status: 'present' }, { student_id: 'st2', status: 'late' }]); expect(text()).toContain('Attendance saved.');
  });
  it('saved attendance can be read, not changed', async () => {
    await open(answers(n => n === 'assistant_class_roster' ? { data: { ...roster, revision: 1, students: [{ ...roster.students[0], mark: 'absent' }, roster.students[1]] }, error: null } : undefined)); await openClass();
    expect(text()).toContain('Attendance is already saved. Ask the coach to correct it.'); expect(text()).toContain('Absent'); expect(text()).toContain('not marked'); expect(host.querySelector('[role=radio]')).toBeNull(); expect(el('Save attendance')).toBeUndefined(); await click('Back to classes'); expect(document.querySelector('[aria-label^="Open Art Basics"]')).not.toBeNull();
  });
  it('a cancelled class cannot be saved, and a failed safety read says so', async () => {
    await open(answers(n => n === 'assistant_class_roster' ? { data: { ...roster, status: 'cancelled' }, error: null } : n === 'student_safety_flags' ? { data: null, error: { message: 'x' } } : undefined)); await openClass();
    expect(text()).toContain('This class is cancelled.'); expect(el('Save attendance')!.getAttribute('aria-disabled')).toBe('true'); expect(text()).toContain('Safety flags could not load.');
  });
  it('no classes, failed classes and an empty class are three different things', async () => {
    await open(answers(n => n === 'assistant_classes' ? { data: [], error: null } : undefined)); expect(text()).toContain('No classes in your batches in the last 3 days or the next day.');
    let fail = true; await act(async () => { root.unmount(); }); root = createRoot(host);
    await open(answers(n => n === 'assistant_classes' && fail ? { data: null, error: { message: 'x' } } : n === 'assistant_class_roster' ? { data: { ...roster, students: [] }, error: null } : undefined)); expect(text()).toContain('Your classes could not be loaded.'); expect(text()).not.toContain('No classes in your batches');
    fail = false; await click('Try again'); await openClass(); expect(text()).toContain('No students are enrolled in this class.');
  });
  it('its V6 view reaches no other part of the app and asks the database nothing itself (the limits S-40 sets for the earlier screens)', () => {
    const source = readFileSync('src/v6/more/AssistantScreens.tsx', 'utf8'), imports = source.split('\n').filter(l => l.startsWith('import ')).join('\n');
    expect(imports).toContain('AssistantAttendanceState'); expect(imports).not.toMatch(/fees|messages|announce|checkins|followups|reports|trials|classshare|history|AttendanceCorrection|roster\/|shell|supabase|auth\/client/i); expect(source).not.toMatch(/\.rpc\(|\.from\(/);
  });
});
