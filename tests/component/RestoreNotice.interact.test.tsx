// @vitest-environment happy-dom
// QA-DEF-2602 (S-34): Restore sends nothing by itself. It says "Restored. No duplicate class was created." and, when families had been told
// about the cancel, offers a coach-chosen notice that the class is on again, sent once through send_batch_announcement with a per-class key.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
const fake = vi.hoisted(() => ({ rpc: [] as { name: string; args: any }[], sendResult: { data: [{ duplicate: false }], error: null } as any, /** The one-step function of 202612251800; null: a database without it. */ tell: null as any }));
const loadClasses = vi.fn(); const loadScheduleOverview = vi.fn(); const saveClass = vi.fn();
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: async (name: string, args: any) => { fake.rpc.push({ name, args }); if (name === 'tell_class_families') return fake.tell ? fake.tell(args) : { data: null, error: { code: 'PGRST202' } }; return name === 'send_batch_announcement' ? fake.sendResult : { data: null, error: null }; }, from: vi.fn() } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/class-media/ClassMediaPanel', () => ({ ClassMediaPanel: () => null }));
vi.mock('../../src/safety/ClassSafetyCard', () => ({ ClassSafetyCard: () => null }));
vi.mock('../../src/classshare/ClassCloseKit', () => ({ ClassCloseKit: () => null }));
vi.mock('../../src/today/pushNotify', () => ({ notifyFamilies: async () => {} }));
vi.mock('../../src/classes/service', async importOriginal => ({ ...(await importOriginal<object>()),
  loadClasses: (...a: unknown[]) => loadClasses(...a), loadScheduleOverview: (...a: unknown[]) => loadScheduleOverview(...a), saveClass: (...a: unknown[]) => saveClass(...a) }));
import { ClassesScreen } from '../../src/classes/ClassesScreen';
import { ActionFeedback, FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const academy = { id: 'a1', name: 'Fictional Academy', timezone: 'Asia/Kolkata' } as any;
const session = (over: object = {}) => ({ id: 's1', batch_id: 'b1', starts_at: '2026-12-31T14:30:00Z', ends_at: '2026-12-31T15:30:00Z', room: 'Studio 2', status: 'cancelled', cancel_reason: 'Heavy rain', notice_state: 'sent', attendance_revision: 0, ...over });
const context = (sessions: object[]) => ({ sessions, batches: [{ id: 'b1', name: 'Fictional Clay', room: 'Studio 2', archived_at: null }],
  students: [{ id: 'k1', name: 'Fictional Ria', archived_at: null }], enrolments: [{ student_id: 'k1', batch_id: 'b1', starts_on: '2026-01-01', ends_on: null }] });
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const text = () => host.textContent ?? '';
const button = (pattern: RegExp) => [...host.querySelectorAll('[role="button"]')].find(node => pattern.test(node.getAttribute('aria-label') ?? node.textContent ?? '')) as HTMLElement | undefined;
const press = async (pattern: RegExp) => { const node = button(pattern); if (!node) throw new Error(`missing ${pattern}`); await act(async () => { node.click(); }); await tick(); };
const sends = () => fake.rpc.filter(r => r.name === 'post_batch_announcement' || r.name === 'send_batch_announcement');
async function mount(s: object, name = 'Fictional Clay') {
  const plain = context, context_ = (list: object[]) => { const c = plain(list); return { ...c, batches: c.batches.map(b => ({ ...b, name })), students: name === 'Fictional Clay' ? c.students : [{ id: 'k1', name: 'Ria', archived_at: null }] }; };
  loadClasses.mockResolvedValue(context_([s])); loadScheduleOverview.mockResolvedValue([s]);
  saveClass.mockImplementation(async () => { loadClasses.mockResolvedValue(context_([{ ...s, status: 'scheduled', cancel_reason: null, notice_state: null }])); });
  await act(async () => { root.render(<FeedbackProvider><ClassesScreen academy={academy} owner="o1" initialBatch={undefined} onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /><ActionFeedback /></FeedbackProvider>); }); await tick();
  // jump to 31 Dec
  await press(/^Jump to a date$/).catch(() => undefined);
}
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-31T04:00:00Z')); fake.rpc = []; fake.tell = null; fake.sendResult = { data: [{ duplicate: false }], error: null };
  [loadClasses, loadScheduleOverview, saveClass].forEach(f => f.mockReset()); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });

describe('QA-DEF-2602 restore a cancelled class', () => {
  it('RST-N-01 restore sends nothing and says "Restored. No duplicate class was created."', async () => {
    await mount(session());
    await press(/^Restore class Fictional Clay at 20:00$/);
    expect(saveClass).toHaveBeenCalledTimes(1); expect(sends()).toEqual([]);
    expect(text()).toContain('Restored. No duplicate class was created.'); expect(text()).not.toContain('could not be sent');
  });
  it('RST-N-02 families told about the cancel: a coach-chosen button sends "on again" once with a per-class key', async () => {
    await mount(session());
    await press(/^Restore class Fictional Clay at 20:00$/);
    await press(/^Tell families the class is on again$/);
    expect(sends()).toHaveLength(1); expect(sends()[0].name).toBe('send_batch_announcement');
    expect(sends()[0].args.message).toMatch(/is on again\./); expect(typeof sends()[0].args.key_in).toBe('string');
    expect(button(/^Tell families the class is on again$/)).toBeUndefined();
  });
  it('RST-N-20 moved on another phone after it was restored here: the offered words name the time it has now (P306)', async () => {
    await mount(session()); const moved = session({ status: 'scheduled', cancel_reason: null, notice_state: null, starts_at: '2026-12-31T15:30:00Z', ends_at: '2026-12-31T16:30:00Z' }); saveClass.mockImplementation(async () => { loadClasses.mockResolvedValue(context([moved])); });
    await press(/^Restore class Fictional Clay at 20:00$/); await press(/^Tell families the class is on again$/); expect(sends()[0].args.message).toContain('9 PM'); expect(sends()[0].args.message).not.toContain('8 PM');
  });
  it('RST-N-03 a repeat cycle (server says duplicate) is not reported as a failure', async () => {
    fake.sendResult = { data: [{ duplicate: true }], error: null };
    await mount(session());
    await press(/^Restore class Fictional Clay at 20:00$/); await press(/^Tell families the class is on again$/);
    expect(text()).not.toContain('could not be sent');
  });
  it('RST-N-04 families never told about the cancel: no "on again" notice is offered', async () => {
    await mount(session({ notice_state: 'not_sent' }));
    await press(/^Restore class Fictional Clay at 20:00$/);
    expect(button(/^Tell families the class is on again$/)).toBeUndefined(); expect(sends()).toEqual([]);
  });
  it('RST-N-05 a failed send keeps the button and says families have not been told', async () => {
    fake.sendResult = { data: null, error: { code: '42501' } };
    await mount(session());
    await press(/^Restore class Fictional Clay at 20:00$/); await press(/^Tell families the class is on again$/);
    expect(text()).toContain('families have not been told'); expect(button(/^Tell families the class is on again$/)).toBeTruthy();
  });
  it('RST-N-06 the page is loaded again after the restore: the class still offers to tell families, once (QA-DEF-13752)', async () => {
    await mount(session({ status: 'scheduled', cancel_reason: null, notice_state: 'not_sent', cancel_told: true }));
    expect(text()).toContain('Families were told this class was cancelled.'); await press(/^Tell families the class is on again$/);
    expect(sends()).toHaveLength(1); expect(sends()[0].args.message).toMatch(/is on again\./); expect(button(/^Tell families the class is on again$/)).toBeUndefined();
  });
  it('RST-N-09 a class named after a child: families do not read that name in it', async () => {
    await mount(session({ status: 'scheduled', cancel_reason: null, notice_state: 'not_sent', cancel_told: true }), 'Ria and friends'); await press(/^Tell families the class is on again$/);
    expect(sends()).toHaveLength(1); expect(sends()[0].args.message).not.toContain('Ria');
  });
  it('RST-N-21 cancelled with a word that may be a child’s name: the same words are not offered again, and the way that works is said (QA-DEF-13726)', async () => {
    fake.tell = () => ({ data: null, error: { code: '22023', message: 'A message to a class cannot name a child. Take the name out.' } });
    await mount(session({ cancel_reason: 'Rohan has the keys', notice_state: 'not_sent' })); await press(/^Send notice/);
    expect(button(/^Send notice/)).toBeUndefined(); expect(text()).toContain('Restore this class, then cancel it again with other words.'); expect(button(/^Restore class Fictional Clay/)).toBeTruthy();
    // Restored and cancelled again: these are other words, so they may be sent.
    await press(/^Restore class Fictional Clay at 20:00$/); expect(text()).not.toContain('Restore this class, then');
  });
  it('RST-N-22 too many messages for now: sending can be tried again later (QA-DEF-13726)', async () => {
    fake.tell = () => ({ data: null, error: { code: '54000', message: 'Too many messages' } });
    await mount(session({ notice_state: 'not_sent' })); await press(/^Send notice/); expect(button(/^Send notice/)).toBeTruthy(); expect(text()).not.toContain('Restore this class, then');
  });
  it('RST-N-07 nothing is offered where families were told since, never heard of it, only a move is untold, or the time has gone', async () => {
    for (const over of [{ notice_state: 'sent', cancel_told: false }, { notice_state: 'none', cancel_told: false }, { notice_state: 'not_sent', cancel_told: false }, { notice_state: 'not_sent', cancel_told: true, starts_at: '2026-12-31T02:00:00Z', ends_at: '2026-12-31T03:00:00Z' }]) {
      await mount(session({ status: 'scheduled', cancel_reason: null, ...over })); expect(button(/^Tell families the class is on again$/), JSON.stringify(over)).toBeUndefined(); await act(async () => { root.unmount(); }); root = createRoot(host); }
  });
  it('RST-N-08 once families are told, the class is marked as told; a message that fails marks nothing (QA-DEF-13753)', async () => {
    const marks = () => fake.rpc.filter(r => r.name === 'mark_class_notice_sent').map(r => r.args);
    fake.sendResult = { data: null, error: { code: '42501' } }; await mount(session()); await press(/^Restore class Fictional Clay at 20:00$/); await press(/^Tell families the class is on again$/); expect(marks()).toEqual([]);
    fake.sendResult = { data: [{ duplicate: false }], error: null }; await press(/^Tell families the class is on again$/); expect(marks()).toEqual([{ target_session: 's1' }]);
  });
  it('RST-N-10 cancelled, back on and cancelled again with the same reason: each message is a new one, in one step with the mark (QA-DEF-13761, 13771)', async () => {
    const told: any[] = []; fake.tell = (args: any) => { told.push(args); return { data: [{ duplicate: told.filter(x => x.key_in === args.key_in).length > 1, recipients: 2, told: true }], error: null }; }; let now = Date.parse('2026-12-31T04:00:00Z');
    for (let i = 0; i < 2; i++) { vi.setSystemTime(new Date(now += 60_000)); await mount(session({ notice_state: 'not_sent' })); await press(/^Send notice/); expect(text()).not.toContain('could not be sent'); await act(async () => { root.unmount(); }); root = createRoot(host); }
    expect(told.map(x => [x.target_session, x.became])).toEqual([['s1', 'cancelled'], ['s1', 'cancelled']]); expect(told[0].message).toBe(told[1].message); expect(told[0].key_in).not.toBe(told[1].key_in); expect(fake.rpc.some(r => r.name === 'mark_class_notice_sent')).toBe(false);
  });
  it('RST-N-11 nobody is connected: it says so, and the class stays untold (QA-DEF-13773)', async () => {
    fake.tell = () => ({ data: [{ duplicate: false, recipients: 0, told: false }], error: null }); await mount(session({ notice_state: 'not_sent' })); await press(/^Send notice/);
    expect(text()).toContain('nobody has been told'); expect(button(/^Send notice/)).toBeTruthy(); expect(fake.rpc.some(r => r.name === 'mark_class_notice_sent')).toBe(false);
  });
});
