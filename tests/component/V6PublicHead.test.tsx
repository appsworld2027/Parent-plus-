// @vitest-environment happy-dom
// V6.5 section 5.2: what the server writes at the head of a shared page (api/coach-head.ts) still stands after the page has opened. The real function, the real page; only the database's answers are made up. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const io = vi.hoisted(() => { (globalThis as any).__DEV__ = false; return { page: null as any, extra: null as any }; });
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: async (name: string) => ({ data: name === 'public_coach_page_v2' ? io.page : name === 'v6_page_extra' ? io.extra : null, error: null }), from: () => ({}) } }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: null, session: null }) }));
vi.mock('../../src/v6/shell/registry', () => ({ lanes: {} }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => undefined, removeItem: async () => undefined } }));
import { handleCoachHead } from '../../api/coach-head';
import { PublicPage } from '../../src/v6/parent/PublicPage';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const HOME = 'https://pp.example.app', SLUG = 'ananya-drawing', TOKEN = 'a'.repeat(64);
const PAGE = { coach_name: '', activity: 'Drawing', about: 'Fictional classes.', age_group: '', area: '', price_note: '', experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [], photo_path: null, theme_key: null, pack: 'drawing', slug: SLUG, timings: [] };
const EXTRA = { name: 'Ananya', called: false, subject: 'drawing', gender: 'F', look: {}, classes: [] };
/** Every tag by its name. */
const tags = () => ({ title: document.title, ...Object.fromEntries([...document.head.querySelectorAll('meta')].map(m => [m.getAttribute('property') ?? m.getAttribute('name'), m.getAttribute('content')])) }) as Record<string, string>;
let root: Root, host: HTMLElement;
beforeEach(() => { vi.stubGlobal('location', { ...globalThis.location, origin: HOME }); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); document.head.innerHTML = ''; vi.unstubAllGlobals(); });
async function open(kind: 'slug' | 'token') {
  const ref = kind === 'slug' ? SLUG : TOKEN, answer = async (url: string | URL | Request) => { const u = String(url); return u.endsWith('/public_coach_page_v2') ? Response.json(io.page) : u.endsWith('/v6_page_extra') ? Response.json(io.extra) : new Response('<!doctype html><html><head><title>Coach Plus</title></head><body></body></html>'); };
  const r = await handleCoachHead(new Request(`${HOME}/c/${ref}`, { headers: { host: 'pp.example.app' } }), { fetch: answer as never, supabaseUrl: 'https://fake.supabase.test', key: 'sb_publishable_fake', trusted: [HOME] });
  document.head.innerHTML = /<head>([\s\S]*)<\/head>/.exec(await r.text())![1]; const server = tags();
  await act(async () => { root.render(<PublicPage pageRef={{ kind, ref }} />); }); const turn = () => act(async () => { await new Promise(done => setTimeout(done, 0)); });
  for (const end = Date.now() + 4000; !host.textContent && Date.now() < end;) await turn(); // the subject's words are a file of their own and can come late: wait for the page, not for a number of turns
  for (let i = 0; i < 6; i++) await turn();
  return { server, after: tags() };
}
it.each([
  ['a page from the V6 set-up: no area, no age, no name in the earlier profile', {}, EXTRA],
  ['with age and area', { age_group: '4 to 7', area: 'Fictional Nagar' }, EXTRA],
  ['with an age only', { age_group: '4 to 7' }, { ...EXTRA, gender: 'M' }],
  ['a subject nobody drew', { activity: 'Maths' }, { ...EXTRA, subject: 'maths' }],
  ['without the second answer', { coach_name: 'Ananya R' }, null],
  ['the second answer names no subject, the page does (P357)', { pack: 'drawing' }, { ...EXTRA, subject: '' }],
  ['no gender chosen: the avatar (V6-R-46, QA-DEF-15052)', {}, { ...EXTRA, gender: null, look: { avatar: 'avatar:n2' } }],
  ['the name typed in the earlier profile gives way to the one parents read', { coach_name: 'Ananya R' }, EXTRA],
])('%s: the page changes nothing the server wrote', async (_, page, extra) => {
  io.page = { ...PAGE, ...page }; io.extra = extra;
  for (const kind of ['slug', 'token'] as const) { const { server, after } = await open(kind); expect(host.textContent!.length).toBeGreaterThan(40); expect(server['og:title']).toContain(io.page.activity); expect(after).toMatchObject(server); await act(async () => { root.unmount(); }); root = createRoot(host); }
});
it('says no empty places, shows the coach’s character and the name', async () => {
  io.page = PAGE; io.extra = EXTRA; const { after } = await open('slug');
  expect(after.description).toBe('Drawing.'); expect(after.title).toBe('Ananya · Drawing'); expect(after['og:image']).toMatch(/\/library\/link-drawing-female\.\w+\.jpg$/); expect(after['og:image:alt']).toBe('Drawing by Ananya'); expect(after['og:url']).toBe(`${HOME}/c/${SLUG}`);
});
it('without a gender it shows the avatar the coach picked, or the neutral one', async () => {
  io.page = PAGE; for (const [avatar, file] of [['avatar:n2', 'n2'], [null, 'n1']]) { io.extra = { ...EXTRA, gender: null, look: { avatar } }; const { after } = await open('slug'); expect(after['og:image']).toMatch(new RegExp(`/library/link-avatar-${file}\\.\\w+\\.jpg$`)); await act(async () => { root.unmount(); }); root = createRoot(host); }
});
it('a closed page tells nothing, before and after it opens', async () => { io.page = null; io.extra = EXTRA; const { after } = await open('slug'); expect(JSON.stringify(after)).not.toMatch(/Ananya|Drawing/); expect(after.robots).toBe('noindex,nofollow'); });
