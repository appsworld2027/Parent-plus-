// @vitest-environment happy-dom
// QA-DEF-14990, 14991: Classes shows the week that is not finished yet (src/v6/week/WaitingWeek.tsx, tested in v6-week.aside.test.tsx), also before the first class. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
const h = vi.hoisted(() => ({ manages: true, batches: [] as unknown[] }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'u1' } }, academy: { id: 'a1', role: h.manages ? 'owner' : 'coach', timezone: 'Asia/Kolkata' } }) }));
vi.mock('../../src/v6/week/WaitingWeek', () => ({ WaitingWeek: ({ user }: { user: string }) => <i data-testid="waits">{user}</i> }));
vi.mock('../../src/v6/coachType/useEmptyLine', () => ({ useEmptyLine: () => null }));
vi.mock('../../src/v6/classes/DayActions', () => ({ DayActions: () => null, useSheets: () => ({ on: '', open: () => {}, sheet: null }) }));
vi.mock('../../src/v6/classes/useClasses', () => ({ usePick: () => [{ on: '2026-12-23', date: '', id: '' }, () => {}], useClasses: () => ({ academyId: 'a1', userId: 'u1', timezone: 'Asia/Kolkata', today: '2026-12-23', now: new Date('2026-12-23T04:30:00Z'), manages: h.manages, teaches: true, failed: false, reload: () => {}, rows: { timezone: 'Asia/Kolkata', batches: h.batches, sessions: [], students: [], enrolments: [], pauses: [], courses: [], runs: [] } }) }));
vi.mock('../../src/v6/shell/Frame', async () => { const R = await import('react'); return { TabScreen: ({ children }: React.PropsWithChildren) => R.createElement('div', null, children), Page: ({ children }: React.PropsWithChildren) => R.createElement('div', null, children) }; });
import { ClassesScreen } from '../../src/v6/classes/ClassesScreen';
import { ShellContext, type Shell } from '../../src/v6/shell/context';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const shell = { route: 'classes', params: {}, go: () => {}, tab: () => {}, toast: () => {}, back: () => {} } as unknown as Shell;
const draw = async () => { await act(async () => { root.render(<ShellContext.Provider value={shell}><ClassesScreen params={{}} /></ShellContext.Provider>); }); return host.querySelector('[data-testid=waits]'); };
beforeEach(() => { h.manages = true; h.batches = []; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
it('stands before "no classes yet", for the signed-in coach', async () => { const waits = await draw(); expect(waits?.textContent).toBe('u1'); expect(host.textContent!.indexOf('u1')).toBeLessThan(host.textContent!.indexOf('No classes yet')); });
it('and with classes', async () => { h.batches = [{ id: 'b1', name: 'Fictional Clay', archived_at: null }]; expect(await draw()).toBeTruthy(); });
it('not for a coach who may not change the week', async () => { h.manages = false; expect(await draw()).toBeNull(); });
