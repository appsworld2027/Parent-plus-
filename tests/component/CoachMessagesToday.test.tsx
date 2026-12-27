// @vitest-environment happy-dom
// DEF-B3: the Today card for parent messages: unread count, newest items, next action per item, empty/loading/failure/large states. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { CoachMessagesToday } from '../../src/messages/inboxToday';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const text = () => host.textContent ?? '';
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const row = (n: number, o: any = {}) => ({ link_id: `l${n}`, student_id: `s${n}`, student_name: `Child ${n} Fictional`, side: 'coach', last_sender: 'parent', last_body: `Message ${n}`, last_at: `2026-12-01T${String(10 + n).padStart(2, '0')}:00:00Z`, unread_count: 1, thread_open: true, ...o });
const client = (data: any, error: any = null) => ({ rpc: async () => ({ data, error }) }) as any;
const mount = async (c: any, onOpen = vi.fn(), limit?: number) => { await act(async () => { root.render(<CoachMessagesToday client={c} onOpen={onOpen} limit={limit} />); }); await tick(); return onOpen; };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('CoachMessagesToday', () => {
  it('shows the unread count, the newest first, and a next action for each item; tapping opens that thread', async () => {
    const open = await mount(client([row(1), row(2), row(3, { unread_count: 0 })]));
    expect(text()).toContain('2 unread messages from families'); expect(text().indexOf('Child 2')).toBeLessThan(text().indexOf('Child 1'));
    expect(text()).toContain("Reply to Child 2 Fictional's family"); expect(text()).toContain('Message 2'); expect(text()).not.toContain('Child 3');
    await act(async () => { el("Open messages from Child 2 Fictional's family")!.click(); }); expect(open).toHaveBeenCalledWith('l2', 's2');
  });
  it('singular wording for one unread message; an ended thread says it cannot be answered', async () => {
    await mount(client([row(1, { thread_open: false })])); expect(text()).toContain('1 unread message from families'); expect(text()).toContain('Messaging has ended'); expect(text()).not.toMatch(/Reply to/);
  });
  it('empty: nothing unread says so and offers no action', async () => { await mount(client([row(1, { unread_count: 0 })])); expect(text()).toContain('No new messages from families.'); expect(host.querySelectorAll('button').length).toBe(0); });
  it('large data: only the limit is listed and the rest is counted', async () => { await mount(client(Array.from({ length: 12 }, (_, i) => row(i + 1))), vi.fn(), 3); expect(text()).toContain('12 unread messages'); expect(text()).toContain('and 9 more'); expect(host.querySelectorAll('button').length).toBe(3); });
  it('failure shows a readable message with Try again, which reloads', async () => {
    let fail = true; const c = { rpc: async () => fail ? { data: null, error: { message: 'x' } } : { data: [row(1)], error: null } } as any; await mount(c);
    expect(text()).toContain('Messages could not be loaded.'); fail = false; await act(async () => { el('Try again')!.click(); }); await tick(); expect(text()).toContain('1 unread message');
  });
  it('privacy: parent-side rows are never shown on the coach card', async () => { await mount(client([row(1, { side: 'parent' })])); expect(text()).toContain('No new messages from families.'); });
  it('no client (signed out or not configured) fails closed with Sign in, not a blank and not the failure copy (ONB-R20, was: Messages could not be loaded)', async () => { await mount(null); expect(text()).toContain('Sign in to see your messages.'); expect(text()).not.toContain('Messages could not be loaded'); });
});
