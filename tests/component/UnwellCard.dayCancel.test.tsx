// @vitest-environment happy-dom
// S-33 / S-34 (P70, v4 view `unwell`): "I cannot teach today" lists the classes left today; "Cancel today’s classes" cancels them with ONE server call
// (cancel_classes_for_day, all or nothing) and sends NOTHING. Then "Send each notice yourself.": one in-app notice per batch, and each class of that
// batch is recorded as told (mark_class_notice_sent) only after its notice went out. Fictional data; the client is mocked.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
type Res = { data?: unknown; error: { message: string; code?: string } | null };
const rpc = vi.fn(); const loadClasses = vi.fn(); const notify = vi.fn();
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));
vi.mock('../../src/classes/service', () => ({ loadClasses: (...a: unknown[]) => loadClasses(...a) }));
vi.mock('../../src/today/pushNotify', () => ({ notifyFamilies: (...a: unknown[]) => notify(...a) }));
import { UnwellCard } from '../../src/classes/UnwellCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const mk = (id: string, batch_id: string, status = 'scheduled', at = '2099-01-10T10:00:00Z') => ({ id, batch_id, status, attendance_revision: 0, starts_at: at, ends_at: at.replace('T10', 'T11') });
const ctx = (sessions: any[]) => ({ sessions, batches: [{ id: 'b1', name: 'Fictional Clay A' }, { id: 'b2', name: 'Fictional Clay B' }], students: [], enrolments: [] });
let root: Root, host: HTMLElement; let answers: Record<string, (args: any) => Res>;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const click = async (l: string) => { const e = el(l); if (!e) throw new Error(`missing ${l}`); await act(async () => { e.click(); }); await tick(); };
const calls = (name: string) => rpc.mock.calls.filter(c => c[0] === name).map(c => c[1] as any);
const text = () => host.textContent ?? '';
const msg = () => host.querySelector('[data-testid="unwell-message"]')?.textContent ?? '';
const three = [mk('s1', 'b1'), mk('s2', 'b1', 'scheduled', '2099-01-10T12:00:00Z'), mk('s3', 'b2')];
const open = async (before: any[], after?: any[]) => {
  loadClasses.mockResolvedValueOnce(ctx(before)); if (after) loadClasses.mockResolvedValueOnce(ctx(after));
  await act(async () => { root.render(<UnwellCard academy={{ id: 'a1', timezone: 'Asia/Kolkata' }} today="2099-01-10" />); }); await tick();
  await click('I cannot teach today');
};
beforeEach(() => {
  rpc.mockReset(); loadClasses.mockReset(); notify.mockReset(); document.body.innerHTML = '';
  answers = { cancel_classes_for_day: () => ({ data: 3, error: null }), send_batch_announcement: () => ({ data: [{ duplicate: false }], error: null }), mark_class_notice_sent: () => ({ data: true, error: null }) };
  rpc.mockImplementation(async (name: string, args: unknown) => (answers[name] ?? (() => ({ error: { code: 'PGRST202', message: `not in this database: ${name}` } })))(args));
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2099-01-10T02:00:00Z'));
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });

describe('I cannot teach today (S-33, v4 wording)', () => {
  it('the opener and heading read "I cannot teach today" with no health word, and the classes left today are listed on open', async () => {
    await open(three);
    expect(text()).toContain('One action for every class left today. No reason about your health is shared.');
    const preview = host.querySelector('[data-testid="unwell-preview"]')?.textContent ?? '';
    expect(preview).toContain('3 classes will be cancelled. No message goes out until you send it.');
    expect(preview).toContain('Fictional Clay A'); expect(preview).toContain('Fictional Clay B');
    expect(text()).not.toMatch(/\b(unwell|ill|sick|health detail)\b/i);
    expect(loadClasses).toHaveBeenCalledWith('a1', '2099-01-10', 'Asia/Kolkata');
  });
  it('with no class left today it says so and offers no cancel', async () => {
    await open([mk('s1', 'b1', 'cancelled')]);
    expect(msg()).toContain('No classes left to cancel today.'); expect(el('Cancel today’s classes')).toBeNull();
  });
  it('a failed load changes nothing and says so', async () => {
    loadClasses.mockRejectedValueOnce(new Error('offline'));
    await act(async () => { root.render(<UnwellCard academy={{ id: 'a1', timezone: 'Asia/Kolkata' }} today="2099-01-10" />); }); await tick();
    await click('I cannot teach today');
    expect(msg()).toContain('could not load'); expect(el('Cancel today’s classes')).toBeNull();
  });
});

describe('Cancel today’s classes: one call, nothing sent (S-33 T3, S-34)', () => {
  it('cancels the day with one cancel_classes_for_day call and sends no notice at cancel time', async () => {
    await open(three, three.map(s => ({ ...s, status: 'cancelled' })));
    await click('Cancel today’s classes');
    expect(calls('cancel_classes_for_day')).toEqual([{ target_academy: 'a1', day: '2099-01-10' }]);
    expect(calls('send_batch_announcement')).toHaveLength(0); expect(calls('mark_class_notice_sent')).toHaveLength(0); expect(notify).not.toHaveBeenCalled();
    expect(text()).toContain('Today is cancelled'); expect(text()).toContain('Send each notice yourself.');
    expect(msg()).toContain('3 classes cancelled. No family has been told yet.');
    expect(el('Send notice to Fictional Clay A families')).not.toBeNull(); expect(el('Send notice to Fictional Clay B families')).not.toBeNull();
  });
  it('fails closed: a refused day cancel cancels nothing, tells no family and marks nothing', async () => {
    answers.cancel_classes_for_day = () => ({ error: { code: '42501', message: 'Workspace unavailable' } });
    await open([mk('s1', 'b1')]);
    await click('Cancel today’s classes');
    expect(calls('send_batch_announcement')).toHaveLength(0); expect(calls('mark_class_notice_sent')).toHaveLength(0);
    expect(msg()).toContain('No class was cancelled and no family was told.'); expect(text()).not.toContain('Today is cancelled');
  });
  it('lists a notice for every class the server actually cancelled, even one not in the list, and never one cancelled earlier', async () => {
    answers.cancel_classes_for_day = () => ({ data: 2, error: null });
    await open([mk('s0', 'b2', 'cancelled'), mk('s1', 'b1')], [mk('s0', 'b2', 'cancelled'), mk('s1', 'b1', 'cancelled'), mk('s9', 'b1', 'cancelled', '2099-01-10T08:00:00Z')]);
    await click('Cancel today’s classes');
    expect(el('Send notice to Fictional Clay A families')).not.toBeNull(); expect(el('Send notice to Fictional Clay B families')).toBeNull();
    await click('Send notice to Fictional Clay A families');
    expect(calls('mark_class_notice_sent').map(a => a.target_session).sort()).toEqual(['s1', 's9']);
  });
  it('when the reload after the cancel fails, the listed classes are used and the coach is told to check Schedule if the count differs', async () => {
    answers.cancel_classes_for_day = () => ({ data: 2, error: null });
    loadClasses.mockResolvedValueOnce(ctx([mk('s1', 'b1')])).mockRejectedValueOnce(new Error('offline'));
    await act(async () => { root.render(<UnwellCard academy={{ id: 'a1', timezone: 'Asia/Kolkata' }} today="2099-01-10" />); }); await tick();
    await click('I cannot teach today'); await click('Cancel today’s classes');
    expect(msg()).toContain('Open Schedule to check'); expect(el('Send notice to Fictional Clay A families')).not.toBeNull();
  });
});

describe('Send each notice yourself (S-34 T2/T3)', () => {
  it('one tap sends one in-app notice for the batch, then records each of its classes as told; the button is then gone', async () => {
    await open(three, three.map(s => ({ ...s, status: 'cancelled' })));
    await click('Cancel today’s classes'); await click('Send notice to Fictional Clay A families');
    const sent = calls('send_batch_announcement'); expect([...new Set(sent.map(a => a.target_batch))]).toEqual(['b1']); expect(new Set(sent.map(a => a.key_in)).size).toBe(1); // asked once for each class, under one key: one message
    expect(calls('mark_class_notice_sent').map(a => a.target_session).sort()).toEqual(['s1', 's2']);
    expect(el('Send notice to Fictional Clay A families')).toBeNull(); expect(text()).toContain('Sent in Parent Plus.');
    expect(calls('send_batch_announcement').map(a => a.message).join(' ')).not.toMatch(/\b(unwell|ill|sick|fever|health)\b/i);
  });
  it('a failed send marks nothing, says so, and a retry reuses the same key; a duplicate answer sends no second push', async () => {
    answers.send_batch_announcement = () => ({ error: { code: '55000', message: 'down' } });
    await open(three, three.map(s => ({ ...s, status: 'cancelled' })));
    await click('Cancel today’s classes'); await click('Send notice to Fictional Clay B families');
    expect(calls('mark_class_notice_sent')).toHaveLength(0); expect(text()).toContain('Could not send. Nothing was marked as sent.');
    answers.send_batch_announcement = () => ({ data: [{ duplicate: true }], error: null });
    await click('Send notice to Fictional Clay B families');
    const keys = calls('send_batch_announcement').map(a => a.key_in); expect(keys).toHaveLength(2); expect(keys[1]).toBe(keys[0]);
    expect(notify).not.toHaveBeenCalled(); expect(calls('mark_class_notice_sent').map(a => a.target_session)).toEqual(['s3']);
  });
  it('a mark failure never hides that the family was told', async () => {
    answers.mark_class_notice_sent = () => ({ error: { message: 'down' } });
    await open([mk('s1', 'b1')], [mk('s1', 'b1', 'cancelled')]); answers.cancel_classes_for_day = () => ({ data: 1, error: null });
    await click('Cancel today’s classes'); await click('Send notice to Fictional Clay A families');
    expect(text()).toContain('Sent in Parent Plus.'); expect(notify).toHaveBeenCalledTimes(1);
  });
  it('nobody is connected: it is said, and no class is marked as told (QA-DEF-13788)', async () => {
    answers.send_batch_announcement = () => ({ data: [{ duplicate: false, recipients: 0 }], error: null }); await open([mk('s1', 'b1')], [mk('s1', 'b1', 'cancelled')]); answers.cancel_classes_for_day = () => ({ data: 1, error: null });
    await click('Cancel today’s classes'); await click('Send notice to Fictional Clay A families'); expect(text()).toContain('nobody has been told'); expect(text()).not.toContain('Sent in Parent Plus.'); expect(calls('mark_class_notice_sent')).toEqual([]); expect(notify).not.toHaveBeenCalled();
  });
  it('the same day cancelled a second time is a new message (QA-DEF-13782)', async () => {
    const once = async () => { await open([mk('s1', 'b1')], [mk('s1', 'b1', 'cancelled')]); await click('Cancel today’s classes'); await click('Send notice to Fictional Clay A families'); }; answers.cancel_classes_for_day = () => ({ data: 1, error: null });
    await once(); await act(async () => { root.unmount(); }); root = createRoot(host); vi.setSystemTime(new Date('2099-01-10T02:05:00Z')); await once(); const [a, b] = calls('send_batch_announcement'); expect(b.message).toBe(a.message); expect(b.key_in).not.toBe(a.key_in);
  });
});
describe('the answer to "Cancel today’s classes" is lost (QA-DEF-13787)', () => {
  beforeEach(() => { answers.cancel_classes_for_day = () => ({ error: { message: 'Failed to fetch' } }); });
  it('the classes are cancelled: the notices are offered', async () => { await open(three, three.map(s => ({ ...s, status: 'cancelled' }))); await click('Cancel today’s classes'); expect(text()).toContain('Today is cancelled'); expect(msg()).toBe('3 classes cancelled. No family has been told yet.'); expect(el('Send notice to Fictional Clay A families')).not.toBeNull(); });
  it('they are not: it says so, and the button stays', async () => { await open([mk('s1', 'b1')], [mk('s1', 'b1')]); await click('Cancel today’s classes'); expect(msg()).toContain('No class was cancelled'); expect(el('Cancel today’s classes')).not.toBeNull(); });
  it('nothing can be read either: it does not say that nothing happened; the next press finds the cancelled classes, without one another phone has told', async () => {
    await open(three); loadClasses.mockRejectedValueOnce(new Error('offline')); await click('Cancel today’s classes'); expect(msg()).toContain('We cannot see yet'); expect(msg()).not.toContain('No class was cancelled');
    answers.cancel_classes_for_day = () => ({ data: 0, error: null }); loadClasses.mockResolvedValueOnce(ctx([{ ...three[0], status: 'cancelled' }, three[1], { ...three[2], status: 'cancelled', notice_state: 'sent' }].map(x => x as any))); await click('Cancel today’s classes');
    expect(el('Send notice to Fictional Clay A families')).not.toBeNull(); expect(el('Send notice to Fictional Clay B families')).toBeNull(); expect(msg()).toBe('1 class cancelled. No family has been told yet.');
  });
});
it('a class that has had its ten messages of this hour: said, and no advice to send another (QA-DEF-13791)', async () => {
  answers.send_batch_announcement = () => ({ error: { code: '54000', message: 'Too many messages to this batch. Try again later.' } });
  await open(three, three.map(x => ({ ...x, status: 'cancelled' }))); await click('Cancel today’s classes'); await click('Send notice to Fictional Clay A families');
  expect(msg()).toBe('This class has had too many messages in a short time, so this one was not sent. Please try again later. If it cannot wait, call the parents.');
});
