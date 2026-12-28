// @vitest-environment happy-dom
// V6-SCR-52 to 54 as the coach's own preview: one true address that leads back, a note on opening, and nothing that can be sent. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const io = vi.hoisted(() => { (globalThis as any).__DEV__ = false; return { own: vi.fn(), send: vi.fn() }; });
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: io.send } }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: null, session: null }) }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => undefined, removeItem: async () => undefined } }));
vi.mock('../../src/v6/shell/registry', () => ({ lanes: {} }));
vi.mock('../../src/v6/parent/data', () => ({ loadOwnPage: io.own }));
import { OwnAsk, OwnEnquire, OwnOpen } from '../../src/v6/parent/OwnPage';
import { assemble, draftPage } from '../../src/v6/parent/page';
import { ShellContext, type Shell } from '../../src/v6/shell/context';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const mine = assemble(draftPage({ activity: 'Drawing', about: 'x', age_group: '5 to 7', area: 'Fictional Area', price_note: '' }, {}, 'Ananya'), { name: 'Ananya', subject: 'drawing', gender: 'F', look: {}, classes: [{ name: 'Beginners', day: 'Mon', time: '16:00' }] }, { ref: null, address: 'app.example.test/c/ananya', answers: null });
let root: Root, host: HTMLElement, shell: Shell;
const tick = () => act(async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); });
const el = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement;
const show = async (Screen: React.ComponentType<{ params: Record<string, string> }>, route: Shell['route']) => { shell = { route, params: {}, go: vi.fn(), to: vi.fn(), replace: vi.fn(), back: vi.fn(), tab: vi.fn(), earlier: vi.fn(), toast: vi.fn(), record: vi.fn(), review: vi.fn(), waiting: false, setWaiting: vi.fn(), behind: false, hold: vi.fn(), leave: vi.fn() }; await act(async () => { root.render(<ShellContext.Provider value={shell}><Screen params={{}} /></ShellContext.Provider>); }); await tick(); };
const type = (label: string, v: string) => act(async () => { const e = el(label) as HTMLInputElement; Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); });
beforeEach(() => { io.own.mockReset().mockResolvedValue(mine); io.send.mockReset(); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); });

it('Parent view: the coach’s title, one bar with the real address, and the page as a parent has it (CHG-21, 22)', async () => {
  await show(OwnOpen, 'par_open');
  for (const w of ['Parent view', 'Parents don’t see this bar or the menu', '1 batch', 'Interested in Coach Ananya’s classes?', 'No account needed.']) expect(host.textContent).toContain(w); expect(host.textContent!.split('app.example.test/c/ananya')).toHaveLength(2);
  await act(async () => { el('Back').click(); }); expect(shell.back).toHaveBeenCalledTimes(1);
  await act(async () => { el('Ask a question').click(); }); expect(shell.go).toHaveBeenCalledWith('par_faq'); await act(async () => { el('Enquire now').click(); }); expect(shell.go).toHaveBeenCalledWith('par_enq'); expect(io.send).not.toHaveBeenCalled();
});
it('an enquiry from the preview is never sent and says so', async () => {
  await show(OwnEnquire, 'par_enq');
  await type('Your name', 'Priya'); await type('Child age', '6'); await type('Phone number', '9876543210'); await act(async () => { (host.querySelector('[role=checkbox]') as HTMLElement).click(); });
  await act(async () => { el('Send to the coach').click(); }); expect(shell.toast).toHaveBeenCalledWith('This is a preview. Nothing was sent.'); expect(io.send).not.toHaveBeenCalled(); expect(host.textContent).not.toContain('Thank you.');
});
it('questions from the preview are answered and not counted', async () => {
  await show(OwnAsk, 'par_faq'); await act(async () => { el('What age is it for?').click(); }); expect(host.textContent).toContain('planned for ages 5 to 7'); expect(io.send).not.toHaveBeenCalled();
});
it('no page yet, and a failed read with Try again', async () => {
  io.own.mockResolvedValueOnce(null); await show(OwnOpen, 'par_open'); expect(host.textContent).toContain('No page yet'); expect(shell.toast).not.toHaveBeenCalled();
  await act(async () => { root.unmount(); }); root = createRoot(host); io.own.mockRejectedValueOnce(new Error('x')); await show(OwnOpen, 'par_open'); expect(host.querySelector('[data-testid=v6-error]')).toBeTruthy();
  await act(async () => { el('Try again').click(); }); await tick(); expect(host.textContent).toContain('About the programme');
});
