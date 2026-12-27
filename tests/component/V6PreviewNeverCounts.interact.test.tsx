// @vitest-environment happy-dom
// V6.5 section 5.5, V6-R-69: looking at the own page is no visit and can make no enquiry. The real screens, the real reading of the page and the real sending; only the database is a recorder. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const io = vi.hoisted(() => { (globalThis as any).__DEV__ = false; return { calls: [] as { name: string; args: any }[], live: true, auth: { academy: { id: 'a1', role: 'owner', timezone: 'Asia/Kolkata' }, session: null } }; });
const TOKEN = 'a'.repeat(64), SLUG = 'ananya-drawing';
vi.mock('../../src/auth/client', () => {
  const page = { activity: 'Drawing', about: 'Fictional drawing classes for young children.', age_group: '5 to 7', area: 'Fictional Area', price_note: '' };
  const answer = (name: string) => name === 'get_my_coach_page' ? { eligible: true, status: io.live ? 'shared' : 'off', token: io.live ? 'a'.repeat(64) : null, values: page, v2: { slug: 'ananya-drawing' } }
    : name === 'public_coach_page_v2' ? { coach_name: 'Ananya', ...page, experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [], photo_path: null, theme_key: null, pack: 'drawing', slug: 'ananya-drawing', timings: [] }
    : name === 'v6_page_extra' ? { name: 'Ananya', called: false, subject: 'drawing', gender: 'F', look: {}, classes: [] } : name === 'get_shared_coach_faq_by_ref' ? {} : true;
  const rows: any = { then: (done: any) => done({ data: [], error: null, count: 0 }), select: () => rows, order: () => rows, limit: () => rows, eq: () => rows, is: () => rows, gte: () => rows, lt: () => rows, range: async () => ({ data: [], error: null }), maybeSingle: async () => ({ data: null, error: null }) };
  return { supabase: { rpc: async (name: string, args: any) => { io.calls.push({ name, args }); return { data: answer(name), error: null }; }, from: () => rows } };
});
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => io.auth }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => undefined, removeItem: async () => undefined } }));
vi.mock('../../src/v6/shell/registry', () => ({ lanes: {} }));
import { PageScreen } from '../../src/v6/identity/PageScreen';
import { PageReadyScreen } from '../../src/v6/week/PageReadyScreen';
import { OwnAsk, OwnEnquire, OwnOpen } from '../../src/v6/parent/OwnPage';
import { PublicPage } from '../../src/v6/parent/PublicPage';
import { pageFromWeek } from '../../src/v6/parent/page';
import { coach } from './v6LookHarness';
import { ShellContext, type Shell } from '../../src/v6/shell/context';
import { seen } from '../../src/v6/shell/seen';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
/** Whatever writes something about a visitor. A new way in must be added here. */
const WRITES = ['record_page_event_by_ref', 'record_page_event', 'submit_page_enquiry', 'submit_visitor_request_by_ref', 'submit_visitor_request_v2', 'submit_visitor_request'];
const Ready = () => <PageReadyScreen coachName="Coach Ananya" page={pageFromWeek({ week: [{ name: 'Beginners', day: 'Mon', start: '16:00', end: '17:00' }], facts: { area: 'Fictional Area', age_group: '5 to 7' }, coach: coach('drawing'), address: 'example.test/c/…' })} onBack={() => undefined} onEdit={() => undefined} onDone={() => undefined} onCard={() => undefined} onWhatsApp={() => undefined} />;
/** Every place where a coach sees the page as parents do: a new one belongs in this list. */
const PREVIEWS: [string, Shell['route'], React.ComponentType<any>][] = [['Your page', 'page', PageScreen], ['Your page is ready', 'profprev', Ready], ['the coach page', 'par_open', OwnOpen], ['Ask & learn', 'par_faq', OwnAsk], ['Express interest', 'par_enq', OwnEnquire]];

let root: Root, host: HTMLElement, toast: ReturnType<typeof vi.fn>;
const tick = async () => { for (let i = 0; i < 5; i++) await act(async () => { await new Promise(done => setTimeout(done, 0)); }); };
/** Waits for the thing itself, however slow the machine: a fixed number of turns passed over a button that was not there yet (#916, 27 Dec 2026). */
const until = async <T,>(look: () => T | null | undefined | false): Promise<T> => { const end = Date.now() + 20_000; for (;;) { const found = look(); if (found) return found; if (Date.now() > end) throw new Error(`never came: ${look}`); await act(async () => { await new Promise(done => setTimeout(done, 10)); }); } };
const el = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const type = (label: string, v: string) => act(async () => { const e = el(label) as HTMLInputElement; Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); });
const tap = async (e: HTMLElement | null) => { if (e) { await act(async () => { e.click(); }); await tick(); } };
const written = () => io.calls.map(c => c.name).filter(n => WRITES.includes(n));
/** Does what a person can do there: asks a question, fills in the form and sends it. */
async function use(must: { form?: boolean; sent?: () => boolean } = {}) {
  const parts = () => host.querySelectorAll<HTMLElement>('[role=group] [aria-pressed]'); for (let i = 0; i < parts().length; i++) await tap(parts()[i]); // every part of the page, FAQ last
  for (const name of ['Enquire now', 'Ask a question']) await tap(el(name));
  await tap(el('What age is it for?'));
  if (must.form) await until(() => el('Send to the coach'));
  if (el('Send to the coach')) { await type('Your name', 'Priya'); await type('Child age', '6'); await type('Phone number', '9876543210'); await tap(host.querySelector('[role=checkbox]')); await tap(el('Send to the coach')); if (must.sent) await until(must.sent); }
}
beforeEach(() => { seen.forget(); io.calls.length = 0; io.live = true; toast = vi.fn(); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); });

describe.each([['live', true], ['not published', false]])('the coach looks at the own page, %s', (_, live) => {
  it.each(PREVIEWS)('%s: read, used, nothing counted and nothing sent', async (_name, route, Screen) => {
    io.live = live; const nothing = vi.fn(), shell = { route, params: {}, go: nothing, to: nothing, replace: nothing, back: nothing, tab: nothing, earlier: nothing, toast, waiting: false, setWaiting: nothing, behind: false, hold: nothing, leave: nothing } as unknown as Shell;
    await act(async () => { root.render(<ShellContext.Provider value={shell}><Screen params={{}} /></ShellContext.Provider>); }); await tick();
    if (route !== 'profprev') await until(() => io.calls.some(c => c.name === 'get_my_coach_page')); await until(() => host.textContent!.length > 20 && (route !== 'par_faq' || el('What age is it for?')));
    await use(route === 'par_enq' ? { form: true, sent: () => toast.mock.calls.length > 0 } : {}); expect(written()).toEqual([]);
    if (route === 'page' || route === 'profprev') expect(host.textContent).toContain('Questions parents ask'); // the last part was really opened
    if (route === 'par_enq') expect(toast).toHaveBeenCalledWith('This is a preview. Nothing was sent.');
    if (route === 'par_faq') expect(host.textContent).toContain('5 to 7');
  });
});
it('the same steps by a parent behind the link are counted and sent, so this test would notice', async () => {
  await act(async () => { root.render(<PublicPage pageRef={{ kind: 'slug', ref: SLUG }} />); }); await until(() => written().length > 0); expect(written()).toEqual(['record_page_event_by_ref']);
  await tap(await until(() => el('Ask a question'))); await use(); await until(() => written().length > 1); expect(written()).toEqual(['record_page_event_by_ref', 'record_page_event_by_ref']);
  await act(async () => { root.unmount(); }); root = createRoot(host); await act(async () => { root.render(<PublicPage pageRef={{ kind: 'token', ref: TOKEN }} />); }); await tick();
  await tap(await until(() => el('Enquire now'))); await use({ form: true, sent: () => written().includes('submit_page_enquiry') }); expect(written().filter(n => n === 'submit_page_enquiry')).toHaveLength(1); expect(io.calls.find(c => c.name === 'submit_page_enquiry')!.args.p_ref).toBe(TOKEN);
});
