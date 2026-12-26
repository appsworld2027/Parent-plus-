// @vitest-environment happy-dom
// A visitor of a coach's page has no work in this app, so nothing says that it is safe (QA-DEF-13854). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const io = vi.hoisted(() => { (globalThis as any).__DEV__ = false; return { page: vi.fn(), send: vi.fn(async () => ({ data: null, error: { message: 'Failed to fetch' } })) }; });
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: io.send } }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: null, session: null }) }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => undefined, removeItem: async () => undefined } }));
vi.mock('../../src/v6/shell/registry', () => ({ lanes: {} }));
vi.mock('../../src/v6/parent/data', () => ({ loadGuestPage: io.page, pageClosed: async () => false, guestWording: { newestVersion: async () => null, read: async () => null } }));
import { PublicPage } from '../../src/v6/parent/PublicPage';
import { assemble, draftPage } from '../../src/v6/parent/page';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const pageRef = { kind: 'slug', ref: 'ananya-drawing' } as const;
const open = assemble(draftPage({ activity: 'Drawing', about: 'x', age_group: '', area: '', price_note: '' }, {}, 'Ananya'), null, { ref: pageRef, address: 'app.example.test/c/ananya-drawing', answers: null });
let root: Root, host: HTMLElement;
const tick = () => act(async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); });
const el = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement;
const type = (label: string, v: string) => act(async () => { const e = el(label) as HTMLInputElement; Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); });
const show = async () => { await act(async () => { root.render(<PublicPage pageRef={pageRef} />); }); await tick(); };
beforeEach(() => { io.page.mockReset(); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); vi.restoreAllMocks(); });

it.each([[true, 'Please try again in a moment.'], [false, 'Check your connection and try again.']])('a page that could not be read, online %s', async (online, says) => {
  vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(online); io.page.mockRejectedValueOnce(new Error('x')).mockResolvedValue(open); await show();
  expect(host.textContent).toContain(says); expect(host.textContent).not.toContain('Your work');
  await act(async () => { el('Try again').click(); }); await tick(); expect(host.textContent).toContain('About the programme');
});
it('an enquiry that did not go out while offline', async () => {
  vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false); io.page.mockResolvedValue(open); await show(); await act(async () => { el('Enquire now').click(); });
  await type('Your name', 'Priya'); await type('Child age', '6'); await type('Phone number', '9876543210'); await act(async () => { (host.querySelector('[role=checkbox]') as HTMLElement).click(); });
  await act(async () => { el('Send to the coach').click(); }); await tick();
  expect(host.textContent).toContain('This could not be sent. Your words are still here. Check your connection and try again.'); expect(host.textContent).not.toContain('Your work');
});
it('a real parent never sees the coach’s bar or menu on any of the three screens (V6-R-70)', async () => {
  io.page.mockResolvedValue(open); await show(); const none = () => { for (const w of ['Parent view', 'Parents don’t see this bar', 'Today', 'Students', 'app.example.test']) expect(host.textContent).not.toContain(w); expect(host.querySelector('[data-testid=v6-bottombar]')).toBeNull(); };
  none(); await act(async () => { el('Ask a question').click(); }); expect(host.textContent).toContain('Ask'); none(); await act(async () => { el('Back').click(); }); await act(async () => { el('Enquire now').click(); }); expect(host.textContent).toContain('Express interest'); none();
});
