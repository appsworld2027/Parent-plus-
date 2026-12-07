// @vitest-environment happy-dom
// Browserless interaction test for G5b (MS-01, 05, 06, 07, 08): thread list, send, block state, report, failure, double tap.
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
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const m = (id: string, sender: string, body: string, at: string) => ({ id, sender, body, created_at: at });
function client(data: { messages: any[]; blockedBy: string | null }, rpc: (n: string, a: any) => any, failLoad = false) {
  const mk = (t: string) => { const c: any = { select: () => c, eq: () => c, order: () => c, limit: () => c, maybeSingle: () => c, then: (f: any) => Promise.resolve(failLoad ? { data: null, error: { message: 'x' } } : { data: t === 'family_messages' ? data.messages : data.blockedBy ? { blocked_by: data.blockedBy } : null, error: null }).then(f) }; return c; };
  return { from: (t: string) => mk(t), rpc: async (n: string, a: any) => rpc(n, a) } as any;
}
const mount = async (c: any, role: 'coach' | 'parent' = 'coach', ended = false) => { await act(async () => { root.render(<MessageThread link="l1" role={role} otherName="Fictional Parent" timezone="Asia/Kolkata" client={c} ended={ended} />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('MessageThread', () => {
  it('MS-01 empty state; messages show oldest first with who sent them; only the saved time, never delivered or read', async () => {
    await mount(client({ messages: [], blockedBy: null }, () => ({ data: null, error: null }))); expect(text()).toContain('No messages yet.');
    await mount(client({ messages: [m('2', 'parent', 'Second', '2026-11-30T11:00:00Z'), m('1', 'coach', 'First', '2026-11-30T10:30:00Z')], blockedBy: null }, () => ({ data: null, error: null })));
    const t = text(); expect(t.indexOf('First')).toBeLessThan(t.indexOf('Second')); expect(t).toContain('You'); expect(t).toContain('Fictional Parent'); expect(t.toLowerCase()).not.toMatch(/delivered|seen|read at/);
  });
  it('MS-02 blank refused with no call; valid send calls once on a double tap and clears the box', async () => {
    let n = 0; let release!: () => void; const gate = new Promise<void>(r => { release = r; }); // count only sends: opening a thread also marks it read (DEF-B3)
    await mount(client({ messages: [], blockedBy: null }, async (name) => { if (name !== 'send_family_message') return { data: true, error: null }; n++; await gate; return { data: 'x', error: null }; }));
    await click('Send message'); expect(text()).toContain('Write a message first.'); expect(n).toBe(0);
    await type('Message', 'Hello there'); const b = el('Send message')!; await act(async () => { b.click(); b.click(); }); await tick(); release(); await tick();
    expect(n).toBe(1); expect((el('Message') as HTMLInputElement).value).toBe('');
  });
  it('MS-08 a failed send keeps the text with a readable message', async () => {
    await mount(client({ messages: [], blockedBy: null }, () => ({ data: null, error: { message: 'x' } }))); await type('Message', 'Keep me'); await click('Send message'); expect(text()).toContain('Could not send'); expect((el('Message') as HTMLInputElement).value).toBe('Keep me');
  });
  it('MS-05 blocked by me: says so, no composer, Unblock works; blocked by them: says blocked, no Unblock', async () => {
    const calls: string[] = []; await mount(client({ messages: [], blockedBy: 'coach' }, (n) => { calls.push(n); return { data: true, error: null }; }));
    expect(text()).toContain('You blocked this conversation.'); expect(el('Send message')).toBeNull(); await click('Unblock conversation'); expect(calls).toEqual(['unblock_family_thread']);
    await mount(client({ messages: [], blockedBy: 'parent' }, () => ({ data: true, error: null }))); expect(text()).toContain('This conversation is blocked.'); expect(el('Unblock conversation')).toBeNull(); expect(el('Send message')).toBeNull();
  });
  it('MS-05 blocking asks first; Block then confirm calls the function', async () => {
    const calls: string[] = []; await mount(client({ messages: [], blockedBy: null }, (n) => { calls.push(n); return { data: true, error: null }; }));
    await click('Block conversation'); expect(calls).toEqual([]); expect(text()).toContain('Block this conversation?'); await click('Confirm block'); expect(calls).toEqual(['block_family_thread']);
  });
  it('MS-06 report needs a reason, sends once, and confirms without saying who is told', async () => {
    const calls: [string, any][] = []; await mount(client({ messages: [], blockedBy: null }, (n, a) => { calls.push([n, a]); return { data: n === 'submit_family_thread_report' ? [{ reference: 'PP-0A1B2C3D', created_at: '2026-12-01T10:00:00Z', duplicate: false }] : true, error: null }; }), 'parent');
    await click('Report conversation'); await click('Send report'); expect(text()).toContain('Tell us what happened.'); expect(calls).toEqual([]);
    await type('Reason for report', 'Pressure to pay'); await click('Send report'); expect(calls.map(c => c[0])).toEqual(['submit_family_thread_report']); expect(calls[0][1]).toMatchObject({ target_link: 'l1', reason_in: 'Pressure to pay' }); expect(typeof calls[0][1].request_key_in).toBe('string'); expect(text()).toContain('Report received by independent Parent Plus support. Reference PP-0A1B2C3D.'); expect(text()).toContain('The other person is not told.');
  });
  it('MS-08 load failure shows Try again and changes nothing', async () => {
    await mount(client({ messages: [], blockedBy: null }, () => ({ data: null, error: null }), true)); expect(text()).toContain('Messages could not be loaded.'); expect(el('Try again')).toBeTruthy();
  });
  it('MS-04/07 review fix: an ended connection keeps history readable with no composer or block; and the screen says new messages are seen when the other side opens the app', async () => {
    await mount(client({ messages: [m('1', 'parent', 'Old note', '2026-11-30T10:30:00Z')], blockedBy: null }, () => ({ data: null, error: null })), 'coach', true);
    expect(text()).toContain('Old note'); expect(text()).toContain('This connection has ended. Earlier messages stay readable.'); expect(el('Send message')).toBeNull(); expect(el('Block conversation')).toBeNull();
    await mount(client({ messages: [], blockedBy: null }, () => ({ data: null, error: null }))); expect(text()).toContain('find a new message when they open the app');
  });
  it('DEF-B3 opening a thread with a message from the other side marks it read; own messages only do not', async () => {
    const calls: string[] = []; await mount(client({ messages: [m('1', 'parent', 'Hello coach', '2026-12-01T10:00:00Z')], blockedBy: null }, (n) => { calls.push(n); return { data: true, error: null }; })); expect(calls).toEqual(['mark_family_thread_read']);
    const own: string[] = []; await mount(client({ messages: [m('1', 'coach', 'Only me', '2026-12-01T10:00:00Z')], blockedBy: null }, (n) => { own.push(n); return { data: true, error: null }; })); expect(own).toEqual([]);
  });
  it('DEF-B3 a failed mark-read never breaks the thread', async () => { await mount(client({ messages: [m('1', 'parent', 'Hello', '2026-12-01T10:00:00Z')], blockedBy: null }, () => { throw new Error('offline'); })); expect(text()).toContain('Hello'); });
  it('DEF-B2 a failed report keeps the reason and the retry reuses the same request key (no duplicate); a later report gets a new key', async () => {
    const keys: string[] = []; let fail = true;
    await mount(client({ messages: [], blockedBy: null }, (n, a) => { if (n !== 'submit_family_thread_report') return { data: true, error: null }; keys.push(a.request_key_in); return fail ? { data: null, error: { message: 'x' } } : { data: [{ reference: 'PP-AAAA1111', created_at: 'x', duplicate: false }], error: null }; }), 'parent');
    await click('Report conversation'); await type('Reason for report', 'Fictional concern'); await click('Send report');
    expect(text()).toContain('Could not send the report'); expect(text()).not.toContain('Report received'); expect((el('Reason for report') as HTMLInputElement).value).toBe('Fictional concern');
    fail = false; await click('Send report'); expect(keys).toHaveLength(2); expect(keys[0]).toBe(keys[1]); expect(text()).toContain('Reference PP-AAAA1111');
    expect(el('Report conversation')).toBeNull(); // S-38 v4 G3: once reported, the Report action is replaced (no second report by tapping again)
    await act(async () => { root.unmount(); }); root = createRoot(host); await mount(client({ messages: [], blockedBy: null }, (n, a) => { if (n === 'submit_family_thread_report') keys.push(a.request_key_in); return { data: [{ reference: 'PP-BBBB2222', created_at: 'x', duplicate: false }], error: null }; }), 'parent');
    await click('Report conversation'); await type('Reason for report', 'Second concern'); await click('Send report'); expect(keys[2]).not.toBe(keys[0]);
  });
  it('F3 the report key resets when the reason text changes after a failure, and when the dialog is cancelled', async () => {
    const keys: string[] = [];
    await mount(client({ messages: [], blockedBy: null }, (n, a) => { if (n === 'submit_family_thread_report') keys.push(a.request_key_in); return { data: null, error: { message: 'x' } }; }), 'parent');
    await click('Report conversation'); await type('Reason for report', 'First reason'); await click('Send report'); await click('Send report'); expect(keys[1]).toBe(keys[0]);
    await type('Reason for report', 'Different reason'); await click('Send report'); expect(keys[2]).not.toBe(keys[0]);
    await click('Cancel'); await click('Report conversation'); expect((el('Reason for report') as HTMLInputElement).value).toBe('Different reason'); await click('Send report'); expect(keys[3]).not.toBe(keys[2]);
  });
});
