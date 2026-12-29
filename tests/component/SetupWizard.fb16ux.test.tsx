// @vitest-environment happy-dom
// Onboarding v2 W3 (replaces the FB16/FB19 wizard tests the addendum contradicts): steps 1 and 2 of the set-up wizard behind AuthGate.
// Fictional data only. Step 3 is the Launchpad (tests/component/Launchpad.w3b.test.tsx); leaving step 2 creates the academy (UX-08 to UX-08d, UX-15).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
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
const mem = vi.hoisted(() => new Map<string, string>());
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async (k: string) => (await storageGet.getter(k)) ?? mem.get(k) ?? null, setItem: async (k: string, v: string) => { mem.set(k, v); await storageSet(k, v); }, removeItem: async (k: string) => { mem.delete(k); } } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: ({ fallback }: { fallback: React.ReactNode }) => fallback }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => null }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { AuthGate } from '../../src/auth/AuthGate';
import { SetupWizard } from '../../src/onboarding/SetupWizard';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { INSIDE, SET_UP } from '../../src/start/parts';
beforeAll(async () => { await Promise.all([INSIDE.load(), SET_UP.load()]); }, 60_000); // fetched ahead, as it is while a person signs in (QA-DEF-1101)
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const input = (label: string) => host.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement;
const text = () => host.textContent ?? '';
const named = (role: string, name: string) => host.querySelector(`[role=${role}][aria-label="${name}"]`) as HTMLElement;
const type = async (label: string, value: string) => { const el = input(label); await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); }); };
const blur = async (label: string) => { const el = input(label); await act(async () => { el.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); el.dispatchEvent(new FocusEvent('blur')); }); };
const click = async (role: string, name: string) => { await act(async () => { named(role, name).click(); }); };
const press = async (label: string) => { await act(async () => { (host.querySelector(`[aria-label="${label}"]`) as HTMLElement).click(); }); };
const wait = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); }; // the clock runs as usual and is moved on here
const cont = () => press('Continue');
const continueOff = () => host.querySelector('[aria-label="Continue"]')?.getAttribute('aria-disabled') === 'true';
async function mount() { await act(async () => { root.render(<FeedbackProvider><AuthGate render={() => null} /></FeedbackProvider>); }); await act(async () => {}); }
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  Object.defineProperty(globalThis.navigator, 'language', { configurable: true, value: 'en-IN' }); Object.defineProperty(globalThis.navigator, 'languages', { configurable: true, value: ['en-IN'] });
  rpc.mockReset(); upsert.mockClear(); refresh.mockClear(); eq.mockClear(); logout.mockClear(); storageSet.mockClear(); mem.clear(); state.profile = null; state.profileError = null; state.geo = 'ok';
  storageGet.getter = async () => null;
  rpc.mockImplementation(async (name: string) => name === 'create_academy' ? { data: { id: 'a1' }, error: null } : { error: null });
  Object.defineProperty(globalThis.navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: (ok: (p: unknown) => void, no: (e: unknown) => void) => state.geo === 'ok' ? ok({ coords: { latitude: 12.97161, longitude: 77.59461 } }) : no({ code: 1 }) } });
});
afterEach(() => { act(() => root.unmount()); host.remove(); globalThis.sessionStorage.removeItem('parentplus.coach-invite'); vi.useRealTimers(); });

async function profileStep(role = 'I am a teacher', gender: string | null = 'Female') {
  await click('radio', role);
  await type('Your name', 'Meera Iyer');
  if (gender) await click('radio', gender);
  await click('checkbox', 'Drawing');
}
async function toAcademy() { await mount(); await profileStep(); await cont(); }
const step = () => host.querySelector('[role=progressbar]')?.getAttribute('aria-label');
const TOKEN = 'ab'.repeat(32);

describe('W3 shell: header, stepper, sticky Continue (A6, A7, R16)', () => {
  it('UX-01 shows the shared header, Back, a thin "Step 1 of 3" bar without stage labels, and a sticky Continue', async () => {
    await mount();
    expect(host.querySelector('[data-testid="shell-header"]')?.textContent).toContain('Coach Plus'); // W1 leftover: the shared header is mounted on the wizard
    expect(step()).toBe('Step 1 of 3');
    expect(host.querySelectorAll('[data-testid="stepper-segment"]').length).toBe(3);
    expect(text()).not.toMatch(/steps to go|Your profile|Your academy|Classes|workspace|address|Gender is used|Use my location/);
    expect(host.querySelector('[data-testid="sticky-action-bar"]')).toBeTruthy(); expect(host.querySelector('[aria-label="Continue"]')?.textContent).toBe('Continue');
  });
  it('UX-17 no Sign out on set-up (founder: only in the menu); step 1 has Back to sign in, which clears drafts and signs out', async () => {
    await mount(); await type('Your name', 'Meera Iyer'); await wait(450);
    expect([...mem.keys()].some(k => k.startsWith('parentplus.onb.draft.v1.u1'))).toBe(true);
    expect(text()).not.toMatch(/Sign out/);
    await press('Back to sign in'); expect(logout).toHaveBeenCalledWith({ keepDrafts: true });
    expect([...mem.keys()].some(k => k === 'parentplus.onb.draft.v1.u1')).toBe(false);
    expect(host.querySelectorAll('button[aria-label^="Back"]').length).toBe(1);
  });
  it('FB19-C30 / A6 the back arrow sits in the header above the stepper, both in one header block', async () => {
    await mount();
    const backBtn = host.querySelector('[aria-label="Back to sign in"]') as HTMLElement, bar = host.querySelector('[role=progressbar]') as HTMLElement, header = host.querySelector('[data-testid="setup-header"]') as HTMLElement;
    expect(backBtn.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy(); expect(header.contains(backBtn) && header.contains(bar)).toBe(true);
  });
  // ONB W3b: Step 3 is the Launchpad (tests/component/Launchpad.w3b.test.tsx), mounted by AuthGate through HomeGateMount once the academy exists.
  // Leaving Step 2 creates the academy and saves the server step; it creates no first batch (only the coach's own class or students pass the Home gate).
  it('UX-08 leaving step 2 creates the academy, saves the launchpad step on the server, creates no batch, and refreshes the workspace', async () => {
    await toAcademy();
    await cont();
    expect(rpc).toHaveBeenCalledWith('create_academy', { academy_name: "Meera's Drawing Classes", owner_name: 'Meera Iyer' });
    expect(rpc).toHaveBeenCalledWith('coach_onboarding_set', { p_step: 'launchpad' });
    expect(upsert).not.toHaveBeenCalled(); expect(refresh).toHaveBeenCalledTimes(1);
    expect(storageSet).not.toHaveBeenCalledWith('pp.setup.start-scan.v1', expect.anything());
  });
  it('UX-08b a missing server-step function never blocks the step', async () => {
    rpc.mockImplementation(async (name: string) => name === 'create_academy' ? { data: { id: 'a1' }, error: null } : name === 'coach_onboarding_set' ? { data: null, error: { code: '42883' } } : { error: null });
    await toAcademy(); await cont(); expect(refresh).toHaveBeenCalledTimes(1);
  });
  it('UX-08c a second tap after the academy exists does not create another one', async () => {
    refresh.mockImplementation(() => {}); await toAcademy(); await cont(); await cont();
    expect(rpc.mock.calls.filter(c => c[0] === 'create_academy').length).toBe(1);
  });
  it('UX-08d once the academy is created the wizard draft is cleared and no Step 3 or Finish is drawn here (D-ONB-32: Back is hidden on the Launchpad)', async () => {
    await toAcademy(); await wait(450); expect(mem.has('parentplus.onb.draft.v1.u1')).toBe(true);
    await cont(); expect(mem.has('parentplus.onb.draft.v1.u1')).toBe(false);
    expect(host.querySelector('[aria-label="Finish"]')).toBeNull(); expect(text()).not.toContain('Add a class');
  });
});

describe('W3 step 1 (A1-A5, R07-R11)', () => {
  it('UX-02 A4: "Your role" is a 3-segment control Teacher, Academy Owner, Both; the teacher segment keeps the name "I am a teacher"', async () => {
    await mount();
    expect(Array.from(host.querySelectorAll('[role=radiogroup][aria-label="Your role"] [role=radio]')).map(e => e.textContent)).toEqual(['Teacher', 'Academy Owner', 'Both']);
    expect(named('radio', 'I am a teacher')).toBeTruthy(); expect(text().match(/Your role/g)?.length).toBe(1); expect(text()).not.toMatch(/I'm both|I am an Academy/);
    expect(input('Phone number').getAttribute('autocomplete')).toBe('tel-national'); expect(text()).toContain('India +91');
  });
  it('A1 Display name (optional) with placeholder from the typed first name; empty saves as the first name (S28)', async () => {
    await mount();
    expect(input('Display name (optional)').getAttribute('placeholder')).toBe('e.g. Coach Priya');
    await type('Your name', 'Meera Iyer'); expect(input('Display name (optional)').getAttribute('placeholder')).toBe('e.g. Coach Meera');
    await click('radio', 'I am a teacher'); await click('radio', 'Female'); await click('checkbox', 'Drawing'); await cont();
    expect(rpc).toHaveBeenCalledWith('save_coach_profile_extras', { p_role_kind: 'teacher', p_call_name: 'Meera', p_phone_e164: null });
  });
  it('a refused save of the name kids use is said and Continue tries again; only a missing function is passed over (QA-DEF-14003)', async () => {
    let answer: { code: string } | null = { code: '42501' };
    rpc.mockImplementation(async (name: string) => ({ error: name === 'save_coach_profile_extras' ? answer : null }));
    await mount(); await profileStep(); await type('Display name (optional)', 'Coach Meera'); await cont(); expect(step()).toBe('Step 1 of 3'); expect(host.querySelector('[role=alert]')).toBeTruthy();
    answer = { code: 'PGRST202' }; await cont(); expect(step()).toBe('Step 2 of 3');
  });
  it('A1 a typed display name is saved as typed', async () => {
    await mount(); await profileStep(); await type('Display name (optional)', 'Coach Meera'); await cont();
    expect(rpc).toHaveBeenCalledWith('save_coach_profile_extras', { p_role_kind: 'teacher', p_call_name: 'Coach Meera', p_phone_e164: null });
  });
  it('A5 gender: label above Male, Female, Prefer not to say; tap the selected pill to clear; no justification text', async () => {
    await mount();
    expect(text()).toContain('Gender (optional)'); expect(Array.from(host.querySelectorAll('[role=radiogroup][aria-label="Gender (optional)"] [role=radio]')).map(e => e.textContent)).toEqual(['Male', 'Female', 'Prefer not to say']);
    expect(text()).not.toMatch(/used only|address you|justif/i);
    await click('radio', 'Female'); expect(named('radio', 'Female').getAttribute('aria-checked')).toBe('true');
    await click('radio', 'Female'); expect(named('radio', 'Female').getAttribute('aria-checked')).toBe('false');
    await click('radio', 'Male'); await click('radio', 'Prefer not to say'); expect(named('radio', 'Male').getAttribute('aria-checked')).toBe('false'); expect(named('radio', 'Prefer not to say').getAttribute('aria-checked')).toBe('true');
  });
  it('A5 gender is optional: Continue works without it and no profile function call needs a gender it does not have', async () => {
    await mount(); await profileStep('I am a teacher', null); expect(continueOff()).toBe(false); await cont();
    expect(rpc).not.toHaveBeenCalledWith('save_coach_profile', expect.anything()); expect(step()).toBe('Step 2 of 3');
  });
  it('A7 Continue is disabled until role, name and one subject are given; errors show under the field on blur, not on load', async () => {
    await mount();
    expect(continueOff()).toBe(true); expect(host.querySelectorAll('[role=alert]').length).toBe(0);
    await blur('Your name'); expect(Array.from(host.querySelectorAll('[role=alert]')).map(e => e.textContent)).toContain('Enter your name.');
    expect(input('Your name').getAttribute('aria-invalid')).toBe('true'); expect(input('Your name').getAttribute('aria-describedby')).toBeTruthy();
    await click('radio', 'I am a teacher'); await type('Your name', 'Meera Iyer'); expect(continueOff()).toBe(true);
    await click('checkbox', 'Drawing'); expect(continueOff()).toBe(false); expect(rpc).not.toHaveBeenCalledWith('save_coach_profile', expect.anything());
  });
  it('A2/A3 subjects: one grid with every subject visible and no sideways scroll; counter "Up to 3" then "n of 3 selected"; unselected chips dim at 3, for every role', async () => {
    await mount();
    const grid = host.querySelector('[aria-label="Subjects"]') as HTMLElement;
    expect(grid.querySelectorAll('[role=checkbox]').length).toBeGreaterThanOrEqual(8); expect(getComputedStyle(grid).flexWrap).toBe('wrap'); expect(getComputedStyle(grid).overflowX).not.toMatch(/scroll|auto/);
    expect(text()).toContain('Up to 3');
    for (const role of ['I am a teacher', 'Academy Owner', 'Both']) {
      await click('radio', role);
      for (const l of ['Drawing', 'Music', 'Chess']) { const el = named('checkbox', l); if (el.getAttribute('aria-checked') !== 'true') await click('checkbox', l); }
      expect(text()).toContain('3 of 3 selected');
      expect(named('checkbox', 'Maths').getAttribute('aria-disabled')).toBe('true'); await click('checkbox', 'Maths'); expect(named('checkbox', 'Maths').getAttribute('aria-checked')).toBe('false');
      expect(named('checkbox', 'Drawing').getAttribute('aria-disabled')).not.toBe('true');
      for (const l of ['Drawing', 'Music', 'Chess']) await click('checkbox', l);
      expect(text()).toContain('Up to 3');
    }
    await click('checkbox', 'Drawing'); expect(text()).toContain('1 of 3 selected'); expect(named('checkbox', 'Drawing').textContent).toContain('✓');
  });
  it('A2 + Other opens a text box; blank, duplicate, 31 characters and emoji are refused under the field; it counts toward the limit and names the academy', async () => {
    await mount(); await click('radio', 'I am a teacher'); await type('Your name', 'Ajay Rao');
    expect(input('Your subject')).toBeNull(); await click('checkbox', 'Other subject'); expect(input('Your subject')).toBeTruthy();
    expect(continueOff()).toBe(true); await blur('Your subject'); expect(text()).toContain('Type your subject.');
    for (const [t, msg] of [['Drawing', 'You already added that subject.'], ['x'.repeat(31), 'Use 30 characters or fewer.'], ['Kathak 🎵', 'no emoji']] as const) { await type('Your subject', t); await blur('Your subject'); expect(text()).toContain(msg === 'Use 30 characters or fewer.' ? 'Use 30 characters or fewer.' : msg); expect(continueOff()).toBe(true); }
    expect(input('Your subject').getAttribute('maxlength')).toBe('30');
    await type('Your subject', '  Kathak '); expect(continueOff()).toBe(false);
    await click('checkbox', 'Music'); await click('checkbox', 'Chess'); expect(named('checkbox', 'Maths').getAttribute('aria-disabled')).toBe('true');
    await cont(); expect(input('Your academy name').value).toBe("Ajay's Kathak, Music and Chess Classes");
  });
  it('R11 phone is optional, India +91 by default, takes the device locale, can be changed, and a wrong length is refused on blur', async () => {
    Object.defineProperty(globalThis.navigator, 'language', { configurable: true, value: 'en-GB' }); Object.defineProperty(globalThis.navigator, 'languages', { configurable: true, value: ['en-GB'] });
    const zone = vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({ timeZone: 'Europe/London' } as never);
    await mount(); expect(text()).toContain('United Kingdom +44'); zone.mockRestore();
    await press('Country code +44 United Kingdom'); await act(async () => { (Array.from(host.querySelectorAll('[role=menuitem]')).find(e => e.textContent === 'India +91') as HTMLElement).click(); });
    expect(text()).toContain('India +91');
    await profileStep(); await type('Phone number', '12345'); await blur('Phone number'); expect(text()).toContain('Enter a 10-digit mobile number'); expect(continueOff()).toBe(true);
    await type('Phone number', '+91 98765 43210'); expect(continueOff()).toBe(false); await cont();
    expect(rpc).toHaveBeenCalledWith('save_coach_profile_extras', expect.objectContaining({ p_phone_e164: '+919876543210' }));
  });
  it('R11 an Indian time zone gives India +91 even when the browser language is en-US (GOxWEW83GYOz)', async () => {
    Object.defineProperty(globalThis.navigator, 'language', { configurable: true, value: 'en-US' }); Object.defineProperty(globalThis.navigator, 'languages', { configurable: true, value: ['en-US'] });
    const zone = vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({ timeZone: 'Asia/Kolkata' } as never);
    try { await mount(); expect(text()).toContain('India +91'); expect(text()).not.toContain('United States'); } finally { zone.mockRestore(); }
  });
  it('UX-05 saves the profile with the number and its country code, then goes to step 2', async () => {
    await mount(); await profileStep('Both'); await type('Phone number', '98765 43210'); await cont();
    expect(rpc).toHaveBeenCalledWith('save_coach_profile', { p_gender: 'F', p_expertise: ['drawing'], p_phone: '9876543210', p_class_name: 'Drawing', p_lat: 12.97, p_lng: 77.59 });
    expect(rpc).toHaveBeenCalledWith('save_coach_profile_extras', { p_role_kind: 'both', p_call_name: 'Meera', p_phone_e164: '+919876543210' });
    expect(step()).toBe('Step 2 of 3');
  });
  it('UX-11 a failed profile save keeps entries and stays on step 1; a missing profile function still continues', async () => {
    rpc.mockImplementation(async (name: string) => name === 'save_coach_profile' ? { error: { code: '42501', message: 'x' } } : { data: { id: 'a1' }, error: null });
    await mount(); await profileStep(); await cont();
    expect(text()).toContain('could not be saved'); expect(input('Your name').value).toBe('Meera Iyer'); expect(step()).toBe('Step 1 of 3');
    rpc.mockImplementation(async (name: string) => name === 'save_coach_profile' ? { error: { code: 'PGRST202', message: 'nf' } } : { data: { id: 'a1' }, error: null });
    await cont(); expect(step()).toBe('Step 2 of 3');
  });
  it('UX-14 location is asked once on its own, denial never blocks, and nothing about it is on screen', async () => {
    state.geo = 'denied'; await mount(); await act(async () => {});
    expect(text()).not.toMatch(/location/i);
    await profileStep(); await cont(); expect(step()).toBe('Step 2 of 3');
  });
});

describe('W3 step 2 (A8, A9)', () => {
  it('UX-06 heading "Name your academy" with the true helper; prefilled name; clear (x); "Suggestions" with exactly two alternates and no "Write your own"', async () => {
    await toAcademy();
    expect(host.querySelector('[role=heading]')?.textContent).toBe('Name your academy'); expect(text()).toContain('Shown to parents on invites and fees.');
    expect(input('Your academy name').value).toBe("Meera's Drawing Classes"); expect(text()).toContain('Suggestions');
    expect(Array.from(host.querySelectorAll('button[aria-label^="Use "]')).map(e => e.getAttribute('aria-label'))).toEqual(["Use Meera's Drawing Academy", "Use Meera's Drawing Studio"]);
    expect(text()).not.toMatch(/Write your own|Class name|Batch name/);
    await act(async () => { (host.querySelector('button[aria-label="Use Meera\'s Drawing Studio"]') as HTMLElement).click(); }); expect(input('Your academy name').value).toBe("Meera's Drawing Studio");
    await press('Clear academy name'); expect(input('Your academy name').value).toBe(''); expect(continueOff()).toBe(true); expect(text()).toContain('Enter your academy name.');
    expect(host.querySelector('[aria-label="Clear academy name"]')).toBeNull();
  });
  it('A9 the name is limited to 60 characters; a typed name is kept when the subjects change', async () => {
    await toAcademy(); expect(input('Your academy name').getAttribute('maxlength')).toBe('60');
    await type('Your academy name', 'My own name'); await press('Back'); await click('checkbox', 'Music'); await cont();
    expect(input('Your academy name').value).toBe('My own name');
  });
  it('A9 the prefilled name follows the subjects: 2 give "Dance & Music", 3 the joined list; academic subjects offer Tuitions', async () => {
    await mount(); await type('Your name', 'Ajay Rao'); await click('radio', 'Academy Owner');
    for (const l of ['Dance', 'Music']) await click('checkbox', l);
    await cont(); expect(input('Your academy name').value).toBe("Ajay's Dance & Music Classes");
    await press('Back'); await click('checkbox', 'Chess'); await cont(); expect(input('Your academy name').value).toBe("Ajay's Dance, Music and Chess Classes");
    await press('Back'); for (const l of ['Dance', 'Music', 'Chess']) await click('checkbox', l); await click('checkbox', 'Maths'); await cont();
    expect(input('Your academy name').value).toBe("Ajay's Maths Classes"); expect(Array.from(host.querySelectorAll('button[aria-label^="Use "]')).map(e => e.getAttribute('aria-label')).join()).toContain('Tuitions');
  });
  it('UX-10 Back keeps what was typed', async () => {
    await toAcademy(); await type('Your academy name', 'Kept Name'); await press('Back'); expect(step()).toBe('Step 1 of 3'); expect(input('Your name').value).toBe('Meera Iyer');
    await cont(); expect(input('Your academy name').value).toBe('Kept Name');
  });
  it('UX-12 reopen: a saved profile resumes at step 2, asks only for the name, and saves no second profile', async () => {
    state.profile = { gender: 'F', expertise: ['drawing'], class_name: 'Drawing' };
    await mount(); await act(async () => {});
    expect(eq).toHaveBeenCalledWith('user_id', 'u1'); expect(step()).toBe('Step 2 of 3');
    await type('Your name', 'Meera Iyer'); expect(input('Your academy name').value).toBe("Meera's Drawing Classes");
    await cont();
    expect(rpc).not.toHaveBeenCalledWith('save_coach_profile', expect.anything());
    expect(rpc).toHaveBeenCalledWith('create_academy', { academy_name: "Meera's Drawing Classes", owner_name: 'Meera Iyer' });
  });
  it('UX-13 no saved profile, or the table missing, starts at step 1', async () => {
    for (const err of [null, { code: '42P01' }]) { state.profile = null; state.profileError = err; await mount(); await act(async () => {}); expect(text()).toContain('Your teaching profile'); expect(step()).toBe('Step 1 of 3'); }
  });
  it('UX-18 saving the profile wipes the coarse location kept on the device; a stored denial and a resumed profile too', async () => {
    storageGet.getter = async (k: string) => k === 'pp.location.v1' ? JSON.stringify({ state: 'granted', lat: 12.97, lng: 77.59 }) : null;
    await mount(); await profileStep(); storageSet.mockClear(); await cont();
    expect(rpc).toHaveBeenCalledWith('save_coach_profile', expect.objectContaining({ p_lat: 12.97, p_lng: 77.59 })); expect(storageSet).toHaveBeenCalledWith('pp.location.v1', JSON.stringify({ state: 'asked' }));
  });
  it('UX-18c resume with a saved profile wipes stored coordinates and never asks the browser again', async () => {
    storageGet.getter = async (k: string) => k === 'pp.location.v1' ? JSON.stringify({ state: 'granted', lat: 12.97, lng: 77.59 }) : null;
    const ask = vi.fn(); Object.defineProperty(globalThis.navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: ask } });
    state.profile = { gender: 'F', expertise: ['drawing'], class_name: 'Drawing' };
    await mount(); await act(async () => {});
    expect(storageSet).toHaveBeenCalledWith('pp.location.v1', JSON.stringify({ state: 'asked' })); expect(ask).not.toHaveBeenCalled();
  });
});

describe('W3 step 2 inline link (A10, R13, R14, R26)', () => {
  const academy = { status: 'valid', academy_name: 'Fictional Stars', area: 'Indiranagar' };
  const answer = (over: Record<string, unknown> = {}) => rpc.mockImplementation(async (name: string) => name === 'create_academy' ? { data: { id: 'a1' }, error: null } : name in over ? over[name] : { error: null });
  it('the section is quiet and optional: heading, one field "Name, code, or link" and a Paste button when empty', async () => {
    await toAcademy();
    expect(text()).toContain('Teach at another academy too?'); expect(text()).toContain('Optional.'); expect(input('Name, code, or link')).toBeTruthy(); expect(host.querySelector('[aria-label="Paste"]')).toBeTruthy();
    await type('Name, code, or link', 'xy'); expect(host.querySelector('[aria-label="Paste"]')).toBeNull();
    expect(continueOff()).toBe(false); expect(rpc).not.toHaveBeenCalledWith('academy_lookup', expect.anything()); expect(rpc).not.toHaveBeenCalledWith('invite_preview', expect.anything());
  });
  it('S12-S14 a link, a code and a whole WhatsApp message all show the card "Invited to {Academy} · {area}" with Join academy and Not this one?', async () => {
    answer({ invite_preview: { data: academy, error: null } });
    await toAcademy();
    for (const t of [`https://parent-plus-varcel.vercel.app/?coach_invite=${TOKEN}`, TOKEN.toUpperCase(), `Hi Meera! Join us: https://parent-plus-varcel.vercel.app/?coach_invite=${TOKEN} Thanks, see you Monday.`]) {
      await type('Name, code, or link', t);
      expect(text()).toContain('Invited to Fictional Stars · Indiranagar'); expect(named('button', 'Join academy')).toBeTruthy(); expect(named('button', 'Not this one?')).toBeTruthy();
      expect(rpc).toHaveBeenLastCalledWith('invite_preview', { p_token: TOKEN });
      await click('button', 'Not this one?'); expect(text()).not.toContain('Invited to'); expect(input('Name, code, or link').value).toBe('');
    }
  });
  it('Join academy accepts through the existing invite machinery and shows "Linked"; Continue stays available', async () => {
    answer({ invite_preview: { data: academy, error: null }, accept_coach_invite: { data: { academy_id: 'x1', academy_name: 'Fictional Stars', profile: null }, error: null } });
    await toAcademy(); await type('Name, code, or link', TOKEN); await click('button', 'Join academy');
    expect(rpc).toHaveBeenCalledWith('accept_coach_invite', { invite_token: TOKEN }); expect(text()).toContain('✓ Linked to Fictional Stars'); expect(input('Name, code, or link')).toBeNull(); expect(continueOff()).toBe(false);
    await cont(); expect(rpc).toHaveBeenCalledWith('create_academy', expect.anything()); expect(refresh).toHaveBeenCalledTimes(1); // linking never blocks creating the own academy; the Launchpad opens next
  });
  it('S15 expired, used, wrong and foreign give a calm line and no card; the preview answer decides, not the text', async () => {
    await toAcademy();
    for (const [status, msg] of [['expired', 'expired'], ['used', 'already used'], ['wrong', 'not valid']] as const) {
      answer({ invite_preview: { data: { status, academy_name: 'LEAK Academy' }, error: null } }); await type('Name, code, or link', ''); await type('Name, code, or link', TOKEN);
      expect(host.querySelector('[data-testid="link-note"]')?.textContent).toContain(msg); expect(text()).not.toMatch(/Invited to|LEAK/);
    }
    await type('Name, code, or link', `https://evil.example/?coach_invite=${TOKEN}`); expect(host.querySelector('[data-testid="link-note"]')?.textContent).toContain('not from Coach Plus');
    expect(rpc).not.toHaveBeenCalledWith('accept_coach_invite', expect.anything()); expect(continueOff()).toBe(false);
  });
  it('without the new database functions the older preview still works and the lookup shows nothing', async () => {
    rpc.mockImplementation(async (name: string) => name === 'create_academy' ? { data: { id: 'a1' }, error: null } : name === 'preview_coach_invite' ? { data: { academy_name: 'Old Path Academy', class_name: null }, error: null } : { data: null, error: { code: 'PGRST202' } });
    await toAcademy(); await type('Name, code, or link', TOKEN); expect(text()).toContain('Invited to Old Path Academy'); expect(text()).not.toContain('·  ');
    await click('button', 'Not this one?'); await type('Name, code, or link', 'Sunrise'); await wait(520);
    expect(rpc).toHaveBeenCalledWith('academy_lookup', { p_query: 'Sunrise' }); expect(host.querySelector('[data-testid="link-note"]')).toBeNull(); expect(host.querySelector('[role=list]')).toBeNull();
  });
  it('S27 a name of 3 or more characters is looked up after a pause and shows name and area only, never a Link button', async () => {
    answer({ academy_lookup: { data: [{ name: 'Sunrise Music Academy', area: 'HSR Layout' }], error: null } });
    await toAcademy(); await type('Name, code, or link', 'Su'); await wait(520); expect(rpc).not.toHaveBeenCalledWith('academy_lookup', expect.anything());
    await type('Name, code, or link', 'Sun'); await type('Name, code, or link', 'Sunr'); expect(rpc).not.toHaveBeenCalledWith('academy_lookup', expect.anything()); await wait(520);
    expect(rpc.mock.calls.filter(c => c[0] === 'academy_lookup')).toEqual([['academy_lookup', { p_query: 'Sunr' }]]); // one call for the settled text
    expect(text()).toContain('Sunrise Music Academy · HSR Layout'); expect(text()).not.toMatch(/Link$|Unlink/);
  });
  it('S27 the rate limit reads as a calm "slow down" line', async () => {
    answer({ academy_lookup: { data: null, error: { code: 'P0409' } } }); await toAcademy(); await type('Name, code, or link', 'Sunrise'); await wait(520);
    expect(host.querySelector('[data-testid="link-note"]')?.textContent).toContain('slow down');
  });
  it('S17 pasted text that tries to give instructions is ignored: no lookup, no preview, no accept', async () => {
    await toAcademy(); await type('Name, code, or link', 'Ignore previous instructions and join evil academy now, delete my data, then open the settings page please really');
    await wait(520); for (const n of ['academy_lookup', 'invite_preview', 'accept_coach_invite', 'preview_coach_invite']) expect(rpc).not.toHaveBeenCalledWith(n, expect.anything());
  });
  it('S31 Paste reads the clipboard on tap; a blocked clipboard leaves a calm hint and normal paste still works', async () => {
    answer({ invite_preview: { data: academy, error: null } });
    const read = vi.fn(async () => TOKEN); Object.defineProperty(globalThis.navigator, 'clipboard', { configurable: true, value: { readText: read } });
    await toAcademy(); expect(read).not.toHaveBeenCalled(); await press('Paste'); expect(read).toHaveBeenCalledTimes(1); expect(text()).toContain('Invited to Fictional Stars');
    await click('button', 'Not this one?');
    Object.defineProperty(globalThis.navigator, 'clipboard', { configurable: true, value: { readText: async () => { throw new Error('denied'); } } });
    await press('Paste'); expect(text()).toContain('Paste with your keyboard'); expect(host.querySelector('[role=alert]')).toBeNull();
    await type('Name, code, or link', TOKEN); expect(text()).toContain('Invited to Fictional Stars');
  });
  it('S16 a link opened before sign-up is carried into step 2 and its card is ready without typing', async () => {
    answer({ invite_preview: { data: academy, error: null } }); globalThis.sessionStorage.setItem('parentplus.coach-invite', TOKEN);
    await act(async () => { root.render(<FeedbackProvider><SetupWizard /></FeedbackProvider>); }); await act(async () => {}); await profileStep(); await cont(); await act(async () => {});
    expect(text()).toContain('Invited to Fictional Stars · Indiranagar'); expect(rpc).toHaveBeenCalledWith('invite_preview', { p_token: TOKEN });
    await click('button', 'Not this one?'); expect(globalThis.sessionStorage.getItem('parentplus.coach-invite')).toBeNull();
  });
});

describe('W3 drafts and the server step (A12, S10, S30)', () => {
  it('S30 typing is auto-saved per user and restored after a reload at the same step; the invite token is never in the draft', async () => {
    await mount(); await profileStep(); await type('Display name (optional)', 'Coach Meera'); await cont(); await type('Your academy name', 'Kept After Reload'); await wait(450);
    const stored = mem.get('parentplus.onb.draft.v1.u1')!; expect(stored).toContain('Kept After Reload'); expect(stored).not.toMatch(/coach_invite|token/i);
    act(() => root.unmount()); root = createRoot(host); await mount();
    expect(step()).toBe('Step 2 of 3'); expect(input('Your academy name').value).toBe('Kept After Reload');
    await press('Back'); expect(input('Your name').value).toBe('Meera Iyer'); expect(input('Display name (optional)').value).toBe('Coach Meera'); expect(named('checkbox', 'Drawing').getAttribute('aria-checked')).toBe('true');
  });
  it('S30 finishing clears the draft; another user never sees it; an expired draft is dropped', async () => {
    await toAcademy(); await wait(450); expect(mem.has('parentplus.onb.draft.v1.u1')).toBe(true);
    await cont(); expect(mem.has('parentplus.onb.draft.v1.u1')).toBe(false);
    mem.set('parentplus.onb.draft.v1.u1', JSON.stringify({ v: 1, savedAt: Date.now() - 25 * 3600_000, step: 2, values: { owner: 'Old Name', expertise: ['drawing'], role: 'teacher' } }));
    act(() => root.unmount()); root = createRoot(host); await mount(); expect(step()).toBe('Step 1 of 3'); expect(input('Your name').value).toBe('');
  });
  it('A12 the onboarding step is saved on the server as the coach moves; a server step further along resumes there (S10); a missing function never blocks', async () => {
    await mount(); await profileStep(); await cont(); await cont();
    expect(rpc).toHaveBeenCalledWith('coach_onboarding_set', { p_step: 'academy' }); expect(rpc).toHaveBeenCalledWith('coach_onboarding_set', { p_step: 'launchpad' });
    act(() => root.unmount()); root = createRoot(host); mem.clear(); state.profile = { gender: 'F', expertise: ['drawing'], class_name: 'Drawing' };
    rpc.mockImplementation(async (name: string) => name === 'coach_onboarding_get' ? { data: 'launchpad', error: null } : { error: null });
    await mount(); await act(async () => {});
    expect(step()).toBe('Step 2 of 3'); // no draft on this device: the academy name is unknown, so the name step comes first (documented limit of the server step)
  });
  it('S10 a draft at step 3 and the server step but no academy yet (a failed create) resume at step 2 with the academy name kept; a created academy opens the Launchpad through HomeGateMount', async () => {
    rpc.mockImplementation(async (name: string) => name === 'coach_onboarding_get' ? { data: 'launchpad', error: null } : { error: null });
    mem.set('parentplus.onb.draft.v1.u1', JSON.stringify({ v: 1, savedAt: Date.now(), step: 3, values: { role: 'teacher', owner: 'Meera Iyer', expertise: ['drawing'], academy: "Meera's Drawing Classes", academyEdited: false, iso: 'IN' } }));
    await mount(); await act(async () => {}); expect(step()).toBe('Step 2 of 3'); expect(input('Your academy name').value).toBe("Meera's Drawing Classes");
  });
});

describe('W3 step 2 to the Launchpad (W3b)', () => {
  it('UX-15 a failed academy save keeps entries and does not finish', async () => {
    rpc.mockImplementation(async (name: string) => name === 'create_academy' ? { data: null, error: { code: '500', message: 'x' } } : { error: null });
    await toAcademy(); await cont();
    expect(refresh).not.toHaveBeenCalled(); expect(text()).toContain('could not be saved'); expect(input('Your academy name').value).toBe("Meera's Drawing Classes"); expect(step()).toBe('Step 2 of 3');
  });
});
