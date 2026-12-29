// @vitest-environment happy-dom
// QA-DEF-15062, 29 Dec 2026: Feedback opened for a child is about that child, also when another one was chosen in it before; on the way back the chosen one stays. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => { const q: any = new Proxy(() => q, { get: (_, k) => (k === 'then' ? (ok: (v: unknown) => void) => ok({ data: [], error: null }) : () => q) }); return { supabase: { rpc: async () => ({ data: [], error: null }), from: () => q, auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) }, functions: { invoke: async () => ({}) } } }; });
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
const academy = { id: 'a1', role: 'owner', timezone: 'Asia/Kolkata' };
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'u1' } }, academy }) }));
const kids = [{ id: 'k1', name: 'Aarav Rao' }, { id: 'k2', name: 'Mira Sen' }], enrolments = kids.map(k => ({ id: `e-${k.id}`, student_id: k.id, batch_id: 'b1', starts_on: '2026-01-01', ends_on: null }));
const people = { roster: { students: kids, batches: [{ id: 'b1', name: 'Clay' }], enrolments, pauses: [], contacts: [] }, sessions: [], runs: [], teach: { timezone: 'Asia/Kolkata', batches: [], students: [], enrolments: [], sessions: [] } };
vi.mock('../../src/v6/students/usePeople', () => ({ usePeople: () => ({ people, failed: false, reload: () => {}, academy: 'a1', userId: 'u1', role: academy, timezone: 'Asia/Kolkata' }) }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { ShellContext } from '../../src/v6/shell/context';
import { FeedbackScreen } from '../../src/v6/students/FeedbackScreen';
import { feedbackForms } from '../../src/v6/students/forms';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root;
const shell = { route: 'feedback', params: {}, behind: true, back: () => {}, go: () => {}, to: () => {}, tab: () => {}, replace: () => {}, toast: () => {}, hold: () => {}, leave: (f: () => void) => f(), earlier: () => {}, record: () => {}, review: () => {}, setWaiting: () => {}, waiting: false } as never;
const settle = async () => { for (let i = 0; i < 12; i++) await act(async () => { await new Promise(r => setTimeout(r, 5)); }); };
const show = async (params: Record<string, string> | null) => { await act(async () => { root.render(<FeedbackProvider><ShellContext.Provider value={shell}>{params && <FeedbackScreen params={params} />}</ShellContext.Provider></FeedbackProvider>); }); await settle(); };
const chip = (name: string) => (Array.from(document.body.querySelectorAll('[role=button],button')) as HTMLElement[]).find(b => b.getAttribute('aria-label')?.startsWith(name) || b.textContent?.startsWith(name));
const tap = async (name: string) => { const b = chip(name); expect(b, `${name} in ${document.body.textContent}`).toBeTruthy(); await act(async () => { b!.click(); }); await settle(); };
const chosen = () => ['Aarav', 'Mira'].filter(n => chip(n)?.getAttribute('aria-pressed') === 'true');
beforeEach(async () => { process.env.EXPO_PUBLIC_COACH_V6 = 'on'; await feedbackForms.wipe(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

for (const how of [{ pane: 'msg' }, { review: 's1' }] as Record<string, string>[]) {
  const ask = () => ({ batch: 'b1', student: 'k1', ...how }), from = Object.keys(how)[0];
  it(`asked for again, with the screen left in between (${from})`, async () => { await show(ask()); expect(chosen()).toEqual(['Aarav']); await tap('Mira'); expect(chosen()).toEqual(['Mira']); await show(null); await show(ask()); expect(chosen()).toEqual(['Aarav']); });
  it(`asked for again while the screen stands (${from})`, async () => { await show(ask()); await tap('Mira'); await show(ask()); expect(chosen()).toEqual(['Aarav']); });
  it(`on the way back the chosen child stays (${from})`, async () => { const same = ask(); await show(same); await tap('Mira'); await show(null); await show(same); expect(chosen()).toEqual(['Mira']); });
}
