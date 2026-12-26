// @vitest-environment happy-dom
// @vitest-environment-options {"url":"https://example.test/"}
// V6-R-69 for "Your page is ready" (its place beside V6PreviewNeverCounts): the coach looks at the own page there, live or not; no visit is counted and nothing can be sent. The database is a recorder. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const io = vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; return { calls: [] as string[], live: true }; });
vi.mock('../../src/auth/client', () => {
  const page = { activity: 'Drawing', about: 'Fictional drawing classes for young children.', age_group: '5 to 7', area: 'Fictional Area', price_note: '' };
  const answer = (name: string) => name === 'get_my_coach_page' ? { eligible: true, status: io.live ? 'shared' : 'off', token: io.live ? 'a'.repeat(64) : null, values: page, v2: { slug: 'ananya-drawing' } }
    : name === 'public_coach_page_v2' ? { coach_name: 'Ananya', ...page, experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [], photo_path: null, theme_key: null, pack: 'drawing', slug: 'ananya-drawing', timings: [{ label: 'Class group', day: 'Mon', time: '16:00' }] }
    : name === 'v6_page_extra' ? { name: 'Ananya', called: false, subject: 'drawing', gender: 'F', look: {}, classes: [] } : name === 'get_shared_coach_faq_by_ref' ? {} : true;
  const rows: any = { select: () => rows, order: () => rows, limit: () => rows, eq: () => rows, is: () => rows, gte: () => rows, lt: () => rows, range: async () => ({ data: [], error: null }), maybeSingle: async () => ({ data: null, error: null }), then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null, count: 0 }).then(ok) };
  return { supabase: { rpc: async (name: string) => { io.calls.push(name); return { data: answer(name), error: null }; }, from: () => rows } };
});
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'u1' } }, academy: { id: 'a1', role: 'owner', timezone: 'Asia/Kolkata' } }) }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => undefined, removeItem: async () => undefined } }));
vi.mock('../../src/v6/week/service', async real => ({ ...await real<object>(), loadCoachFacts: async () => ({ name: 'Ananya Fictional', callName: '', gender: 'F', expertise: ['Drawing & Art'] }) }));
vi.mock('expo-image-picker', () => ({ launchImageLibraryAsync: vi.fn() })); vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
import { lane } from '../../src/v6/week';
import { seen } from '../../src/v6/shell/seen';
import { startOver } from '../../src/v6/week/store';
import { ShellContext, type Shell } from '../../src/v6/shell/context';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root; const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await new Promise(ok => setTimeout(ok, 0)); }); };
const tap = async (name: string) => { const e = [...host.querySelectorAll<HTMLElement>('[role=button],[role=tab],button')].find(b => (b.getAttribute('aria-label') ?? b.textContent) === name); expect(e, `${name} in ${host.textContent}`).toBeTruthy(); await act(async () => { e!.click(); }); await tick(); };
beforeEach(() => { seen.forget(); io.calls.length = 0; startOver('u1'); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); vi.unstubAllGlobals(); });

it.each([['live', true, {}], ['a draft', false, {}], ['live, straight after Building', true, { from: 'build' }]] as const)('%s: looked at and used, nothing is counted and nothing sent; only an open page has a code that works', async (_what, live, params) => {
  io.live = live; const Screen = lane.screens!.profprev!, no = () => {}, shell = { route: 'profprev', params, go: no, to: no, replace: no, back: no, tab: no, earlier: no, toast: no, waiting: false, setWaiting: no, behind: true, hold: no, leave: no } as unknown as Shell;
  await act(async () => { root.render(<ShellContext.Provider value={shell}><Screen params={params} /></ShellContext.Provider>); }); await tick();
  expect(host.textContent).toContain('Your page is ready'); expect(io.calls).toContain('get_my_coach_page'); for (const name of ['Programme', 'Batches', 'FAQ', 'About', 'Looks good']) await tap(name);
  expect(io.calls.filter(n => /event|enquiry|request|submit|record/.test(n))).toEqual([]); expect(!!host.querySelector('[data-testid=v6-code]')).toBe(live);
});
