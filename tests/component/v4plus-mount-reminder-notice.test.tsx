// @vitest-environment happy-dom
// 15.07 notice surface: runs dueReminders on Today, behind the personalisedSpace flag. Device-only, respects the three opt-in toggles (all off at first),
// dismissable, each notice gives a next action. No scheduled push (needs a hosted job, D-V4P-L7-02). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { SpaceFlagProvider } from '../../src/space/mount';
import { SpaceReminderNotice, reminderInputFor } from '../../src/space/mount/ReminderNoticeMount';
import { dismissedKey, remindersKey, type ReminderKV } from '../../src/classes/coachReminders';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const text = () => host.textContent ?? '';
const byLabel = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const flag = (on: boolean) => ({
  from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => Promise.resolve({ data: { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: on ? { space: true } : {} }, error: null }); return b; },
  rpc: async () => ({ data: null, error: null }),
});
const mem = (init: Record<string, string> = {}, failWrite = false): ReminderKV & { data: Record<string, string> } => {
  const data = { ...init };
  return { data, getItem: async k => data[k] ?? null, setItem: async (k, v) => { if (failWrite) throw new Error('x'); data[k] = v; }, removeItem: async k => { delete data[k]; } };
};
const NOW = new Date('2026-12-14T10:30:00Z'); // 16:00 India
const upcoming = { id: 's1', batch_id: 'b1', starts_at: '2026-12-14T11:00:00Z', ends_at: '2026-12-14T12:00:00Z', room: '', status: 'scheduled' as const, attendance_revision: 0 };
const input = { sessions: [upcoming], batchNames: { b1: 'Little Strokes' }, holidayDates: ['2026-12-14'], drafts: 0 };
const on = (o: Partial<Record<'beforeClass' | 'endOfDay' | 'holiday', boolean>>) => ({ [remindersKey('a1')]: JSON.stringify({ beforeClass: false, endOfDay: false, holiday: false, ...o }) });
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await tick(); };
import type { ReminderInput } from '../../src/space/mount';
const notice = (kv: ReminderKV, load = vi.fn(async (): Promise<ReminderInput> => input), onAction = vi.fn(), flagOn = true) =>
  ({ load, onAction, el: <SpaceFlagProvider client={flag(flagOn)} userId="coach-a"><SpaceReminderNotice kv={kv} academy="a1" timezone="Asia/Kolkata" now={() => NOW} load={load} onAction={onAction} /></SpaceFlagProvider> });
beforeEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('reminder notice', () => {
  it('flag off: nothing renders and nothing loads', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    const n = notice(mem(on({ beforeClass: true })), undefined, undefined, false); await render(n.el);
    expect(text()).toBe(''); expect(n.load).not.toHaveBeenCalled();
  });
  it('all three toggles off (the default): nothing renders and no data is loaded', async () => {
    const n = notice(mem()); await render(n.el);
    expect(text()).toBe(''); expect(n.load).not.toHaveBeenCalled();
  });
  it('before-class on: the notice names the batch and time and gives a next action', async () => {
    const n = notice(mem(on({ beforeClass: true }))); await render(n.el);
    expect(text()).toContain('Little Strokes starts at 16:30.');
    expect(text()).not.toContain('holiday list');
    await act(async () => { byLabel('Open schedule')!.click(); });
    expect(n.onAction).toHaveBeenCalledWith('beforeClass');
  });
  it('end-of-day and holiday notices respect their own toggle', async () => {
    const late = vi.fn(async (): Promise<ReminderInput> => ({ ...input, sessions: [{ ...upcoming, id: 's9', starts_at: '2026-12-14T10:00:00Z', status: 'completed' }], drafts: 2 }));
    const el = <SpaceFlagProvider client={flag(true)} userId="coach-a"><SpaceReminderNotice kv={mem(on({ endOfDay: true, holiday: true }))} academy="a1" timezone="Asia/Kolkata" now={() => new Date('2026-12-14T13:00:00Z')} load={late} onAction={vi.fn()} /></SpaceFlagProvider>;
    await render(el);
    expect(text()).toContain('1 class needs attendance. 2 feedback drafts to finish.');
    expect(text()).toContain('on your holiday list');
    expect(text()).not.toContain('starts at');
  });
  it('dismiss hides the notice, saves it on this device, and it stays hidden after a reopen', async () => {
    const kv = mem(on({ beforeClass: true })); const n = notice(kv); await render(n.el);
    await act(async () => { byLabel('Dismiss reminder')!.click(); }); await tick();
    expect(text()).toBe('');
    expect(JSON.parse(kv.data[dismissedKey('a1')])).toEqual(['beforeClass:s1']);
    await act(async () => { root.unmount(); }); root = createRoot(host);
    await render(notice(kv).el); expect(text()).toBe('');
  });
  it('a failed dismissal save still hides it for now', async () => {
    const kv = mem(on({ beforeClass: true }), true); await render(notice(kv).el);
    await act(async () => { byLabel('Dismiss reminder')!.click(); }); await tick();
    expect(text()).toBe('');
  });
  it('a failed data load shows nothing (fail closed), no crash', async () => {
    const n = notice(mem(on({ beforeClass: true })), vi.fn(async (): Promise<ReminderInput> => { throw new Error('x'); })); await render(n.el);
    expect(text()).toBe('');
  });
  it('the text carries no child or family detail', async () => {
    await render(notice(mem(on({ beforeClass: true, holiday: true }))).el);
    expect(text()).not.toMatch(/child|parent|family|student/i);
  });
});

describe('reminderInputFor (loader)', () => {
  const client = (fail = false) => ({ from: (t: string) => {
    const rows: Record<string, unknown[]> = { class_sessions: [upcoming], batches: [{ id: 'b1', name: 'Little Strokes' }], academy_holidays: [{ id: 'h', on_date: '2026-12-14', name: 'Fair' }], observations: [{ id: 'o1' }, { id: 'o2' }] };
    const b: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'gte', 'lt', 'is', 'in', 'order', 'limit']) b[m] = () => b;
    b.range = () => Promise.resolve(fail ? { data: null, error: { message: 'x' } } : { data: rows[t] ?? [], error: null });
    b.then = (f: (v: unknown) => unknown) => Promise.resolve(fail ? { data: null, error: { message: 'x' } } : { data: rows[t] ?? [], error: null }).then(f);
    return b;
  } });
  it('reads today sessions, batch names, holiday dates and draft count', async () => {
    const r = await reminderInputFor(client(), 'a1', 'Asia/Kolkata', NOW)();
    expect(r.sessions.map(s => s.id)).toEqual(['s1']); expect(r.batchNames).toEqual({ b1: 'Little Strokes' }); expect(r.holidayDates).toEqual(['2026-12-14']); expect(r.drafts).toBe(2);
  });
  it('any read failure rejects so the notice stays hidden', async () => {
    await expect(reminderInputFor(client(true), 'a1', 'Asia/Kolkata', NOW)()).rejects.toBeTruthy();
  });
});
