// @vitest-environment happy-dom
// Browserless INTERACTION test for the coach-unwell card: a partial cancel must not lose earlier failed notices (independent review P4 #7).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const rpc = vi.fn(); const cancelClass = vi.fn(); const loadClasses = vi.fn();
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));
vi.mock('../../src/classes/service', () => ({ cancelClass: (...a: unknown[]) => cancelClass(...a), loadClasses: (...a: unknown[]) => loadClasses(...a) }));
vi.mock('../../src/today/pushNotify', () => ({ notifyFamilies: async () => {} }));
import { UnwellCard } from '../../src/classes/UnwellCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const mk = (id: string, batch_id: string) => ({ id, batch_id, status: 'scheduled', attendance_revision: 0, starts_at: '2099-01-10T10:00:00Z' });
const ctx = (sessions: any[]) => ({ sessions, batches: [{ id: 'b1', name: 'Fictional Clay A' }, { id: 'b2', name: 'Fictional Clay B' }, { id: 'b3', name: 'Fictional Clay C' }], students: [], enrolments: [] });
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const click = async (l: string) => { const e = el(l); if (!e) throw new Error(`missing ${l}`); await act(async () => { e.click(); }); await tick(); };
beforeEach(async () => {
  rpc.mockReset(); cancelClass.mockReset(); loadClasses.mockReset(); document.body.innerHTML = '';
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<UnwellCard academy={{ id: 'a1', timezone: 'Asia/Kolkata' }} today="2099-01-10" />); }); await tick();
  await click('I am unwell: cancel a day and tell families'.replace(/^.*$/, 'I am unwell'));
});
afterEach(async () => { await act(async () => { root.unmount(); }); });

// P70: the day is now cancelled by one server call (cancel_classes_for_day, all or nothing), so a "partly done" cancel no longer exists on the client.
// What these tests protect stays: a later round never drops an earlier failed notice, and a retry reuses the same key.
const route = (send: () => unknown) => rpc.mockImplementation(async (name: string) => name === 'cancel_classes_for_day' ? { data: 1, error: null } : name === 'mark_class_notice_sent' ? { data: true, error: null } : send());
const sends = () => rpc.mock.calls.filter(c => c[0] === 'send_batch_announcement');
describe('UnwellCard retry list', () => {
  it('UN-RV keeps an earlier failed notice when a later day cancel also has a failed notice', async () => {
    // Round 1: class in b1 cancels, but its family notice fails.
    loadClasses.mockResolvedValueOnce(ctx([mk('s1', 'b1')])).mockResolvedValueOnce(ctx([{ ...mk('s1', 'b1'), status: 'cancelled' }]));
    route(() => ({ error: { message: 'down' } }));
    await click('Review classes and notices'); await click('Cancel classes and notify families');
    expect(el('Retry notices')).not.toBeNull();
    // Round 2: s2 (b2) cancels on the next day review; its notice also fails.
    loadClasses.mockResolvedValueOnce(ctx([mk('s2', 'b2')])).mockResolvedValueOnce(ctx([{ ...mk('s2', 'b2'), status: 'cancelled' }]));
    await click('Review classes and notices'); await click('Cancel classes and notify families');
    // Retry now succeeds: it must resend BOTH b1 (round 1) and b2 (round 2).
    rpc.mockReset(); route(() => ({ error: null }));
    await click('Retry notices');
    expect(sends().map(c => (c[1] as any).target_batch).sort()).toEqual(['b1', 'b2']);
    expect(cancelClass).not.toHaveBeenCalled();
  });

  it('W2-T8 a retry after a lost answer reuses the same key and a duplicate answer sends no second push', async () => {
    loadClasses.mockResolvedValueOnce(ctx([mk('s1', 'b1')])).mockResolvedValueOnce(ctx([{ ...mk('s1', 'b1'), status: 'cancelled' }]));
    route(() => { throw new Error('timeout'); });
    await click('Review classes and notices'); await click('Cancel classes and notify families');
    const first = (sends()[0][1] as any);
    rpc.mockReset(); route(() => ({ data: [{ announcement_id: 'x', duplicate: true, recipients: 3 }], error: null }));
    await click('Retry notices');
    const again = (sends()[0][1] as any);
    expect(sends()[0][0]).toBe('send_batch_announcement');
    expect(again.key_in).toBe(first.key_in); expect(again.target_batch).toBe('b1');
    expect(el('Retry notices')).toBeNull();
  });
});
