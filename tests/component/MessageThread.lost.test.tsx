// @vitest-environment happy-dom
// QA-DEF-14604: when the answer to a private message is lost, the conversation is read before anything is claimed or sent again. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { MessageThread } from '../../src/messages/MessageThread';
import { seen } from '../../src/v6/shell/seen';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLInputElement;
const text = () => host.textContent ?? '', shown = (body: string) => [...host.querySelectorAll('*')].filter(n => !n.childElementCount && n.textContent === body && n.tagName !== 'TEXTAREA').length;
async function send(body?: string) { if (body) await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el('Message'), body); el('Message').dispatchEvent(new Event('input', { bubbles: true })); }); await act(async () => { el('Send message').click(); }); await tick(); }
/** `arrives`: the message is stored although its answer is lost. */
function backend(state: { arrives: boolean; lost: boolean; readable: boolean; rows?: any[] }) {
  const rows: any[] = state.rows ?? [], sent: string[] = [];
  const from = (t: string) => { const c: any = { select: () => c, eq: () => c, order: () => c, limit: () => c, maybeSingle: () => c, then: (f: any, g: any) => Promise.resolve(!state.readable ? { data: null, error: { message: 'TypeError: Failed to fetch' } } : { data: t === 'family_messages' ? [...rows].reverse() : null, error: null }).then(f, g) }; return c; };
  const rpc = async (n: string, a: any) => { if (n !== 'send_family_message') return { data: null, error: null }; sent.push(a.body_in); if (state.arrives) rows.push({ id: `m${rows.length}`, sender: 'coach', body: a.body_in, created_at: '2026-12-24T10:00:00Z' }); return state.lost ? { data: null, error: { message: 'TypeError: Failed to fetch' } } : { data: 'x', error: null }; };
  return { client: { from, rpc } as any, sent, rows };
}
const mount = async (c: any) => { await act(async () => { root.render(<MessageThread link="l1" role="coach" otherName="Fictional Parent" timezone="Asia/Kolkata" client={c} />); }); await tick(); };
beforeEach(() => { seen.forget(); /* what an earlier case left on its way is not this coach's */ host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); });

describe('a message whose answer was lost', () => {
  it('it had arrived: shown once, said to be saved, and the box is empty', async () => {
    const b = backend({ arrives: true, lost: true, readable: true }); await mount(b.client); await send('See you on Monday');
    expect(shown('See you on Monday')).toBe(1); expect(text()).toContain('Message saved.'); expect(el('Message').value).toBe(''); expect(b.sent.length).toBe(1);
  });
  it('the same words sent earlier do not count as this message', async () => {
    const b = backend({ arrives: false, lost: true, readable: true, rows: [{ id: 'old', sender: 'coach', body: 'Thank you', created_at: '2026-12-01T10:00:00Z' }] }); await mount(b.client); await send('Thank you');
    expect(text()).toContain('Your message did not arrive. It is kept here; try again.'); expect(el('Message').value).toBe('Thank you');
  });
  it('the conversation cannot be read either: not known; the next Send looks first and stores no second copy', async () => {
    const state = { arrives: true, lost: true, readable: true }, b = backend(state); await mount(b.client); state.readable = false; const saved = b.client.from; await send('See you on Monday');
    expect(text()).toContain('We don’t know yet if your message was saved.'); expect(text()).not.toContain('Nothing was changed or sent'); expect(saved).toBe(b.client.from);
    await send(); expect(b.sent.length).toBe(1); // still unreadable: nothing goes out
    state.readable = true; state.lost = false; await send(); expect(b.sent.length).toBe(1); expect(shown('See you on Monday')).toBe(1); expect(text()).toContain('Message saved.');
  });
  it('it had not arrived: the next Send sends it', async () => {
    const state = { arrives: false, lost: true, readable: false }, b = backend(state); state.readable = true; await mount(b.client); state.readable = false; await send('Hello'); state.readable = true; state.arrives = true; state.lost = false;
    await send(); expect(b.sent).toEqual(['Hello', 'Hello']); expect(shown('Hello')).toBe(1);
  });
  it('the coach taps Send again and leaves while the conversation is looked through: it goes once, as every sent chat message does (05-DECISIONS section 14, P308)', async () => {
    const state = { arrives: false, lost: true, readable: true }, b = backend(state); await mount(b.client); state.readable = false; await send('Hello'); Object.assign(state, { readable: true, arrives: true, lost: false });
    await act(async () => { el('Send message').click(); root.render(<></>); }); await tick(); expect(b.sent).toEqual(['Hello', 'Hello']); expect(b.rows.length).toBe(1);
  });
});
