// @vitest-environment happy-dom
// Browserless INTERACTION test for the coach-unwell card: cancelling sends nothing (S-33 v4); held notices from a partial cancel are never lost
// (independent review P4 #7) and each is sent once by the coach (W2-T8).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const rpc = vi.fn(); const cancelClass = vi.fn(); const loadClasses = vi.fn(); const markNoticeSent = vi.fn();
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));
vi.mock('../../src/classes/service', () => ({ cancelClass: (...a: unknown[]) => cancelClass(...a), loadClasses: (...a: unknown[]) => loadClasses(...a), markNoticeSent: (...a: unknown[]) => markNoticeSent(...a) }));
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
  rpc.mockReset(); cancelClass.mockReset(); loadClasses.mockReset(); markNoticeSent.mockReset(); document.body.innerHTML = '';
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<UnwellCard academy={{ id: 'a1', timezone: 'Asia/Kolkata' }} today="2099-01-10" />); }); await tick();
  await click('I am unwell: cancel a day and tell families'.replace(/^.*$/, 'I am unwell'));
});
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('UnwellCard held notices', () => {
  it('S-33 T3 cancelling sends no notice; each held notice names its class and waits for the coach', async () => {
    loadClasses.mockResolvedValueOnce(ctx([mk('s1', 'b1')])); cancelClass.mockResolvedValueOnce(undefined);
    await click('Review classes and notices'); await click('Cancel classes and notify families yourself');
    expect(rpc).not.toHaveBeenCalled();
    expect(host.textContent).toContain('1 class cancelled. No message went out: send each notice yourself below.');
    expect(el('Send notice to families of Fictional Clay A')).not.toBeNull();
  });
  it('UN-RV keeps an earlier held notice when a later cancel is only partly done; sending each reaches b1 and b2 only', async () => {
    loadClasses.mockResolvedValueOnce(ctx([mk('s1', 'b1')])); cancelClass.mockResolvedValueOnce(undefined);
    await click('Review classes and notices'); await click('Cancel classes and notify families yourself');
    loadClasses.mockResolvedValueOnce(ctx([mk('s2', 'b2'), mk('s3', 'b3')]));
    cancelClass.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('x'));
    await click('Review classes and notices'); await click('Cancel classes and notify families yourself');
    expect(host.textContent).toContain('1 of 2 classes were cancelled');
    expect(el('Send notice to families of Fictional Clay C')).toBeNull();
    rpc.mockResolvedValue({ data: [{ duplicate: false }], error: null });
    await click('Send notice to families of Fictional Clay A'); await click('Send notice to families of Fictional Clay B');
    expect(rpc.mock.calls.map(c => (c[1] as any).target_batch).sort()).toEqual(['b1', 'b2']);
    expect(markNoticeSent.mock.calls.map(c => c[0]).sort()).toEqual(['s1', 's2']);
    expect(host.querySelectorAll('[data-testid="unwell-held"]').length).toBe(0);
  });
  it('W2-T8 a retry after a lost answer reuses the same key, a duplicate answer sends no second push, and the class is marked sent once', async () => {
    loadClasses.mockResolvedValueOnce(ctx([mk('s1', 'b1')])); cancelClass.mockResolvedValueOnce(undefined);
    await click('Review classes and notices'); await click('Cancel classes and notify families yourself');
    rpc.mockRejectedValueOnce(new Error('timeout'));
    await click('Send notice to families of Fictional Clay A');
    expect(host.textContent).toContain('could not be sent'); expect(markNoticeSent).not.toHaveBeenCalled();
    const first = (rpc.mock.calls[0][1] as any);
    rpc.mockReset(); rpc.mockResolvedValue({ data: [{ announcement_id: 'x', duplicate: true, recipients: 3 }], error: null });
    await click('Send notice to families of Fictional Clay A');
    const again = (rpc.mock.calls[0][1] as any);
    expect(rpc.mock.calls[0][0]).toBe('send_batch_announcement');
    expect(again.key_in).toBe(first.key_in); expect(again.target_batch).toBe('b1');
    expect(markNoticeSent).toHaveBeenCalledTimes(1);
    expect(el('Send notice to families of Fictional Clay A')).toBeNull();
  });
  it('S-33 T1 "I cannot teach today" reviews today at once without typing a date', async () => {
    await act(async () => { root.unmount(); }); host.innerHTML = ''; root = createRoot(host);
    loadClasses.mockResolvedValueOnce(ctx([mk('s1', 'b1')]));
    await act(async () => { root.render(<UnwellCard academy={{ id: 'a1', timezone: 'Asia/Kolkata' }} today="2099-01-10" />); }); await tick();
    await click('I cannot teach today');
    expect(loadClasses).toHaveBeenCalledWith('a1', '2099-01-10', 'Asia/Kolkata');
    expect(host.querySelector('[data-testid="unwell-preview"]')?.textContent).toContain('1 class will be cancelled');
  });
});
