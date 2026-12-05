// @vitest-environment happy-dom
// S-39 coach screen: recipient count, unconnected children, send once, retry failed only, text kept on failure.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { AnnounceSendCard } from '../../../../src/messages/AnnounceSendCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, e.tagName === 'TEXTAREA' ? 'value' : 'value')!.set; const proto = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const aud = [{ student_id: 'a', student_name: 'Ria Shah', connected: true }, { student_id: 'b', student_name: 'Ben Rao', connected: true }, { student_id: 'c', student_name: 'Cal Nair', connected: false }];
const mount = async (rpc: ((n: string, a: any) => any) | null) => { await act(async () => { root.render(<AnnounceSendCard batch="b1" client={rpc ? ({ rpc: async (n: string, a: any) => rpc(n, a) } as any) : null} />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('AnnounceSendCard (S-39)', () => {
  it('shows recipient count and unconnected children before sending', async () => {
    await mount((n) => n === 'announcement_audience' ? { data: aud, error: null } : { data: null, error: null });
    expect(text()).toContain('2 families will be told'); expect(text()).toContain('1 child has no connected parent'); expect(text()).toContain('Cal Nair');
  });
  it('refuses empty text and child names without a send call', async () => {
    const calls: string[] = []; await mount((n) => { calls.push(n); return n === 'announcement_audience' ? { data: aud, error: null } : { data: null, error: null }; });
    await click('Send announcement'); expect(text()).toContain('Write a message first.');
    await type('Announcement text', 'Ria please bring a cloth'); await click('Send announcement'); expect(text()).toContain('cannot name a child');
    expect(calls.filter(c => c === 'send_batch_announcement')).toEqual([]);
  });
  it('sends once with a key; a double tap sends one call; says families are told in the app', async () => {
    const calls: any[] = []; await mount((n, a) => { calls.push([n, a]); return n === 'announcement_audience' ? { data: aud, error: null } : { data: [{ announcement_id: 'an1', duplicate: false, recipients: 2 }], error: null }; });
    await type('Announcement text', 'Class starts at 5 pm sharp'); await act(async () => { el('Send announcement')!.click(); el('Send announcement')!.click(); }); await tick();
    const sends = calls.filter(c => c[0] === 'send_batch_announcement'); expect(sends.length).toBe(1); expect(sends[0][1].message).toBe('Class starts at 5 pm sharp'); expect(typeof sends[0][1].key_in).toBe('string');
    expect(text()).toContain('Sent to 2 families in the app'); expect(el('Send announcement')?.getAttribute('aria-disabled')).toBe('true');
  });
  it('a failed send keeps the text and reuses the same key on retry', async () => {
    const keys: string[] = []; let fail = true; await mount((n, a) => { if (n === 'announcement_audience') return { data: aud, error: null }; keys.push(a.key_in); return fail ? { data: null, error: { message: 'x' } } : { data: [{ announcement_id: 'an1', duplicate: true, recipients: 2 }], error: null }; });
    await type('Announcement text', 'Holiday on Friday'); await click('Send announcement'); expect(text()).toContain('Could not send. Your text is kept.'); expect((el('Announcement text') as HTMLTextAreaElement).value).toBe('Holiday on Friday');
    fail = false; await click('Send announcement'); expect(keys.length).toBe(2); expect(keys[0]).toBe(keys[1]); expect(text()).toContain('already sent');
  });
  it('retry failed only calls the retry RPC for that announcement', async () => {
    const calls: any[] = []; await mount((n, a) => { calls.push([n, a]); return n === 'announcement_audience' ? { data: aud, error: null } : n === 'send_batch_announcement' ? { data: [{ announcement_id: 'an1', duplicate: false, recipients: 2 }], error: null } : { data: 1, error: null }; });
    await type('Announcement text', 'Bring water'); await click('Send announcement'); await click('Retry failed deliveries');
    expect(calls.filter(c => c[0] === 'retry_failed_announcement')).toEqual([['retry_failed_announcement', { announcement: 'an1' }]]); expect(text()).toContain('1 delivery queued again');
  });
  it('no families, audience failure and offline are honest', async () => {
    await mount((n) => n === 'announcement_audience' ? { data: [], error: null } : { data: null, error: null }); expect(text()).toContain('No children in this class yet.');
    await act(async () => { root.unmount(); }); root = createRoot(host); await mount((n) => ({ data: null, error: { message: 'x' } })); expect(text()).toContain('Could not load who will receive this. Nothing was sent.');
    await act(async () => { root.unmount(); }); root = createRoot(host); await mount(null); expect(text()).toContain('Not available right now.');
  });
});
