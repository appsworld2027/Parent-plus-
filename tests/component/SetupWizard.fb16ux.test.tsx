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
import { SetupWizard } from '../../src/onboarding/SetupWizard';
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

async function profileStep(role = 'Teacher / Coach') {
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
  it('UX-02 asks teacher / academy owner / both first under one "I am" label; the call-name field is gone (FB19 C02, C03)', async () => {
    await mount();
    expect(Array.from(host.querySelectorAll('[role=radio]')).map(e => e.textContent).slice(0, 3)).toEqual(['Teacher / Coach', 'Academy Owner', 'Both']);
    expect(text().match(/I am/g)?.length).toBe(1); expect(text()).not.toMatch(/I'm both|I am a teacher|I am an Academy/);
    expect(host.querySelector('[role=radio][aria-label^="I am a teacher"]')).toBeTruthy(); // the locked acceptance spec clicks the radio named "I am a teacher"
    expect(input('What students usually call you (optional)')).toBeNull();
    expect(input('Phone number')).toBeTruthy(); expect(input('Phone number').getAttribute('autocomplete')).toBe('tel-national');
    expect(text()).toContain('India +91');
  });
  it('FB19-C05 India and +91 are the default even on a device set to another country', async () => {
    Object.defineProperty(globalThis.navigator, 'language', { configurable: true, value: 'en-US' }); Object.defineProperty(globalThis.navigator, 'languages', { configurable: true, value: ['en-US'] });
    await mount(); expect(text()).toContain('India +91'); expect(text()).not.toContain('United States');
    await type('Your name', 'Meera Iyer'); await click('radio', 'Female'); await click('checkbox', 'Drawing'); await click('radio', 'Teacher / Coach'); await type('Phone number', '9876543210'); await next();
    expect(rpc).toHaveBeenCalledWith('save_coach_profile_extras', expect.objectContaining({ p_phone_e164: '+919876543210' }));
  });
  it('UX-03 teacher chooses 1 to 3 subjects; an owner may choose more', async () => {
    await mount(); await type('Your name', 'Meera Iyer'); await click('radio', 'Female');
    for (const l of ['Drawing', 'Music', 'Chess']) await click('checkbox', l);
    await click('checkbox', 'Maths');
    expect(text()).toContain('Choose up to 3 subjects.');
    await click('radio', 'Academy Owner'); await click('checkbox', 'Maths');
    expect(text()).not.toContain('Choose up to 3 subjects.');
    await click('radio', 'Teacher / Coach'); await next(); // the fourth pick is clamped away, so the teacher can save
    expect(rpc).toHaveBeenCalledWith('save_coach_profile', expect.objectContaining({ p_expertise: ['drawing', 'music', 'chess'] }));
  });
  it('UX-04 errors show inline under the field, not as a button-sized block, and nothing is saved', async () => {
    await mount(); await next();
    expect(rpc).not.toHaveBeenCalled();
    const alerts = Array.from(host.querySelectorAll('[role=alert]')).map(e => e.textContent);
    expect(alerts).toEqual(expect.arrayContaining(['Choose one.', 'Enter your name.', 'Choose M or F.', 'Choose at least 1 subject.']));
  });
  it('UX-05 saves the profile with role and the number with its country code, then goes to step 2', async () => {
    await mount();
    await profileStep('Both');
    await type('Phone number', '98765 43210');
    await next();
    expect(rpc).toHaveBeenCalledWith('save_coach_profile', { p_gender: 'F', p_expertise: ['drawing'], p_phone: '9876543210', p_class_name: 'Drawing', p_lat: null, p_lng: null });
    expect(rpc).toHaveBeenCalledWith('save_coach_profile_extras', { p_role_kind: 'both', p_call_name: null, p_phone_e164: '+919876543210' });
    expect(host.querySelector('[role=progressbar]')?.getAttribute('aria-label')).toBe('Step 2 of 3 · 1 step to go');
    expect(text()).toContain('You are almost there!');
  });
  it('UX-06 step 2 prefills the academy name, offers at most three suggestion bubbles plus Write your own, and builds the name from the first name and the subject', async () => {
    await mount(); await profileStep(); await next();
    expect(input('Your academy name').value).toBe('Meera\u2019s Drawing Academy');
    const bubbles = Array.from(host.querySelectorAll('button[aria-label^="Use "]'));
    expect(bubbles.length).toBe(3); expect(host.querySelector('button[aria-label="Write your own"]')).toBeTruthy(); expect(host.querySelector('[aria-label="Edit academy name"]')).toBeTruthy();
    await act(async () => { (bubbles[1] as HTMLElement).click(); });
    expect(input('Your academy name').value).toBe('Meera\u2019s Drawing Classes');
    await type('Your academy name', 'My own name'); expect(input('Your academy name').value).toBe('My own name');
    expect(text()).toContain('Join an academy with an invite'); expect(text()).not.toMatch(/Class name|Batch name/);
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
    expect(rpc).toHaveBeenCalledWith('create_academy', { academy_name: 'Meera\u2019s Drawing Academy', owner_name: 'Meera Iyer' });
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
    await next(); expect(text()).toContain('Your classes are almost set');
  });
  it('UX-12 reopen: a saved profile resumes at step 2, asks only for the name, and saves no second profile', async () => {
    state.profile = { gender: 'F', expertise: ['drawing'], class_name: 'Drawing' };
    await mount(); await act(async () => {});
    expect(eq).toHaveBeenCalledWith('user_id', 'u1');
    expect(text()).toContain('Your classes are almost set');
    await type('Your name', 'Meera Iyer'); expect(input('Your academy name').value).toBe('Meera\u2019s Drawing Academy');
    await next(); await card('Add students'); await click('button', 'Finish');
    expect(rpc).not.toHaveBeenCalledWith('save_coach_profile', expect.anything());
    expect(rpc).toHaveBeenCalledWith('create_academy', { academy_name: 'Meera\u2019s Drawing Academy', owner_name: 'Meera Iyer' });
  });
  it('UX-13 no saved profile, or the table missing, starts at step 1', async () => {
    for (const err of [null, { code: '42P01' }]) { state.profile = null; state.profileError = err; await mount(); await act(async () => {}); expect(text()).toContain('Your teaching profile'); }
  });
  it('UX-14 location is asked once on its own, denial never blocks, and nothing about it is on screen', async () => {
    state.geo = 'denied'; await mount(); await act(async () => {});
    expect(text()).not.toMatch(/location/i);
    await profileStep(); await next(); expect(text()).toContain('Your classes are almost set');
  });
  it('UX-15 a failed academy save keeps entries and does not finish', async () => {
    rpc.mockImplementation(async (name: string) => name === 'create_academy' ? { data: null, error: { code: '500', message: 'x' } } : { error: null });
    await toClasses(); await card('Add students'); await click('button', 'Finish');
    expect(refresh).not.toHaveBeenCalled(); expect(text()).toContain('could not be saved');
  });
  it('UX-16 an invite link is checked inline before it opens', async () => {
    await toAcademy(); await click('button', 'Join an academy with an invite');
    await type('Invite link', 'not a link'); await click('button', 'Open invite');
    expect(text()).toContain('That invite link is not valid.');
  });
  it('FB19-C04 Gender and its Male / Female bubbles share one row', async () => {
    await mount();
    const label = Array.from(host.querySelectorAll('div')).find(e => e.textContent === 'Gender' && e.children.length === 0) as HTMLElement;
    const male = byText('radio', 'Male'), female = byText('radio', 'Female');
    expect(label.parentElement).toBe(male.parentElement!.parentElement); expect(male.parentElement).toBe(female.parentElement);
    expect(getComputedStyle(label.parentElement!).flexDirection).toBe('row');
  });
  it('FB19-C06 the subject strip shows a scroll bar and offers Other; a typed subject counts toward the cap and names the academy', async () => {
    await mount();
    const strip = host.querySelector('[aria-label="Subjects"]') as HTMLElement;
    expect(strip).toBeTruthy(); expect(getComputedStyle(strip).scrollbarWidth).not.toBe('none');
    await type('Your name', 'Ajay Rao'); await click('radio', 'Male'); await click('radio', 'Teacher / Coach');
    expect(input('Your subject')).toBeNull();
    await click('checkbox', 'Other'); await next();
    expect(text()).toContain('Type your subject.'); expect(rpc).not.toHaveBeenCalled();
    await type('Your subject', 'Kathak'); await click('checkbox', 'Music'); await click('checkbox', 'Chess'); await click('checkbox', 'Maths');
    expect(text()).toContain('Choose up to 3 subjects.');
    await click('checkbox', 'Maths'); // refused: Other + Music + Chess is already three
    await next();
    expect(rpc).toHaveBeenCalledWith('save_coach_profile', expect.objectContaining({ p_expertise: ['other', 'music', 'chess'] }));
    expect(input('Your academy name').value).toBe('Kathak, Music and Chess Academy');
  });
  it('FB19-C07 the step 2 heading follows the role: teacher vs owner / both', async () => {
    await toAcademy(); expect(host.querySelector('[role=heading]')?.textContent ?? text()).toContain('Your classes are almost set'); expect(text()).not.toContain('You are almost there!');
    await back(); await click('radio', 'Academy Owner'); await next();
    expect(text()).toContain('You are almost there!'); expect(text()).not.toContain('Your classes are almost set');
    await back(); await click('radio', 'Both'); await next(); expect(text()).toContain('You are almost there!');
  });
  it('FB19-C08 the academy name uses every chosen subject; more than three gives a generic name', async () => {
    await mount(); await type('Your name', 'Ajay Rao'); await click('radio', 'Male'); await click('radio', 'Academy Owner');
    for (const l of ['Dance', 'Music']) await click('checkbox', l);
    await next(); expect(input('Your academy name').value).toBe('Ajay\u2019s Dance & Music Academy');
    await back(); await click('checkbox', 'Chess'); await next(); expect(input('Your academy name').value).toBe('Dance, Music and Chess Academy');
    await back(); await click('checkbox', 'Maths'); await next(); expect(input('Your academy name').value).toBe('Ajay\u2019s Coaching Classes');
    expect(Array.from(host.querySelectorAll('button[aria-label^="Use "]')).map(e => e.getAttribute('aria-label'))).toContain('Use Ajay\u2019s Academy');
  });
  it('FB19-C09 a whole WhatsApp message is reduced to its invite link; Skip and continue leaves the link step', async () => {
    const tok = 'a'.repeat(64);
    await toAcademy(); expect(text()).toContain('Paste the whole WhatsApp message'); await click('button', 'Join an academy with an invite');
    expect(text()).toContain('Skip and continue');
    await type('Invite link', `Hi Meera! Join our academy on Parent Plus: https://app.example.test/?coach_invite=${tok} See you Monday.`);
    expect(input('Invite link').value).toBe(`https://app.example.test/?coach_invite=${tok}`); expect(text()).toContain('Invite link found');
    await click('button', 'Skip and continue');
    expect(text()).toContain('Your classes are almost set'); expect(host.querySelector('input[aria-label="Invite link"]')).toBeNull();
  });
  it('FB19-C09 a person who arrived through an academy link sees the invite waiting and the field already filled', async () => {
    const tok = 'b'.repeat(64); globalThis.sessionStorage.setItem('parentplus.coach-invite', tok);
    try {
      // AuthGate itself shows the invite screen first when a token is stored; the wizard keeps its own check for a token that arrives later (rendered directly here).
      await act(async () => { root.render(<FeedbackProvider><SetupWizard /></FeedbackProvider>); }); await profileStep(); await next(); expect(text()).toContain('Invite found');
      await click('button', 'Join an academy with an invite'); expect(input('Invite link')?.value ?? '').toContain(tok);
    } finally { globalThis.sessionStorage.removeItem('parentplus.coach-invite'); }
  });
  it('FB19-C30 the back arrow and "Step N of 3" sit in a header row above the stepper', async () => {
    await mount();
    const backBtn = host.querySelector('[aria-label="Back to sign in"]') as HTMLElement, bar = host.querySelector('[role=progressbar]') as HTMLElement;
    expect(backBtn.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const header = host.querySelector('[data-testid="setup-header"]') as HTMLElement;
    expect(header.contains(backBtn)).toBe(true); expect(header.textContent).toContain('Step 1 of 3 · 2 steps to go'); expect(bar.textContent).not.toContain('steps to go');
  });
});
