// @vitest-environment happy-dom
// Parent-engagement lane (13.10), QA follow-up on #533: render the real Parent app (home tab) with one approved parent path and prove
// the programme summary card is on screen with the flag on, absent with it off, and absent when the path has no themes. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }));
vi.mock('react-native-safe-area-context', () => ({ SafeAreaProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>, SafeAreaView: ({ children }: { children: React.ReactNode }) => <div>{children}</div>, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-1' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/auth/AuthProvider', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({ session: { user: { id: 'u1', email: 'x@example.test' } }, loading: false, signOut: async () => {}, module: 'parent', modules: ['parent'], profile: null }),
}));
vi.mock('../../src/auth/AuthGate', () => ({ AuthGate: ({ render }: { render: (exit: () => void) => React.ReactNode }) => <>{render(() => {})}</> }));
const paths = vi.hoisted(() => ({ rows: [] as unknown[] }));
vi.mock('../../src/teachingpath/sync', async () => ({ ...(await vi.importActual<object>('../../src/teachingpath/sync')), loadParentPaths: async () => paths.rows as never }));
vi.mock('../../src/parent/signals', async () => ({ ...(await vi.importActual<object>('../../src/parent/signals')), loadAnnouncements: async () => [], loadTodaySignals: async () => [] }));
vi.mock('../../src/parent/service', async () => ({
  ...(await vi.importActual<object>('../../src/parent/service')),
  loadFamily: async () => ({ id: 'f1', owner_id: 'u1', parent_name: 'Fictional Anita', name: 'Fictional family', timezone: 'Asia/Kolkata' }),
  loadParentData: async () => ({ identityReady: true, connectionRequests: [], children: [{ id: 'c1', family_id: 'f1', name: 'Fictional Ria', born_on: null, color: 'sun', archived_at: null }],
    moments: [], todos: [], events: [], links: [], permissions: [], feedback: [] }),
}));
import ParentApp from '../../src/parent/ParentStart';
import { PARENT_HOME } from '../../src/start/parts';
beforeAll(async () => { await PARENT_HOME.load(); }, 60_000); // fetched ahead, as it is while a person signs in (QA-DEF-1101)
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 15; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const path = (stages: { name: string }[]) => ({ batch_id: 'b1', child_id: 'c1', batch_name: 'Little Strokes', version: 1, approved_at: '2026-12-15T00:00:00Z', stages: stages.map(s => ({ name: s.name, when: 'Weeks 1-2', acts: [], signs: [] })) });
async function mount() { await act(async () => { root.render(<ParentApp />); }); await tick(); }
beforeEach(() => { paths.rows = []; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; });

describe('Parent app shows the programme summary (13.10)', () => {
  it('flag on, one approved path: the card and the full path are both on the home screen, the card first', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on'; paths.rows = [path([{ name: 'Lines and shapes' }, { name: 'Shading' }])];
    await mount(); const t = host.textContent ?? '';
    expect(t).toContain('This month we explore: Lines and shapes, Shading.');
    expect(t.indexOf('This month we explore')).toBeLessThan(t.indexOf('How your coach teaches'));
  });
  it('flag off: the V4 home screen has the full path but no summary card', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    paths.rows = [path([{ name: 'Lines and shapes' }])]; await mount();
    expect(host.textContent).toContain('How your coach teaches'); expect(host.textContent).not.toContain('This month we explore');
  });
  it('flag on, a path with no usable themes: no card (and no crash)', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on'; paths.rows = [path([{ name: '  ' }])]; await mount();
    expect(host.textContent).not.toContain('This month we explore');
  });
});
