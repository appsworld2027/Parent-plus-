// @vitest-environment happy-dom
// A picture that has not gone to the parent (QA-DEF-15097) is seen wherever Feedback opens, also without a connection, and signing out asks about it first. The real Feedback, Settings and memory of the picture; the server is a stand-in. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
const world = vi.hoisted(() => ({ people: null as unknown, failed: false, results: [] as unknown[], logout: vi.fn(async () => null) }));
vi.mock('../../src/auth/client', () => { const q: any = new Proxy(() => q, { get: (_, k) => (k === 'then' ? (ok: (v: unknown) => void) => ok({ data: [], error: null }) : () => q) }); return { supabase: { rpc: async () => ({ data: [], error: null }), from: () => q, auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) }, functions: { invoke: async () => ({}) } } }; });
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
const academy = { id: 'a1', role: 'owner', timezone: 'Asia/Kolkata' };
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'u1' } }, academy, logout: world.logout }), safeAuthFailure: () => 'x' }));
const kids = [{ id: 'k1', name: 'Aarav Rao' }, { id: 'k2', name: 'Mira Sen' }], enrolments = kids.map(k => ({ id: `e-${k.id}`, student_id: k.id, batch_id: 'b1', starts_on: '2026-01-01', ends_on: null }));
const PEOPLE = { roster: { students: kids, batches: [{ id: 'b1', name: 'Clay' }], enrolments, pauses: [], contacts: [] }, sessions: [], runs: [], theirs: [] as string[] /* this coach teaches every class: known, as the real list says it (#968) */, teach: { timezone: 'Asia/Kolkata', batches: [], students: [], enrolments: [], sessions: [] } };
vi.mock('../../src/v6/students/usePeople', () => ({ usePeople: () => ({ people: world.people, failed: world.failed, reload: () => {}, academy: 'a1', userId: 'u1', role: academy, timezone: 'Asia/Kolkata' }) }));
vi.mock('../../src/v6/picture/service', () => ({ loadShares: async () => [], askAbout: async () => null, sharePicture: async () => world.results.shift() ?? { state: 'shared', id: 's1', parents: 1 } }));
vi.mock('../../src/v6/record/store/here', () => ({ onThisPhone: { any: async () => false, wipe: async () => {}, sweep: async () => {} } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { SignOut } from '../../src/v6/extra/Access';
import { Privacy } from '../../src/v6/extra/Privacy';
import { Settings } from '../../src/v6/growth/Settings';
import { closed, drop, sendHeld, setPicture } from '../../src/v6/picture/inMemory';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { ShellContext } from '../../src/v6/shell/context';
import { seen } from '../../src/v6/shell/seen';
import { FeedbackScreen } from '../../src/v6/students/FeedbackScreen';
import { feedbackForms } from '../../src/v6/students/forms';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root;
const shell = { route: 'feedback', params: {}, behind: true, back: () => {}, go: () => {}, to: () => {}, tab: () => {}, replace: () => {}, toast: () => {}, hold: () => {}, leave: (f: () => void) => f(), earlier: () => {}, record: () => {}, review: () => {}, setWaiting: () => {}, waiting: false } as never;
const settle = async () => { for (let i = 0; i < 12; i++) await act(async () => { await new Promise(r => setTimeout(r, 5)); }); };
const show = async (what: React.ReactNode) => { await act(async () => { root.render(<FeedbackProvider><ShellContext.Provider value={shell}>{what}</ShellContext.Provider></FeedbackProvider>); }); await settle(); };
const text = () => document.body.textContent ?? '', button = (name: string) => (Array.from(document.body.querySelectorAll('[role=button],button')) as HTMLElement[]).find(b => b.textContent === name), tap = async (name: string) => { expect(button(name), `${name} in ${text()}`).toBeTruthy(); await act(async () => { button(name)!.click(); }); await settle(); };
const caption = () => host.querySelector('textarea') as HTMLTextAreaElement | null, write = async (words: string) => { await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(caption(), words); caption()!.dispatchEvent(new Event('input', { bubbles: true })); }); };
const REFUSED = { state: 'failed', why: 'picture.not-shared-name', again: false, ask: ['Reehanji'] }, WAITS = 'A picture for a parent still waits on Feedback. It is removed when you sign out.';
/** Shared from the check step, not taken by the server, and "Saved" closed. */
const waiting = async (result: unknown = REFUSED) => { world.results = [result]; setPicture('c1', { bytes: new Uint8Array([255, 216, 1]), url: 'blob:x' }); await sendHeld({ id: 'c1', mode: 'photo', academy: 'a1', session: 's1', batch: 'b1', className: 'Clay', activity: null, who: [kids[1]], nobody: false, words: '', good: true, points: [] }, 'Reehanji danced', []); closed('c1'); };
beforeEach(async () => { process.env.EXPO_PUBLIC_COACH_V6 = 'on'; Object.assign(world, { people: PEOPLE, failed: false, results: [] }); world.logout.mockClear(); URL.revokeObjectURL = vi.fn(); await feedbackForms.wipe(); seen.forget(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })); });
afterEach(async () => { await act(async () => { seen.forget(); root.unmount(); }); host.remove(); vi.unstubAllGlobals(); });

const PLACES: [string, Record<string, string>, () => void][] = [['After class, where it opens', {}, () => {}], ['To parents', { pane: 'msg' }, () => {}], ['To parents, which could not be read', { pane: 'msg' }, () => { world.people = null; world.failed = true; }], ['To parents, still being read', { pane: 'msg' }, () => { world.people = null; }], ['To parents without a class', { pane: 'msg' }, () => { world.people = { ...PEOPLE, roster: { ...PEOPLE.roster, batches: [], enrolments: [] } }; }]];
it.each(PLACES)('Feedback shows the waiting picture once: %s', async (_, params, how) => {
  how(); await waiting(); await show(<FeedbackScreen params={params} />); expect(text().split('For Mira Sen’s parent')).toHaveLength(2); expect(text()).toContain('Picture not shared'); expect(host.querySelectorAll('[data-testid=v6-picture-card]')).toHaveLength(1); expect(caption()!.value).toBe('Reehanji danced');
});
it('from After class it goes, once, and the card is gone', async () => { await waiting(); await show(<FeedbackScreen params={{}} />); await write('A big smile'); await tap('Share the picture'); expect(text()).not.toContain('Picture not shared'); expect(host.querySelector('[data-testid=v6-picture-card]')).toBeNull(); });
it('the answer to its question and the box being written in stay when the page is read after all', async () => {
  world.people = null; const params = { pane: 'msg' }; await waiting(); await show(<FeedbackScreen params={params} />); const box = caption(); await tap('No, not another child'); await write('Reehanji danced'); world.people = PEOPLE; await show(<FeedbackScreen params={params} />); expect(text()).toContain('Preview message'); expect(caption()).toBe(box); expect(button('Share the picture')!.getAttribute('aria-disabled')).not.toBe('true');
});
it('nothing waits: Feedback has no line about it', async () => { await show(<FeedbackScreen params={{}} />); expect(text()).not.toContain('Picture not shared'); });

it('"Sign out of all devices" names the picture too, and only while one waits', async () => { const everywhere = async () => { await show(<Privacy onBack={() => {}} />); await tap('Sign out of all devices'); }; await waiting(); await everywhere(); expect(text()).toContain(WAITS); expect(world.logout).not.toHaveBeenCalled(); await show(null); act(() => drop('c1')); await everywhere(); expect(text()).not.toContain(WAITS); });
const doors: [string, () => React.ReactNode, string][] = [['Settings', () => <Settings params={{}} />, 'Stay signed in'], ['a page without Settings', () => <SignOut />, 'Keep editing']];
for (const [name, door, no] of doors) {
  it(`signing out from ${name} asks first, names the picture, and "${no}" keeps it`, async () => {
    await waiting(); await show(door()); await tap('Sign out'); expect(world.logout).not.toHaveBeenCalled(); expect(text()).toContain(WAITS); await tap(no); expect(world.logout).not.toHaveBeenCalled(); await show(<FeedbackScreen params={{}} />); expect(text()).toContain('Picture not shared');
  });
  it(`also when nobody knows whether it went (${name})`, async () => { await waiting({ state: 'unknown' }); await show(door()); await tap('Sign out'); expect(world.logout).not.toHaveBeenCalled(); expect(text()).toContain(WAITS); });
  it(`it went, or the coach let it go: signing out from ${name} asks nothing about it`, async () => { await waiting({ state: 'shared', id: 's', parents: 1 }); await waiting(); act(() => drop('c1')); await show(door()); await tap('Sign out'); expect(text()).not.toContain(WAITS); expect(world.logout).toHaveBeenCalledTimes(1); });
}
