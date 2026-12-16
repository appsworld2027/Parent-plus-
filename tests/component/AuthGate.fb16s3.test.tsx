// @vitest-environment happy-dom
// FB16 S3 PR 2 (CP-A5, CP-B1, CP-A2): lean profile form on the first-run setup screen.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ session: { user: { id: 'u1' } } as null | { user: { id: string } }, geo: 'ok' as 'ok' | 'denied', profile: null as null | { gender: string; expertise: string[]; class_name: string | null }, profileError: null as null | { code: string } }));
const rpc = vi.hoisted(() => vi.fn());
const upsert = vi.hoisted(() => vi.fn(async () => ({ error: null })));
const refresh = vi.hoisted(() => vi.fn());
const eq = vi.hoisted(() => vi.fn());
vi.mock('../../src/auth/client', () => ({
  get supabase() { return { rpc, from: (table: string) => table === 'coach_profile' ? { select: () => ({ eq: (col: string, val: string) => { eq(col, val); return { maybeSingle: async () => ({ data: state.profile, error: state.profileError }) }; } }) } : ({ upsert }), auth: { signOut: async () => ({ error: null }) } }; },
  authRedirect: () => 'https://example.test/',
}));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: 'coach', session: state.session, loading: false, academyLoading: false, recovery: false, error: '', dismissError: () => {}, finishRecovery: () => {}, refreshAcademy: refresh, logout: async () => null, reload: () => {}, academy: null }),
  safeAuthFailure: (_c: string, m: string) => m, SESSION_ENDED: 'ended', LINK_UNUSABLE: 'unusable',
}));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: ({ fallback }: { fallback: React.ReactNode }) => fallback }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => null }));
vi.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
import { AuthGate } from '../../src/auth/AuthGate';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const input = (label: string) => host.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement;
const type = async (label: string, value: string) => { const el = input(label); await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); }); };
const byText = (role: string, t: string) => Array.from(host.querySelectorAll(`[role=${role}]`)).find(e => e.textContent === t) as HTMLElement;
const click = async (role: string, t: string) => { await act(async () => { byText(role, t).click(); }); };
async function mount() { await act(async () => { root.render(<FeedbackProvider><AuthGate render={() => null} /></FeedbackProvider>); }); }
beforeEach(() => {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  rpc.mockReset(); upsert.mockClear(); refresh.mockClear(); eq.mockClear(); state.profile = null; state.profileError = null;
  rpc.mockImplementation(async (name: string) => name === 'create_academy' ? { data: { id: 'a1' }, error: null } : { error: null });
  Object.defineProperty(globalThis.navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: (ok: (p: unknown) => void, no: (e: unknown) => void) => state.geo === 'ok' ? ok({ coords: { latitude: 12.97161, longitude: 77.59461 } }) : no({ code: 1 }) } });
});
afterEach(() => { act(() => root.unmount()); host.remove(); });

async function fillValid() {
  await type('Your name', 'Meera Iyer');
  await click('radio', 'F');
  await click('checkbox', 'Drawing');
}

describe('FB16-S3 profile form (PR 2)', () => {
  it('S3-01 shows gender M and F only, with what gender is used for', async () => {
    await mount();
    expect(Array.from(host.querySelectorAll('[role=radio]')).map(e => e.textContent)).toEqual(['M', 'F']);
    expect(host.textContent).toContain('Gender is used only to address you correctly');
  });
  it('S3-01 refuses save without gender and sends nothing', async () => {
    await mount();
    await type('Your name', 'Meera Iyer'); await click('checkbox', 'Drawing');
    await click('button', 'Create my workspace');
    expect(rpc).not.toHaveBeenCalled();
    expect(host.textContent).toContain('Choose M or F.');
  });
  it('S3-02 offers pack labels as multi-select and needs one', async () => {
    await mount();
    expect(byText('checkbox', 'Gymnastics')).toBeTruthy();
    expect(byText('checkbox', 'Your classes')).toBeUndefined();
    await type('Your name', 'Meera Iyer'); await click('radio', 'F');
    await click('button', 'Create my workspace');
    expect(host.textContent).toContain('Choose at least one area of expertise.');
  });
  it('S3-05 never shows time zone or currency', async () => {
    await mount(); await fillValid();
    expect(host.textContent).not.toMatch(/INR|Asia\/Kolkata|time zone|currency/i);
  });
  it('S3-06 suggests business, class and batch names and keeps them editable', async () => {
    await mount(); await fillValid();
    expect(input('Academy name').value).toBe("Meera's Drawing classes");
    expect(input('Class name').value).toBe('Drawing');
    expect(input('Batch name').value).toBe('Drawing batch');
    await type('Batch name', 'Saturday Little Strokes');
    await click('checkbox', 'Music');
    expect(input('Batch name').value).toBe('Saturday Little Strokes');
  });
  it('S3-04 asks before using location; denied never blocks the save', async () => {
    state.geo = 'denied';
    await mount(); await fillValid();
    expect(host.textContent).toContain('Only if you tap');
    await click('button', 'Use my location');
    expect(host.textContent).toContain('Location is off. You can continue without it.');
    await click('button', 'Create my workspace');
    expect(rpc).toHaveBeenCalledWith('create_academy', { academy_name: "Meera's Drawing classes", owner_name: 'Meera Iyer' });
    expect(refresh).toHaveBeenCalled();
  });
  it('saves the profile (rounded location when allowed) and the first batch, then opens the workspace', async () => {
    state.geo = 'ok';
    await mount(); await fillValid();
    await click('button', 'Use my location');
    await click('button', 'Create my workspace');
    expect(rpc).toHaveBeenCalledWith('save_coach_profile', { p_gender: 'F', p_expertise: ['drawing'], p_phone: null, p_class_name: 'Drawing', p_lat: 12.97, p_lng: 77.59 });
    expect(upsert).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(1);
  });
  it('S3-09 a failed profile save keeps entries and does not open the workspace', async () => {
    rpc.mockImplementation(async (name: string) => name === 'save_coach_profile' ? { error: { code: '42501', message: 'x' } } : { data: { id: 'a1' }, error: null });
    await mount(); await fillValid();
    await click('button', 'Create my workspace');
    expect(refresh).not.toHaveBeenCalled();
    expect(host.textContent).toContain('could not be saved');
    expect(input('Your name').value).toBe('Meera Iyer');
  });
  it('a database without the profile function yet still completes setup', async () => {
    rpc.mockImplementation(async (name: string) => name === 'save_coach_profile' ? { error: { code: 'PGRST202', message: 'not found' } } : { data: { id: 'a1' }, error: null });
    await mount(); await fillValid();
    await click('button', 'Create my workspace');
    expect(refresh).toHaveBeenCalledTimes(1);
  });
  it('S3-09 labels every field', async () => {
    await mount();
    for (const l of ['Your name', 'Phone (optional)', 'Academy name', 'Class name', 'Batch name']) expect(input(l)).toBeTruthy();
  });
  it('S3-07 reopens at the workspace step when the profile is already saved: no profile questions, no second profile save', async () => {
    state.profile = { gender: 'F', expertise: ['drawing'], class_name: 'Drawing' };
    await mount(); await act(async () => {});
    expect(host.querySelectorAll('[role=radio]')).toHaveLength(0);
    expect(host.querySelectorAll('[role=checkbox]')).toHaveLength(0);
    expect(eq).toHaveBeenCalledWith('user_id', 'u1'); // QA P216: read only the caller's own row
    expect(host.textContent).toContain('Your profile is saved. One more step');
    await type('Your name', 'Meera Iyer');
    expect(input('Academy name').value).toBe("Meera's Drawing classes");
    await click('button', 'Create my workspace');
    expect(rpc).toHaveBeenCalledWith('create_academy', { academy_name: "Meera's Drawing classes", owner_name: 'Meera Iyer' });
    expect(rpc).not.toHaveBeenCalledWith('save_coach_profile', expect.anything());
    expect(refresh).toHaveBeenCalledTimes(1);
  });
  it('S3-07 with no saved profile (or the table not there yet) the full form shows', async () => {
    for (const err of [null, { code: '42P01' }]) {
      state.profile = null; state.profileError = err;
      await mount(); await act(async () => {});
      expect(Array.from(host.querySelectorAll('[role=radio]')).map(e => e.textContent)).toEqual(['M', 'F']);
    }
  });
  it('S3-07 the profile is saved before the workspace, so a failed workspace save does not lose it', async () => {
    rpc.mockImplementation(async (name: string) => name === 'create_academy' ? { data: null, error: { code: '500', message: 'x' } } : { error: null });
    await mount(); await fillValid();
    await click('button', 'Create my workspace');
    const order = rpc.mock.calls.map(c => c[0]);
    expect(order).toEqual(['save_coach_profile', 'create_academy']);
    expect(refresh).not.toHaveBeenCalled();
  });
});
