// @vitest-environment happy-dom
// The coach leaves while something is being read (P125, 25 Dec 2026): on the screens themselves. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
const h = vi.hoisted(() => ({ drafts: (() => undefined) as (v: boolean) => void, logout: vi.fn(async () => null), pick: (() => undefined) as (v: unknown) => void, read: vi.fn(async () => ({ problem: 'empty' })), photo: vi.fn(async () => ['Asha']), known: (() => undefined) as (v: string[]) => void, page: [] as string[] }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ logout: h.logout, session: { user: { id: 'u1' } }, academy: { id: 'a1', role: 'owner', timezone: 'Asia/Kolkata' } }) }));
vi.mock('../../src/v6/growth/settingsSignOut', () => ({ askedAs: async () => 'drafts', hasUnsentDrafts: () => new Promise<boolean>(done => { h.drafts = done; }) }));
vi.mock('expo-image-picker', () => ({ launchImageLibraryAsync: () => new Promise(done => { h.pick = done; }) }));
vi.mock('../../src/v6/week/service', async real => ({ ...await real<object>(), seePhoto: h.read }));
vi.mock('../../src/v6/students/service', async real => ({ ...await real<object>(), namesInPhoto: h.photo }));
vi.mock('../../src/v6/students/usePeople', () => ({ usePeople: () => ({ people: { roster: { students: [], batches: [], enrolments: [] } }, failed: false, reload: () => {}, academy: 'a1', userId: 'u1', role: { role: 'owner' }, timezone: 'Asia/Kolkata' }) }));
vi.mock('../../src/coachpage/service', async real => ({ ...await real<object>(), loadChildNames: () => new Promise<string[]>(done => { h.known = done; }), savePage: async () => { h.page.push('save'); }, publishPage: async () => { h.page.push('publish'); } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { InvitedFlow } from '../../src/v6/invited/InvitedFlow';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { useStill } from '../../src/ui/v6/still';
import { Settings } from '../../src/v6/growth/Settings';
import { ScheduleScreen } from '../../src/v6/week/ScheduleScreen';
import { AddStudentsScreen } from '../../src/v6/students/AddStudentsScreen';
import { Correct } from '../../src/v6/identity/Correct';
import { ShellContext } from '../../src/v6/shell/context';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root;
const settle = async () => { for (let i = 0; i < 14; i++) await act(async () => { await Promise.resolve(); }); };
const draw = async (node: React.ReactNode) => { await act(async () => { root.render(<FeedbackProvider>{node}</FeedbackProvider>); }); await settle(); };
const tap = async (name: string) => { const b = Array.from(host.querySelectorAll('[role=button],[role=tab],[role=radio]')).find(e => e.getAttribute('aria-label') === name || e.textContent === name) as HTMLElement | undefined; expect(b, name).toBeTruthy(); await act(async () => { b!.click(); }); await settle(); };
const shell = { route: 'settings', params: {}, behind: true, back: () => {}, go: () => {}, tab: () => {}, replace: () => {}, toast: () => {}, hold: () => {}, leave: (f: () => void) => f(), earlier: () => {}, setWaiting: () => {}, waiting: false } as never;
beforeEach(() => { process.env.EXPO_PUBLIC_COACH_V6 = 'on'; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })); h.logout.mockClear(); h.read.mockClear(); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

describe('useStill', () => {
  let still!: ReturnType<typeof useStill>; const Part = ({ at }: { at: unknown }) => { still = useStill(at); return null; };
  it('holds while the same sheet or step is shown, and ends for good when it closes, changes or the screen goes', async () => {
    await draw(<Part at="a" />); const first = still(); await draw(<Part at="a" />); expect(first()).toBe(true);
    await draw(<Part at="b" />); expect(first()).toBe(false); await draw(<Part at="a" />); expect(first()).toBe(false); // opened again is another time
    const second = still(); expect(second()).toBe(true); await draw(null); expect(second()).toBe(false);
  });
});
describe('Settings', () => {
  const screen = <ShellContext.Provider value={shell}><Settings params={{}} /></ShellContext.Provider>;
  it('does not sign the coach out after they went back while the drafts were being looked for', async () => { await draw(screen); await tap('Sign out'); await draw(null); await act(async () => { h.drafts(false); }); await settle(); expect(h.logout).not.toHaveBeenCalled(); });
  it('signs out when they stay', async () => { await draw(screen); await tap('Sign out'); await act(async () => { h.drafts(false); }); await settle(); expect(h.logout).toHaveBeenCalledTimes(1); });
});
describe('a photo of the timetable', () => {
  it('is not sent to be read when the coach left while choosing it', async () => {
    await draw(<ShellContext.Provider value={shell}><ScheduleScreen academy="a1" added={[]} week={[]} onBack={() => {}} onRead={() => true} onAdd={() => true} onPreview={() => {}} onLater={() => {}} /></ShellContext.Provider>);
    await tap('📷 Photo'); await tap('Tap to open the camera'); const pick = [...document.querySelectorAll<HTMLElement>('[role=dialog] [role=button]')].find(b => b.textContent === 'Choose from my photos')!; await act(async () => { pick.click(); }); await vi.waitFor(() => expect(h.pick.length).toBe(1)); await draw(null); await act(async () => { h.pick({ canceled: false, assets: [{ uri: 'file:///x.jpg' }] }); }); await settle(); expect(h.read).not.toHaveBeenCalled();
  });
});
describe('a photo of the children’s names', () => {
  it('is not sent to be read when the coach left while choosing it', async () => {
    await draw(<ShellContext.Provider value={shell}><AddStudentsScreen params={{}} /></ShellContext.Provider>); const go = Array.from(host.querySelectorAll('[role=button]')).find(b => /photo/i.test(b.textContent ?? '')) as HTMLElement; expect(go, host.textContent ?? "").toBeTruthy(); const before = h.pick;
    await act(async () => { go.click(); }); await vi.waitFor(() => expect(h.pick).not.toBe(before)); await draw(null); await act(async () => { h.pick({ canceled: false, assets: [{ uri: 'file:///x.jpg' }] }); }); await settle(); expect(h.photo).not.toHaveBeenCalled();
  });
});
describe('Correct on the coach’s live page', () => {
  const data = { my: { status: 'shared', removed: [], v1: { activity: 'Clay', about: '', age_group: '4 to 7', area: 'Fictional Area', price_note: '' } }, batches: [], adds: [], live: true } as never, Row = () => { const [open, setOpen] = React.useState(false); return <Correct data={data} facts={{ subject: 'Clay', about: 'Clay for children.' } as never} reload={async () => {}} onClass={() => {}} open={open} setOpen={setOpen} />; }, screen = <ShellContext.Provider value={shell}><Row /></ShellContext.Provider>;
  const open = async () => { h.page = []; await draw(screen); const row = Array.from(host.querySelectorAll('[role=button]'))[0] as HTMLElement; await act(async () => { row.click(); }); await settle(); const all = Array.from(host.querySelectorAll('[role=button]')) as HTMLElement[]; await act(async () => { all[all.length - 1].click(); }); await settle(); return row; };
  it('publishes nothing once the panel was closed while the names were being read', async () => { const row = await open(); await act(async () => { row.click(); }); await settle(); await act(async () => { h.known([]); }); await settle(); expect(h.page).toEqual([]); });
  it('saves and publishes when it stays open', async () => { await open(); await act(async () => { h.known([]); }); await settle(); expect(h.page).toEqual(['save', 'publish']); });
});
describe('the invited coach', () => {
  it('who goes back while the profile is being saved is not pulled on to the classes, and the step stays', async () => {
    const steps: string[] = []; let saved!: (ok: boolean) => void;
    const client = { rpc: async (name: string, a?: Record<string, unknown>) => { if (name === 'v6_invited_step') steps.push(String(a?.p_step)); return { data: name === 'v6_invite_state' ? { status: 'joined', academy_name: 'Fictional Gym', owner_name: 'Meera', subject: 'gymnastics', step: 'profile', suggested_name: 'Fictional Kavya' } : name === 'v6_invited_classes' ? [] : 'x', error: null }; } };
    await draw(<InvitedFlow token={'e'.repeat(64)} client={client} store={{ load: async () => ({ owner: '' }), save: () => new Promise(done => { saved = done; }) }} onDone={() => {}} onClose={() => {}} />);
    await tap('Continue'); await tap('Back'); expect(host.textContent).toContain('Your role'); await act(async () => { saved(true); }); await settle(); expect(steps).toEqual([]); expect(host.textContent).toContain('Your role');
  });
});
