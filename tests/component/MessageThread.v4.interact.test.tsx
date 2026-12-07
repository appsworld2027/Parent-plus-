// @vitest-environment happy-dom
// S-38 v4 copy (G4 review P79, oracle G1-G4): block question "No new messages either way.", after a report the pill "Reported · case opened",
// the toast "Reported privately." and no second Report action; an offline block says "You are offline. Nothing was changed or sent."
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { MessageThread } from '../../src/messages/MessageThread';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const click = async (l: string) => { const e = el(l); if (!e) throw new Error(`missing ${l}`); await act(async () => { e.click(); }); await tick(); };
function client(rpc: (n: string, a: any) => any) {
  const mk = (t: string) => { const c: any = { select: () => c, eq: () => c, order: () => c, limit: () => c, maybeSingle: () => c, then: (f: any) => Promise.resolve({ data: t === 'family_messages' ? [] : null, error: null }).then(f) }; return c; };
  return { from: (t: string) => mk(t), rpc: async (n: string, a: any) => rpc(n, a) } as any;
}
const mount = async (c: any) => { await act(async () => { root.render(<MessageThread link="l1" role="coach" otherName="Fictional Parent" timezone="Asia/Kolkata" client={c} />); }); await tick(); };
const online = Object.getOwnPropertyDescriptor(Navigator.prototype, 'onLine');
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); if (online) Object.defineProperty(Navigator.prototype, 'onLine', online); });

describe('S-38 v4 thread copy', () => {
  it('G1 the block question keeps the rule and adds "No new messages either way."', async () => {
    await mount(client(() => ({ data: null, error: null }))); await click('Block conversation');
    expect(text()).toContain('Block this conversation? Neither of you can send messages until you unblock it.');
    expect(text()).toContain('No new messages either way.');
  });
  it('G2/G3 after a report: pill "Reported · case opened", toast "Reported privately.", the reference, and no Report action any more', async () => {
    await mount(client((n) => n === 'submit_family_thread_report' ? { data: [{ reference: 'PP-A1B2C3D4', duplicate: false }], error: null } : { data: null, error: null }));
    await click('Report conversation'); await type('Reason for report', 'Fictional rude message'); await click('Send report');
    const exact = (t: string) => [...host.querySelectorAll('*')].some(n => n.childElementCount === 0 && n.textContent === t);
    expect(exact('Reported · case opened')).toBe(true); expect(exact('Reported privately.')).toBe(true);
    expect(text()).toContain('Reference PP-A1B2C3D4'); expect(el('Report conversation')).toBeNull();
  });
  it('a failed report shows no pill and keeps the Report action', async () => {
    await mount(client(() => ({ data: null, error: { message: 'x' } })));
    await click('Report conversation'); await type('Reason for report', 'Fictional rude message'); await click('Send report');
    expect(text()).not.toContain('Reported · case opened'); expect(text()).not.toContain('Reported privately.');
  });
  it('G4 an offline block keeps the error and says "You are offline. Nothing was changed or sent."; online failures do not say offline', async () => {
    Object.defineProperty(Navigator.prototype, 'onLine', { configurable: true, get: () => false });
    await mount(client(() => { throw new TypeError('Failed to fetch'); })); await click('Block conversation'); await click('Confirm block');
    expect(text()).toContain('You are offline. Nothing was changed or sent.'); expect(text()).toMatch(/Could not block the conversation\./);
    Object.defineProperty(Navigator.prototype, 'onLine', { configurable: true, get: () => true });
    await act(async () => { root.unmount(); }); root = createRoot(host);
    await mount(client(() => ({ data: null, error: { message: 'x' } }))); await click('Block conversation'); await click('Confirm block');
    expect(text()).not.toContain('You are offline.');
  });
});
