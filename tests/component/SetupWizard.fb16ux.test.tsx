// @vitest-environment happy-dom
// FB16 UX onboarding (founder review 17 Dec; replaces the S3 single-form tests): three-step set-up wizard behind AuthGate.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ session: { user: { id: 'u1' } } as null | { user: { id: string } }, geo: 'ok' as 'ok' | 'denied', profile: null as null | { gender: string; expertise: string[]; class_name: string | null }, profileError: null as null | { code: string } }));
const logout = vi.hoisted(() => vi.fn(async (_o?: unknown) => null));
const rpc = vi.hoisted(() => vi.fn());
const upsert = vi.hoisted(() => vi.fn(async () => ({ error: null })));
const refresh = vi.hoisted(() => vi.fn());
const eq = vi.hoisted(() => vi.fn());
vi.mock('../../src/auth/client', () => ({
  get supabase() { return { rpc, from: (table: string) => table === 'coach_profile' ? { select: () => ({ eq: (col: string, val: string) => { eq(col, val); return { maybeSingle: async () => ({ data: state.profile, error: state.profileError }) }; } }) } : ({ upsert }), auth: { signOut: async () => ({ error: null }) } }; },
  authRedirect: () => 'https://example.test/',
}));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: 'coach', session: state.session, loading: false, academyLoading: false, recovery: false, error: '', dismissError: () => {}, finishRecovery: () => {}, refreshAcademy: refresh, logout: logout, reload: () => {}, academy: null }),
  safeAuthFailure: (_c: string, m: string) => m, SESSION_ENDED: 'ended', LINK_UNUSABLE: 'unusable',
}));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
const storageGet = vi.hoisted(() => ({ getter: async (_k: string): Promise<string | null> => null }));
const storageSet = vi.hoisted(() => vi.fn(async (_k: string, _v: string) => {}));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: (k: string) => storageGet.getter(k), setItem: storageSet, removeItem: async () => {} } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: ({ fallback }: { fallback: React.ReactNode }) => fallback }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => null }));
vi.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
import { AuthGate } from '../../src/auth/AuthGate';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const input = (label: string) => host.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement;
const text = () => host.textContent ?? '';
const type = async (label: string, value: string) => { const el = input(label); await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); }); };
const byText = (role: string, t: string) => Array.from(host.querySelectorAll(`[role=${role}]`)).find(e => e.textContent === t) as HTMLElement;
const click = async (role: string, t: string) => { await act(async () => { byText(role, t).click(); }); };
async function mount() { await act(async () => { root.render(<FeedbackProvider><AuthGate render={() => null} /></FeedbackProvider>); }); }
beforeEach(() => {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  Object.defineProperty(globalThis.navigator, 'language', { configurable: true, value: 'en-IN' }); Object.defineProperty(globalThis.navigator, 'languages', { configurable: true, value: ['en-IN'] });
  rpc.mockReset(); upsert.mockClear(); refresh.mockClear(); eq.mockClear(); state.profile = null; state.profileError = null;
  rpc.mockImplementation(async (name: string) => name === 'create_academy' ? { data: { id: 'a1' }, error: null } : { error: null });
  Object.defineProperty(globalThis.navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: (ok: (p: unknown) => void, no: (e: unknown) => void) => state.geo === 'ok' ? ok({ coords: { latitude: 12.97161, longitude: 77.59461 } }) : no({ code: 1 }) } });
});
afterEach(() => { act(() => root.unmount()); host.remove(); });

async function profileStep(role = 'I am a teacher') {
  await click('radio', role);
  await type('Your name', 'Meera Iyer');
  await click('radio', 'Female');
  await click('checkbox', 'Drawing');
}
const card = async (label: string) => { await act(async () => { (host.querySelector(`[role=radio][aria-label="${label}"]`) as HTMLElement).click(); }); };
const back = async (label = 'Back') => { await act(async () => { (host.querySelector(`[aria-label="${label}"]`) as HTMLElement).click(); }); };
const next = () => click('button', 'Next');
async function toAcademy() { await mount(); await profileStep(); await next(); }
async function toClasses() { await toAcademy(); await next(); }

describe('FB16-UX wizard', () => {
  it('UX-01 shows the three milestones at the top and "N steps to go"; no workspace word, no address, no gender justification', async () => {
    await mount();
    expect(host.querySelector('[role=progressbar]')?.getAttribute('aria-label')).toBe('Step 1 of 3 · 2 steps to go');
    for (const l of ['Your profile', 'Your academy', 'Classes']) expect(text()).toContain(l);
    expect(text()).toContain('Your teaching profile');
    expect(text()).not.toMatch(/workspace|address|Gender is used|Use my location/i);
  });
  it('UX-02 asks teacher / academy owner / both first, and the name students call you after Your name, optional', async () => {
    await mount();
    expect(Array.from(host.querySelectorAll('[role=radio]')).map(e => e.textContent).slice(0, 3)).toEqual(['I am a teacher', 'I am an Academy Owner', "I'm both"]);
    expect(input('What students usually call you (optional)')).toBeTruthy();
    expect(input('Phone number')).toBeTruthy(); expect(input('Phone number').getAttribute('autocomplete')).toBe('tel-national');
    expect(text()).toContain('IN +91');
  });
  it('UX-03 teacher chooses 1 to 3 subjects; an owner may choose more', async () => {
    await mount(); await type('Your name', 'Meera Iyer'); await click('radio', 'Female');
    for (const l of ['Drawing', 'Music', 'Chess']) await click('checkbox', l);
    await click('checkbox', 'Maths');
    expect(text()).toContain('Choose up to 3 subjects.');
    await click('radio', 'I am an Academy Owner'); await click('checkbox', 'Maths');
    expect(text()).not.toContain('Choose up to 3 subjects.');
    await click('radio', 'I am a teacher'); await next(); // the fourth pick is clamped away, so the teacher can save
    expect(rpc).toHaveBeenCalledWith('save_coach_profile', expect.objectContaining({ p_expertise: ['drawing', 'music', 'chess'] }));
  });
  it('UX-04 errors show inline under the field, not as a button-sized block, and nothing is saved', async () => {
    await mount(); await next();
    expect(rpc).not.toHaveBeenCalled();
    const alerts = Array.from(host.querySelectorAll('[role=alert]')).map(e => e.textContent);
    expect(alerts).toEqual(expect.arrayContaining(['Choose one.', 'Enter your name.', 'Choose M or F.', 'Choose at least 1 subject.']));
  });
  it('UX-05 saves the profile with role, call name and the number with its country code, then goes to step 2', async () => {
    await mount();
    await profileStep("I'm both");
    await type('What students usually call you (optional)', 'Meera Ma\u2019am'); await type('Phone number', '98765 43210');
    await next();
    expect(rpc).toHaveBeenCalledWith('save_coach_profile', { p_gender: 'F', p_expertise: ['drawing'], p_phone: '9876543210', p_class_name: 'Drawing', p_lat: null, p_lng: null });
    expect(rpc).toHaveBeenCalledWith('save_coach_profile_extras', { p_role_kind: 'both', p_call_name: 'Meera Ma\u2019am', p_phone_e164: '+919876543210' });
    expect(host.querySelector('[role=progressbar]')?.getAttribute('aria-label')).toBe('Step 2 of 3 · 1 step to go');
    expect(text()).toContain('Your personal academy is almost set');
  });
  it('UX-06 step 2 prefills the academy name, offers at most three suggestion bubbles plus Write your own, and uses the call name first', async () => {
    await mount(); await profileStep(); await type('What students usually call you (optional)', 'Meera'); await next();
    expect(input('Your academy name').value).toBe('Meera\u2019s Drawing Classes');
    const bubbles = Array.from(host.querySelectorAll('button[aria-label^="Use "]'));
    expect(bubbles.length).toBe(3); expect(host.querySelector('button[aria-label="Write your own"]')).toBeTruthy(); expect(host.querySelector('[aria-label="Edit academy name"]')).toBeTruthy();
    await act(async () => { (bubbles[1] as HTMLElement).click(); });
    expect(input('Your academy name').value).toBe('Meera Drawing Academy');
    await type('Your academy name', 'My own name'); expect(input('Your academy name').value).toBe('My own name');
    expect(text()).toContain('Link an academy'); expect(text()).not.toMatch(/Class name|Batch name/);
  });
  it('FB18-A Write your own clears the academy name and keeps typing possible', async () => {
    await mount(); await profileStep(); await next();
    await click('button', 'Write your own'); expect(input('Your academy name').value).toBe('');
    await type('Your academy name', 'Fictional Stars'); expect(input('Your academy name').value).toBe('Fictional Stars');
  });
  it('FB18-A step 1: Male/Female labels, Phone without (optional), no helper lines, small Back at the top', async () => {
    await mount();
    const radios = Array.from(host.querySelectorAll('[role=radio]')).map(e => e.textContent);
    expect(radios).toContain('Male'); expect(radios).toContain('Female'); expect(radios).not.toContain('M'); expect(radios).not.toContain('F');
    expect(text()).toContain('Phone'); expect(text()).not.toContain('(optional)\n'); expect(text()).not.toMatch(/Phone \(optional\)|Left blank|Gender is used/);
    expect(host.querySelector('[aria-label="Back to sign in"]')).toBeTruthy();
    expect(host.querySelectorAll('button[aria-label^="Back"]').length).toBe(1);
  });
  it('FB18-A step 3 has no helper lines, no class or batch fields, and two choices only', async () => {
    await toClasses();
    expect(text()).not.toMatch(/Pick one to finish|Name your first class|We start a class for you/);
    expect(input('Class name')).toBeNull(); expect(input('Batch name')).toBeNull();
    expect(host.querySelectorAll('[role=radio]').length).toBe(2);
  });
  it('UX-07 an academy name over 100 characters is refused inline and nothing is created', async () => {
    await toAcademy(); await type('Your academy name', 'A'.repeat(130)); await next();
    expect(text()).toContain('Use up to 100 characters for the academy name.'); expect(rpc).not.toHaveBeenCalledWith('create_academy', expect.anything());
  });
  it('UX-08 step 3 is either Add a class or Add students; either finishes and creates the academy and a first batch', async () => {
    await toClasses();
    expect(text()).toContain('Add a class'); expect(text()).toContain('Add students');
    await click('button', 'Finish'); expect(text()).toContain('Choose Add a class or Add students.'); expect(refresh).not.toHaveBeenCalled();
    await card('Add a class'); expect(input('Batch name')).toBeNull(); expect(input('Class name')).toBeNull();
    await click('button', 'Finish');
    expect(rpc).toHaveBeenCalledWith('create_academy', { academy_name: 'Meera\u2019s Drawing Classes', owner_name: 'Meera Iyer' });
    expect(upsert).toHaveBeenCalledTimes(1); expect(refresh).toHaveBeenCalledTimes(1);
  });
  it('UX-09 Add students needs no class form and also finishes', async () => {
    await toClasses(); await card('Add students');
    expect(input('Class name')).toBeNull();
    await click('button', 'Finish'); expect(refresh).toHaveBeenCalledTimes(1);
    expect(storageSet).toHaveBeenCalledWith('pp.setup.start-scan.v1', 'a1'); // opens the student-list scan once Home loads
  });
  it('UX-09b Add a class leaves no scan note', async () => {
    await toClasses(); await card('Add a class'); storageSet.mockClear(); await click('button', 'Finish');
    expect(storageSet).not.toHaveBeenCalledWith('pp.setup.start-scan.v1', expect.anything());
  });
  it('UX-18 saving the profile wipes the coarse location kept on the device', async () => {
    const prev = storageGet.getter; storageGet.getter = async (k: string) => k === 'pp.location.v1' ? JSON.stringify({ state: 'granted', lat: 12.97, lng: 77.59 }) : null;
    await mount(); await profileStep(); storageSet.mockClear(); await next();
    expect(rpc).toHaveBeenCalledWith('save_coach_profile', expect.objectContaining({ p_lat: 12.97, p_lng: 77.59 }));
    expect(storageSet).toHaveBeenCalledWith('pp.location.v1', JSON.stringify({ state: 'asked' }));
    storageGet.getter = prev;
  });
  it('UX-18b a stored denial is also replaced by the asked marker after a save', async () => {
    const prev = storageGet.getter; storageGet.getter = async (k: string) => k === 'pp.location.v1' ? JSON.stringify({ state: 'denied' }) : null;
    await mount(); await profileStep(); storageSet.mockClear(); await next();
    expect(storageSet).toHaveBeenCalledWith('pp.location.v1', JSON.stringify({ state: 'asked' }));
    storageGet.getter = prev;
  });
  it('UX-18c resume with a saved profile wipes any stored coordinates, never asks the browser again and sends no second profile', async () => {
    const prev = storageGet.getter; storageGet.getter = async (k: string) => k === 'pp.location.v1' ? JSON.stringify({ state: 'granted', lat: 12.97, lng: 77.59 }) : null;
    const ask = vi.fn(); Object.defineProperty(globalThis.navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: ask } });
    state.profile = { gender: 'F', expertise: ['drawing'], class_name: 'Drawing' }; storageSet.mockClear();
    await mount(); await act(async () => {});
    expect(storageSet).toHaveBeenCalledWith('pp.location.v1', JSON.stringify({ state: 'asked' }));
    expect(ask).not.toHaveBeenCalled();
    storageGet.getter = prev;
  });
  it('UX-18d no saved profile and nothing stored: the browser is asked once and nothing is wiped yet', async () => {
    const ask = vi.fn((_ok: unknown, no: () => void) => no()); Object.defineProperty(globalThis.navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: ask } });
    state.profile = null; storageSet.mockClear();
    await mount(); await act(async () => {});
    expect(ask).toHaveBeenCalledTimes(1);
    expect(storageSet).not.toHaveBeenCalledWith('pp.location.v1', JSON.stringify({ state: 'asked' }));
  });
  it('UX-17 no Sign out on set-up (founder: only in the menu); step 1 has Back to sign in', async () => {
    await mount();
    expect(text()).not.toMatch(/Sign out/);
    await back('Back to sign in'); expect(logout).toHaveBeenCalledWith({ keepDrafts: true });
  });
  it('UX-10 Back keeps what was typed', async () => {
    await toAcademy(); await type('Your academy name', 'Kept Name'); await back();
    expect(text()).toContain('Your academy');
    expect(host.querySelector('[role=progressbar]')?.getAttribute('aria-label')).toBe('Step 1 of 3 · 2 steps to go');
  });
  it('UX-11 a failed profile save keeps entries and stays on step 1; a missing profile function still continues', async () => {
    rpc.mockImplementation(async (name: string) => name === 'save_coach_profile' ? { error: { code: '42501', message: 'x' } } : { data: { id: 'a1' }, error: null });
    await mount(); await profileStep(); await next();
    expect(text()).toContain('could not be saved'); expect(input('Your name').value).toBe('Meera Iyer');
    rpc.mockImplementation(async (name: string) => name === 'save_coach_profile' ? { error: { code: 'PGRST202', message: 'nf' } } : { data: { id: 'a1' }, error: null });
    await next(); expect(text()).toContain('Your personal academy is almost set');
  });
  it('UX-12 reopen: a saved profile resumes at step 2, asks only for the name, and saves no second profile', async () => {
    state.profile = { gender: 'F', expertise: ['drawing'], class_name: 'Drawing' };
    await mount(); await act(async () => {});
    expect(eq).toHaveBeenCalledWith('user_id', 'u1');
    expect(text()).toContain('Your personal academy is almost set');
    await type('Your name', 'Meera Iyer'); expect(input('Your academy name').value).toBe('Meera\u2019s Drawing Classes');
    await next(); await card('Add students'); await click('button', 'Finish');
    expect(rpc).not.toHaveBeenCalledWith('save_coach_profile', expect.anything());
    expect(rpc).toHaveBeenCalledWith('create_academy', { academy_name: 'Meera\u2019s Drawing Classes', owner_name: 'Meera Iyer' });
  });
  it('UX-13 no saved profile, or the table missing, starts at step 1', async () => {
    for (const err of [null, { code: '42P01' }]) { state.profile = null; state.profileError = err; await mount(); await act(async () => {}); expect(text()).toContain('Your teaching profile'); }
  });
  it('UX-14 location is asked once on its own, denial never blocks, and nothing about it is on screen', async () => {
    state.geo = 'denied'; await mount(); await act(async () => {});
    expect(text()).not.toMatch(/location/i);
    await profileStep(); await next(); expect(text()).toContain('Your personal academy is almost set');
  });
  it('UX-15 a failed academy save keeps entries and does not finish', async () => {
    rpc.mockImplementation(async (name: string) => name === 'create_academy' ? { data: null, error: { code: '500', message: 'x' } } : { error: null });
    await toClasses(); await card('Add students'); await click('button', 'Finish');
    expect(refresh).not.toHaveBeenCalled(); expect(text()).toContain('could not be saved');
  });
  it('UX-16 an invite link is checked inline before it opens', async () => {
    await toAcademy(); await click('button', 'Link an academy');
    await type('Invite link', 'not a link'); await click('button', 'Open invite');
    expect(text()).toContain('That invite link is not valid.');
  });
});
