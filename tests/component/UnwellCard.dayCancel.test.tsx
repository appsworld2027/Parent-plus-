// @vitest-environment happy-dom
// S-33 / S-34 (P70): the unwell card cancels the whole day in ONE server call (cancel_classes_for_day, all or nothing) and records each told class with
// mark_class_notice_sent, only after its family notice went out. Fictional data; the client is mocked.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
type Res = { data?: unknown; error: { message: string } | null };
const rpc = vi.fn(); const cancelClass = vi.fn(); const loadClasses = vi.fn();
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));
vi.mock('../../src/classes/service', () => ({ cancelClass: (...a: unknown[]) => cancelClass(...a), loadClasses: (...a: unknown[]) => loadClasses(...a) }));
vi.mock('../../src/today/pushNotify', () => ({ notifyFamilies: async () => {} }));
import { UnwellCard } from '../../src/classes/UnwellCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const mk = (id: string, batch_id: string, status = 'scheduled', at = '2099-01-10T10:00:00Z') => ({ id, batch_id, status, attendance_revision: 0, starts_at: at, ends_at: at.replace('T10', 'T11') });
const ctx = (sessions: any[]) => ({ sessions, batches: [{ id: 'b1', name: 'Fictional Clay A' }, { id: 'b2', name: 'Fictional Clay B' }], students: [], enrolments: [] });
let root: Root, host: HTMLElement; let answers: Record<string, (args: any) => Res>;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const click = async (l: string) => { const e = el(l); if (!e) throw new Error(`missing ${l}`); await act(async () => { e.click(); }); await tick(); };
const calls = (name: string) => rpc.mock.calls.filter(c => c[0] === name).map(c => c[1] as any);
const text = () => host.querySelector('[data-testid="unwell-message"]')?.textContent ?? '';
beforeEach(async () => {
  rpc.mockReset(); cancelClass.mockReset(); loadClasses.mockReset(); document.body.innerHTML = '';
  answers = { cancel_classes_for_day: () => ({ data: 3, error: null }), send_batch_announcement: () => ({ data: [{ duplicate: false }], error: null }), mark_class_notice_sent: () => ({ data: true, error: null }) };
  rpc.mockImplementation(async (name: string, args: unknown) => (answers[name] ?? (() => ({ error: { message: `unexpected ${name}` } })))(args));
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<UnwellCard academy={{ id: 'a1', timezone: 'Asia/Kolkata' }} today="2099-01-10" />); }); await tick();
  await click('I am unwell');
});
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('UnwellCard whole-day cancel (S-33, S-34)', () => {
  it('cancels the day with one cancel_classes_for_day call and never cancels class by class', async () => {
    const before = [mk('s1', 'b1'), mk('s2', 'b1', 'scheduled', '2099-01-10T12:00:00Z'), mk('s3', 'b2')];
    loadClasses.mockResolvedValueOnce(ctx(before)).mockResolvedValueOnce(ctx(before.map(s => ({ ...s, status: 'cancelled' }))));
    await click('Review classes and notices'); await click('Cancel classes and notify families');
    expect(calls('cancel_classes_for_day')).toEqual([{ target_academy: 'a1', day: '2099-01-10' }]);
    expect(cancelClass).not.toHaveBeenCalled();
    expect(calls('send_batch_announcement').map(a => a.target_batch).sort()).toEqual(['b1', 'b2']);
    expect(text()).toContain('3 classes cancelled and every affected family was notified.');
  });

  it('marks each class as told only after its batch notice is sent; a failed batch is marked after a successful retry', async () => {
    const before = [mk('s1', 'b1'), mk('s2', 'b1', 'scheduled', '2099-01-10T12:00:00Z'), mk('s3', 'b2')];
    loadClasses.mockResolvedValueOnce(ctx(before)).mockResolvedValueOnce(ctx(before.map(s => ({ ...s, status: 'cancelled' }))));
    answers.send_batch_announcement = (a: any) => a.target_batch === 'b2' ? { error: { message: 'down' } } : { data: [{ duplicate: false }], error: null };
    await click('Review classes and notices'); await click('Cancel classes and notify families');
    expect(calls('mark_class_notice_sent').map(a => a.target_session).sort()).toEqual(['s1', 's2']);
    expect(el('Retry notices')).not.toBeNull();
    answers.send_batch_announcement = () => ({ data: [{ duplicate: true }], error: null });
    await click('Retry notices');
    expect(calls('mark_class_notice_sent').map(a => a.target_session).sort()).toEqual(['s1', 's2', 's3']);
  });

  it('fails closed: when the day cancel is refused nothing is cancelled, no family is told and nothing is marked', async () => {
    loadClasses.mockResolvedValueOnce(ctx([mk('s1', 'b1')]));
    answers.cancel_classes_for_day = () => ({ error: { message: 'Workspace unavailable' } });
    await click('Review classes and notices'); await click('Cancel classes and notify families');
    expect(calls('send_batch_announcement')).toHaveLength(0); expect(calls('mark_class_notice_sent')).toHaveLength(0);
    expect(text()).toContain('No class was cancelled and no family was told.');
  });

  it('tells the families of every class the server actually cancelled, even one not in the preview', async () => {
    loadClasses.mockResolvedValueOnce(ctx([mk('s1', 'b1')]))
      .mockResolvedValueOnce(ctx([mk('s1', 'b1', 'cancelled'), mk('s9', 'b2', 'cancelled', '2099-01-10T08:00:00Z')]));
    answers.cancel_classes_for_day = () => ({ data: 2, error: null });
    await click('Review classes and notices'); await click('Cancel classes and notify families');
    expect(calls('send_batch_announcement').map(a => a.target_batch).sort()).toEqual(['b1', 'b2']);
    expect(calls('mark_class_notice_sent').map(a => a.target_session).sort()).toEqual(['s1', 's9']);
    expect(text()).toContain('2 classes cancelled');
  });

  it('a class already cancelled before the day cancel is not told again', async () => {
    loadClasses.mockResolvedValueOnce(ctx([mk('s0', 'b2', 'cancelled'), mk('s1', 'b1')]))
      .mockResolvedValueOnce(ctx([mk('s0', 'b2', 'cancelled'), mk('s1', 'b1', 'cancelled')]));
    answers.cancel_classes_for_day = () => ({ data: 1, error: null });
    await click('Review classes and notices'); await click('Cancel classes and notify families');
    expect(calls('send_batch_announcement').map(a => a.target_batch)).toEqual(['b1']);
    expect(calls('mark_class_notice_sent').map(a => a.target_session)).toEqual(['s1']);
  });

  it('when the reload after the cancel fails, the reviewed preview is used and the coach is told to check Schedule if the count differs', async () => {
    loadClasses.mockResolvedValueOnce(ctx([mk('s1', 'b1')])).mockRejectedValueOnce(new Error('offline'));
    answers.cancel_classes_for_day = () => ({ data: 2, error: null });
    await click('Review classes and notices'); await click('Cancel classes and notify families');
    expect(calls('send_batch_announcement').map(a => a.target_batch)).toEqual(['b1']);
    expect(text()).toContain('Open Schedule to check');
  });

  it('a mark failure never hides that families were told', async () => {
    loadClasses.mockResolvedValueOnce(ctx([mk('s1', 'b1')])).mockResolvedValueOnce(ctx([mk('s1', 'b1', 'cancelled')]));
    answers.cancel_classes_for_day = () => ({ data: 1, error: null }); answers.mark_class_notice_sent = () => ({ error: { message: 'down' } });
    await click('Review classes and notices'); await click('Cancel classes and notify families');
    expect(text()).toContain('1 class cancelled and every affected family was notified.');
    expect(el('Retry notices')).toBeNull();
  });
});
